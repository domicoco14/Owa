'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Navigation, AlertCircle, CheckCircle, MapPin, Phone, Car, ExternalLink, PlayCircle, MessageSquare } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { InRideChatModal } from './InRideChatModal';

interface DriverNavigationMapProps {
  driverId: string;
  rideId: string;
  status: 'ACCEPTED' | 'IN_PROGRESS';
  passengerName: string;
  passengerPhone?: string;
  pickupAddress: string;
  dropoffAddress: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLat?: number;
  dropoffLng?: number;
  onStartTrip?: () => void;
  onRideComplete?: () => void;
}

export function DriverNavigationMap({
  driverId,
  rideId,
  status = 'ACCEPTED',
  passengerName,
  passengerPhone,
  pickupAddress,
  dropoffAddress,
  pickupLat,
  pickupLng,
  dropoffLat,
  dropoffLng,
  onStartTrip,
  onRideComplete,
}: DriverNavigationMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [driverPos, setDriverPos] = useState<{ lat: number; lng: number } | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const watchIdRef = useRef<number | null>(null);
  const lastSentRef = useRef<number>(0);
  const googleMapRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const targetMarkerRef = useRef<any>(null);
  const directionsRendererRef = useRef<any>(null);

  const isPickupPhase = status === 'ACCEPTED';
  const targetAddress = isPickupPhase ? pickupAddress : dropoffAddress;
  const targetLat = isPickupPhase ? pickupLat : dropoffLat;
  const targetLng = isPickupPhase ? pickupLng : dropoffLng;

  // Universal Google Maps Deep-Link Navigation URL
  const googleMapsNavUrl = (targetLat && targetLng)
    ? `https://www.google.com/maps/dir/?api=1&destination=${targetLat},${targetLng}&travelmode=driving`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(targetAddress)}&travelmode=driving`;

  // Fetch unread messages & subscribe for badge counter via Broadcast & DB
  useEffect(() => {
    if (!rideId || !driverId) return;

    const fetchUnread = async () => {
      const { count } = await supabase
        .from('ride_bids')
        .select('*', { count: 'exact', head: true })
        .eq('ride_request_id', rideId)
        .eq('bid_amount', -1)
        .neq('driver_id', driverId);
      
      setUnreadCount(count || 0);
    };

    fetchUnread();

    const channelName = `owa-driver-nav-${rideId}`;
    try {
      const existing = supabase.getChannels().find((c: any) => c.topic === `realtime:${channelName}`);
      if (existing) supabase.removeChannel(existing);
    } catch (e) {}

    const channel = supabase.channel(channelName);

    channel
      .on('broadcast', { event: 'chat_message' }, (payload: any) => {
        const msg = payload.payload;
        if (msg && msg.sender_id !== driverId && !isChatOpen) {
          setUnreadCount((prev) => prev + 1);
        }
      })
      .on('broadcast', { event: 'read_receipt' }, () => {
        setUnreadCount(0);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ride_bids', filter: `ride_request_id=eq.${rideId}` }, (payload: any) => {
        const row = payload.new;
        if (row && Number(row.bid_amount) === -1 && row.driver_id !== driverId && !isChatOpen) {
          setUnreadCount((prev) => prev + 1);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [rideId, driverId, isChatOpen]);

  // Reset unread count when chat opens
  useEffect(() => {
    if (isChatOpen) {
      setUnreadCount(0);
    }
  }, [isChatOpen]);

  // 1. Setup Geolocation Tracking & Throttled Database Broadcast (3.5s throttle)
  useEffect(() => {
    if (!navigator.geolocation) {
      setPermissionDenied(true);
      return;
    }

    const handlePositionSuccess = (pos: GeolocationPosition) => {
      setPermissionDenied(false);
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const heading = pos.coords.heading || null;

      setDriverPos({ lat, lng });
      setIsBroadcasting(true);

      // Throttled UPSERT to Supabase driver_locations (at most once every 3500ms)
      const now = Date.now();
      if (now - lastSentRef.current >= 3500 && driverId) {
        lastSentRef.current = now;
        supabase
          .from('driver_locations')
          .upsert({
            driver_id: driverId,
            lat,
            lng,
            heading,
            updated_at: new Date().toISOString(),
          })
          .then(({ error }) => {
            if (error) {
              console.warn('driver_locations upsert notice:', error.message);
            }
          });
      }
    };

    const handlePositionError = (err: GeolocationPositionError) => {
      console.warn('Geolocation position error:', err.message);
      if (err.code === err.PERMISSION_DENIED) {
        setPermissionDenied(true);
      }
    };

    // Initial location fetch
    navigator.geolocation.getCurrentPosition(handlePositionSuccess, handlePositionError, {
      enableHighAccuracy: true,
      timeout: 10000,
    });

    // Start watchPosition for continuous tracking
    watchIdRef.current = navigator.geolocation.watchPosition(handlePositionSuccess, handlePositionError, {
      enableHighAccuracy: true,
      maximumAge: 3000,
      timeout: 15000,
    });

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      setIsBroadcasting(false);
    };
  }, [driverId, rideId]);

  // 2. Initialize Google Maps & Render Route to Target (Pickup vs Dropoff)
  useEffect(() => {
    if (!mapRef.current) return;

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const initMap = () => {
      if (!window.google || !window.google.maps || !mapRef.current) return;

      const defaultCenter = driverPos || { lat: targetLat || 6.5244, lng: targetLng || 3.3792 };

      if (!googleMapRef.current) {
        const map = new window.google.maps.Map(mapRef.current, {
          center: defaultCenter,
          zoom: 15,
          disableDefaultUI: false,
          zoomControl: true,
          styles: [
            { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
          ],
        });
        googleMapRef.current = map;

        // SUPPRESS DEFAULT RED A & B MARKERS to eliminate confusion
        const renderer = new window.google.maps.DirectionsRenderer({
          map,
          suppressMarkers: true,
          polylineOptions: {
            strokeColor: isPickupPhase ? '#2563EB' : '#10B981',
            strokeWeight: 6,
            strokeOpacity: 0.85,
          },
        });
        directionsRendererRef.current = renderer;
      } else if (directionsRendererRef.current) {
        // Update polyline color on phase change
        directionsRendererRef.current.setOptions({
          suppressMarkers: true,
          polylineOptions: {
            strokeColor: isPickupPhase ? '#2563EB' : '#10B981',
            strokeWeight: 6,
            strokeOpacity: 0.85,
          },
        });
      }

      // EXPLICIT CUSTOM DRIVER MARKER (Green Circle with Car Icon)
      if (driverPos && googleMapRef.current) {
        const driverSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="%2310B981" stroke="%23FFFFFF" stroke-width="3"/><path d="M12 24l2-6c.5-1.5 2-2.5 3.5-2.5h5c1.5 0 3 1 3.5 2.5l2 6M10 24h20v4H10z" fill="none" stroke="%23FFFFFF" stroke-width="2.5" stroke-linecap="round"/><circle cx="15" cy="26" r="1.5" fill="%23FFFFFF"/><circle cx="25" cy="26" r="1.5" fill="%23FFFFFF"/></svg>`;

        if (!driverMarkerRef.current) {
          driverMarkerRef.current = new window.google.maps.Marker({
            position: driverPos,
            map: googleMapRef.current,
            title: '🚘 DRIVER (Your Live Position)',
            icon: {
              url: driverSvg,
              scaledSize: new window.google.maps.Size(40, 40),
              anchor: new window.google.maps.Point(20, 20),
            },
          });
        } else {
          driverMarkerRef.current.setPosition(driverPos);
        }
      }

      // EXPLICIT CUSTOM TARGET MARKER (Pickup vs Dropoff)
      if ((targetLat && targetLng) || targetAddress) {
        const destPos = (targetLat && targetLng)
          ? { lat: targetLat, lng: targetLng }
          : { lat: 6.5244, lng: 3.3792 };

        const labelText = isPickupPhase ? 'PICKUP' : 'DROPOFF';
        const labelColor = isPickupPhase ? '%232563EB' : '%2310B981';
        const targetSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="56" viewBox="0 0 48 56"><path d="M24 0C10.7 0 0 10.7 0 24c0 18 24 32 24 32s24-14 24-32C48 10.7 37.3 0 24 0z" fill="${labelColor}" stroke="%23FFFFFF" stroke-width="3"/><circle cx="24" cy="22" r="10" fill="%23FFFFFF"/><text x="24" y="25" font-size="8" font-family="sans-serif" font-weight="900" text-anchor="middle" fill="${labelColor}">${labelText}</text></svg>`;

        if (!targetMarkerRef.current) {
          targetMarkerRef.current = new window.google.maps.Marker({
            position: destPos,
            map: googleMapRef.current,
            title: isPickupPhase ? `📍 PASSENGER PICKUP (${passengerName})` : `🏁 DROPOFF DESTINATION (${targetAddress})`,
            icon: {
              url: targetSvg,
              scaledSize: new window.google.maps.Size(44, 52),
              anchor: new window.google.maps.Point(22, 52),
            },
          });
        } else {
          targetMarkerRef.current.setPosition(destPos);
          targetMarkerRef.current.setTitle(isPickupPhase ? `📍 PASSENGER PICKUP (${passengerName})` : `🏁 DROPOFF DESTINATION (${targetAddress})`);
          targetMarkerRef.current.setIcon({
            url: targetSvg,
            scaledSize: new window.google.maps.Size(44, 52),
            anchor: new window.google.maps.Point(22, 52),
          });
        }
      }

      // Render Route to Target (Pickup or Dropoff)
      if (driverPos && (targetAddress || (targetLat && targetLng))) {
        const directionsService = new window.google.maps.DirectionsService();
        const destination = (targetLat && targetLng) 
          ? { lat: targetLat, lng: targetLng } 
          : targetAddress;

        directionsService.route(
          {
            origin: driverPos,
            destination,
            travelMode: window.google.maps.TravelMode.DRIVING,
          },
          (result: any, statusResult: any) => {
            if (statusResult === window.google.maps.DirectionsStatus.OK && directionsRendererRef.current) {
              directionsRendererRef.current.setDirections(result);
              const leg = result.routes[0]?.legs[0];
              if (leg) {
                setRouteInfo({
                  distance: leg.distance?.text || '',
                  duration: leg.duration?.text || '',
                });
              }
            }
          }
        );
      }
    };

    if (window.google && window.google.maps) {
      initMap();
    } else {
      const scriptId = 'google-maps-script-driver-nav';
      if (!document.getElementById(scriptId) && apiKey) {
        const script = document.createElement('script');
        script.id = scriptId;
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry`;
        script.async = true;
        script.onload = () => initMap();
        document.head.appendChild(script);
      }
    }
  }, [driverPos, targetAddress, targetLat, targetLng, isPickupPhase, passengerName]);

  // Phase 1 -> Phase 2: Start Trip (Pickup Complete)
  const handlePickedUpPassenger = async () => {
    setActionLoading(true);
    try {
      await supabase
        .from('ride_requests')
        .update({
          status: 'IN_PROGRESS',
          updated_at: new Date().toISOString(),
        })
        .eq('id', rideId);
    } catch (e) {
      console.warn('Error updating status to IN_PROGRESS:', e);
    }
    setActionLoading(false);
    if (onStartTrip) {
      onStartTrip();
    }
  };

  // Phase 2 -> Complete Ride Handler
  const handleCompleteRide = async () => {
    setActionLoading(true);

    // Stop watching position
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    try {
      await supabase
        .from('ride_requests')
        .update({
          status: 'COMPLETED',
          updated_at: new Date().toISOString(),
        })
        .eq('id', rideId);

      if (driverId) {
        await supabase.from('driver_locations').delete().eq('driver_id', driverId);
      }
    } catch (e) {
      console.warn('Error completing ride:', e);
    }

    setActionLoading(false);
    if (onRideComplete) {
      onRideComplete();
    }
  };

  const dialPassengerPhone = passengerPhone || '';

  return (
    <div className="space-y-4 font-sans">
      
      {/* Geolocation Permission Alert Banner */}
      {permissionDenied && (
        <div className="bg-amber-50 border-2 border-amber-300 p-4 rounded-2xl flex items-start gap-3 text-amber-900">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-bold text-sm block">Location Access Disabled</span>
            Please enable browser location permissions so Ówà can broadcast your live position to the passenger and draw your navigation route.
          </div>
        </div>
      )}

      {/* Navigation Header Card */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl space-y-4">
        
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`px-2.5 py-0.5 text-[10px] font-black rounded-full uppercase tracking-wider flex items-center gap-1 border ${
                isPickupPhase 
                  ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' 
                  : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
              }`}>
                <span className={`w-2 h-2 rounded-full animate-ping ${isPickupPhase ? 'bg-blue-400' : 'bg-emerald-400'}`} />
                {isPickupPhase ? 'Phase 1: Pickup Passenger' : 'Phase 2: In-Progress to Destination'}
              </span>

              {routeInfo && (
                <span className="text-xs font-bold text-slate-300">
                  {routeInfo.duration} ({routeInfo.distance})
                </span>
              )}
            </div>

            <h3 className="text-xl font-black text-white">
              {isPickupPhase ? `En Route to ${passengerName}` : 'Driving to Destination'}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {isPickupPhase ? 'Pickup: ' : 'Dropoff: '}
              <span className="text-slate-200 font-bold">{targetAddress}</span>
            </p>
          </div>

          {/* External Google Maps Deep Link & Direct Call Passenger & Real-Time WhatsApp-Style Chat Button */}
          <div className="flex flex-wrap items-center gap-2.5">
            <a 
              href={googleMapsNavUrl}
              target="_blank" 
              rel="noopener noreferrer"
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-blue-600/20 transition-all"
            >
              <ExternalLink className="w-4 h-4" /> Navigate in Google Maps
            </a>

            {/* Chat Button with Red Unread Counter Badge */}
            <button
              onClick={() => setIsChatOpen(true)}
              className="relative px-3.5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition-all"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Chat Passenger</span>
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-bounce shadow-md">
                  {unreadCount}
                </span>
              )}
            </button>

            {dialPassengerPhone ? (
              <a 
                href={`tel:${dialPassengerPhone}`} 
                className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md transition-colors"
              >
                <Phone className="w-4 h-4 text-white" /> Call Passenger ({dialPassengerPhone})
              </a>
            ) : (
              <span className="px-3.5 py-2.5 bg-slate-800 text-slate-400 font-bold rounded-xl text-xs flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-slate-500" /> Call Passenger
              </span>
            )}
          </div>
        </div>

        {/* Phase Action Handoff Bar */}
        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="text-xs text-slate-400 font-medium">
            {isPickupPhase 
              ? 'Arrived at pickup? Tap below once passenger is inside your vehicle.' 
              : 'Arrived at destination? Tap below to end trip and complete payout.'}
          </div>

          {isPickupPhase ? (
            <button
              onClick={handlePickedUpPassenger}
              disabled={actionLoading}
              className="w-full sm:w-auto px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2"
            >
              <PlayCircle className="w-4.5 h-4.5" />
              {actionLoading ? 'Updating Status...' : "I've Picked Up Passenger"}
            </button>
          ) : (
            <button
              onClick={handleCompleteRide}
              disabled={actionLoading}
              className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4.5 h-4.5" />
              {actionLoading ? 'Completing Ride...' : 'Complete Trip'}
            </button>
          )}
        </div>

      </div>

      {/* Interactive Google Map with Custom Markers & suppressed default pins */}
      <div className="relative w-full h-[380px] rounded-3xl overflow-hidden shadow-md border border-slate-200 bg-slate-100">
        <div ref={mapRef} className="w-full h-full" />
      </div>

      {/* Realtime In-Ride Chat Drawer Modal */}
      <InRideChatModal
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        rideId={rideId}
        currentUserId={driverId}
        currentUserName="Driver"
        currentUserRole="DRIVER"
        recipientName={passengerName}
        recipientPhone={dialPassengerPhone}
        rideStatus={status}
      />

    </div>
  );
}
