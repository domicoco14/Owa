'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Navigation, Clock, Car, ShieldCheck, MapPin, Phone, MessageSquare } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { InRideChatModal } from './InRideChatModal';

interface PassengerTrackingMapProps {
  driverId: string;
  driverName?: string;
  driverPhone?: string;
  status: 'ACCEPTED' | 'IN_PROGRESS';
  pickupAddress: string;
  dropoffAddress?: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLat?: number;
  dropoffLng?: number;
  rideId?: string;
  passengerId?: string;
}

export function PassengerTrackingMap({
  driverId,
  driverName = 'Driver',
  driverPhone,
  status = 'ACCEPTED',
  pickupAddress,
  dropoffAddress,
  pickupLat,
  pickupLng,
  dropoffLat,
  dropoffLng,
  rideId,
  passengerId,
}: PassengerTrackingMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [driverPos, setDriverPos] = useState<{ lat: number; lng: number } | null>(null);
  const [liveEta, setLiveEta] = useState<string>('Calculating ETA...');
  const [liveDistance, setLiveDistance] = useState<string | null>(null);

  // Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const googleMapRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const destinationMarkerRef = useRef<any>(null);
  const directionsRendererRef = useRef<any>(null);
  const lastEtaFetchRef = useRef<number>(0);

  const isPickupPhase = status === 'ACCEPTED';
  const targetAddress = isPickupPhase ? pickupAddress : (dropoffAddress || 'Destination');
  const targetLat = isPickupPhase ? pickupLat : dropoffLat;
  const targetLng = isPickupPhase ? pickupLng : dropoffLng;

  // Unread badge counter logic via Broadcast channel
  useEffect(() => {
    if (!rideId || !passengerId) return;

    const fetchUnread = async () => {
      const { count } = await supabase
        .from('ride_bids')
        .select('*', { count: 'exact', head: true })
        .eq('ride_request_id', rideId)
        .eq('bid_amount', -1)
        .neq('driver_id', passengerId);
      
      setUnreadCount(count || 0);
    };

    fetchUnread();

    const channelName1 = `owa-passenger-track-${rideId}`;
    try {
      const existing = supabase.getChannels().find((c: any) => c.topic === `realtime:${channelName1}`);
      if (existing) supabase.removeChannel(existing);
    } catch (e) {}

    const channel = supabase.channel(channelName1);

    channel
      .on('broadcast', { event: 'chat_message' }, (payload: any) => {
        const msg = payload.payload;
        if (msg && msg.sender_id !== passengerId && !isChatOpen) {
          setUnreadCount((prev) => prev + 1);
        }
      })
      .on('broadcast', { event: 'read_receipt' }, () => {
        setUnreadCount(0);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ride_bids', filter: `ride_request_id=eq.${rideId}` }, (payload: any) => {
        const row = payload.new;
        if (row && Number(row.bid_amount) === -1 && row.driver_id !== passengerId && !isChatOpen) {
          setUnreadCount((prev) => prev + 1);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [rideId, passengerId, isChatOpen]);

  // Reset unread count when chat opens
  useEffect(() => {
    if (isChatOpen) {
      setUnreadCount(0);
    }
  }, [isChatOpen]);

  // 1. Initial Fetch & Supabase Realtime Subscription to driver_locations
  useEffect(() => {
    if (!driverId) return;

    // Fetch initial driver position safely
    supabase
      .from('driver_locations')
      .select('*')
      .eq('driver_id', driverId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data && data.lat && data.lng) {
          setDriverPos({ lat: data.lat, lng: data.lng });
        }
      })
      .catch((e) => {
        console.warn('Driver location fetch notice:', e);
      });

    // Realtime subscription for live location updates from driver
    const channelName2 = `passenger-tracking-${driverId}`;
    try {
      const existing2 = supabase.getChannels().find((c: any) => c.topic === `realtime:${channelName2}`);
      if (existing2) supabase.removeChannel(existing2);
    } catch (e) {}

    const channel = supabase
      .channel(channelName2)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'driver_locations',
          filter: `driver_id=eq.${driverId}`,
        },
        (payload: any) => {
          if (payload.new && payload.new.lat && payload.new.lng) {
            setDriverPos({ lat: payload.new.lat, lng: payload.new.lng });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [driverId]);

  // 2. Render Google Map with Phase-Aware Destination & Custom Markers (suppressMarkers: true)
  useEffect(() => {
    if (!mapRef.current) return;
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const initMap = () => {
      if (!window.google || !window.google.maps || !mapRef.current) return;

      const center = driverPos || { lat: targetLat || 6.5244, lng: targetLng || 3.3792 };

      if (!googleMapRef.current) {
        const map = new window.google.maps.Map(mapRef.current, {
          center,
          zoom: 15,
          disableDefaultUI: false,
          zoomControl: true,
          styles: [
            { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
          ],
        });
        googleMapRef.current = map;

        // SUPPRESS DEFAULT RED A & B MARKERS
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
        directionsRendererRef.current.setOptions({
          suppressMarkers: true,
          polylineOptions: {
            strokeColor: isPickupPhase ? '#2563EB' : '#10B981',
            strokeWeight: 6,
            strokeOpacity: 0.85,
          },
        });
      }

      // EXPLICIT CUSTOM DESTINATION MARKER (Pickup vs Dropoff)
      if ((targetLat && targetLng) || targetAddress) {
        const destPos = (targetLat && targetLng)
          ? { lat: targetLat, lng: targetLng }
          : { lat: 6.5244, lng: 3.3792 };

        const labelText = isPickupPhase ? 'PICKUP' : 'DROPOFF';
        const labelColor = isPickupPhase ? '%232563EB' : '%2310B981';
        const targetSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="48" height="56" viewBox="0 0 48 56"><path d="M24 0C10.7 0 0 10.7 0 24c0 18 24 32 24 32s24-14 24-32C48 10.7 37.3 0 24 0z" fill="${labelColor}" stroke="%23FFFFFF" stroke-width="3"/><circle cx="24" cy="22" r="10" fill="%23FFFFFF"/><text x="24" y="25" font-size="8" font-family="sans-serif" font-weight="900" text-anchor="middle" fill="${labelColor}">${labelText}</text></svg>`;

        if (!destinationMarkerRef.current) {
          destinationMarkerRef.current = new window.google.maps.Marker({
            position: destPos,
            map: googleMapRef.current,
            title: isPickupPhase ? `📍 PASSENGER PICKUP (${pickupAddress})` : `🏁 DROPOFF DESTINATION (${targetAddress})`,
            icon: {
              url: targetSvg,
              scaledSize: new window.google.maps.Size(44, 52),
              anchor: new window.google.maps.Point(22, 52),
            },
          });
        } else {
          destinationMarkerRef.current.setPosition(destPos);
          destinationMarkerRef.current.setTitle(isPickupPhase ? `📍 PASSENGER PICKUP (${pickupAddress})` : `🏁 DROPOFF DESTINATION (${targetAddress})`);
          destinationMarkerRef.current.setIcon({
            url: targetSvg,
            scaledSize: new window.google.maps.Size(44, 52),
            anchor: new window.google.maps.Point(22, 52),
          });
        }
      }

      // EXPLICIT CUSTOM DRIVER MARKER (Green Circle with Car Icon & Driver Name)
      if (driverPos && googleMapRef.current) {
        const driverSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="%2310B981" stroke="%23FFFFFF" stroke-width="3"/><path d="M12 24l2-6c.5-1.5 2-2.5 3.5-2.5h5c1.5 0 3 1 3.5 2.5l2 6M10 24h20v4H10z" fill="none" stroke="%23FFFFFF" stroke-width="2.5" stroke-linecap="round"/><circle cx="15" cy="26" r="1.5" fill="%23FFFFFF"/><circle cx="25" cy="26" r="1.5" fill="%23FFFFFF"/></svg>`;

        if (!driverMarkerRef.current) {
          driverMarkerRef.current = new window.google.maps.Marker({
            position: driverPos,
            map: googleMapRef.current,
            title: `🚘 DRIVER: ${driverName} (Live GPS Position)`,
            icon: {
              url: driverSvg,
              scaledSize: new window.google.maps.Size(40, 40),
              anchor: new window.google.maps.Point(20, 20),
            },
          });
        } else {
          driverMarkerRef.current.setPosition(driverPos);
        }

        // Fit map bounds to include driver and destination
        const bounds = new window.google.maps.LatLngBounds();
        bounds.extend(driverPos);
        if (targetLat && targetLng) {
          bounds.extend({ lat: targetLat, lng: targetLng });
        }
        googleMapRef.current.fitBounds(bounds, 60);

        // Real Road-Based Directions API ETA (Throttled to once every 25 seconds to optimize API quota)
        const now = Date.now();
        if (now - lastEtaFetchRef.current >= 25000 || lastEtaFetchRef.current === 0) {
          lastEtaFetchRef.current = now;

          const directionsService = new window.google.maps.DirectionsService();
          const destination = (targetLat && targetLng)
            ? { lat: targetLat, lng: targetLng }
            : targetAddress;

          directionsService.route(
            {
              origin: driverPos,
              destination,
              travelMode: window.google.maps.TravelMode.DRIVING,
              drivingOptions: {
                departureTime: new Date(),
                trafficModel: window.google.maps.TrafficModel.BEST_GUESS,
              },
            },
            (result: any, statusResult: any) => {
              if (statusResult === window.google.maps.DirectionsStatus.OK && result.routes?.[0]?.legs?.[0]) {
                const leg = result.routes[0].legs[0];
                if (directionsRendererRef.current) {
                  directionsRendererRef.current.setDirections(result);
                }
                const durationText = leg.duration_in_traffic?.text || leg.duration?.text || 'Soon';
                const distanceText = leg.distance?.text || '';

                setLiveEta(`${durationText} to ${isPickupPhase ? 'pickup' : 'destination'}`);
                setLiveDistance(distanceText);
              }
            }
          );
        }
      }
    };

    if (window.google && window.google.maps) {
      initMap();
    } else {
      const scriptId = 'google-maps-script-passenger-track';
      if (!document.getElementById(scriptId) && apiKey) {
        const script = document.createElement('script');
        script.id = scriptId;
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry`;
        script.async = true;
        script.onload = () => initMap();
        document.head.appendChild(script);
      }
    }
  }, [driverPos, targetAddress, targetLat, targetLng, driverName, isPickupPhase, pickupAddress]);

  return (
    <div className="space-y-4 font-sans">
      
      {/* Live ETA Header Card */}
      <div className={`p-5 rounded-3xl shadow-lg flex flex-col md:flex-row md:items-center justify-between text-white gap-4 ${
        isPickupPhase ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : 'bg-gradient-to-r from-emerald-600 to-teal-600'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
            <Car className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-white/80 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              {isPickupPhase ? 'Phase 1: Driver En Route to Pickup' : 'Phase 2: Trip In Progress'}
            </div>
            <div className="text-lg font-black text-white">
              {isPickupPhase ? `${driverName} is coming to pick you up` : `On the way to ${targetAddress}`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          
          {/* Chat Button with Red Unread Counter Badge */}
          {rideId && passengerId && (
            <button
              onClick={() => setIsChatOpen(true)}
              className="relative px-3.5 py-2.5 bg-white/20 hover:bg-white/30 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5 backdrop-blur-sm border border-white/20"
            >
              <MessageSquare className="w-4 h-4 text-white" /> Chat Driver
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center animate-bounce shadow-md">
                  {unreadCount}
                </span>
              )}
            </button>
          )}

          {driverPhone && (
            <a 
              href={`tel:${driverPhone}`}
              className="px-3.5 py-2.5 bg-white text-slate-900 font-extrabold text-xs rounded-xl shadow-md hover:bg-slate-100 transition-colors flex items-center gap-1.5"
            >
              <Phone className="w-4 h-4 text-emerald-600" /> Call Driver ({driverPhone})
            </a>
          )}

          <div className="text-right bg-white/20 px-4 py-2 rounded-2xl backdrop-blur-sm">
            <div className="text-[10px] font-extrabold uppercase text-white/80">
              {isPickupPhase ? 'Driver Arrival ETA' : 'Destination Arrival ETA'}
            </div>
            <div className="text-base font-black text-white flex items-center gap-1">
              <Clock className="w-4 h-4 text-white" /> {liveEta} {liveDistance ? `(${liveDistance})` : ''}
            </div>
          </div>
        </div>
      </div>

      {/* Live Map Display */}
      <div className="relative w-full h-[350px] rounded-3xl overflow-hidden shadow-md border border-slate-200 bg-slate-100">
        <div ref={mapRef} className="w-full h-full" />
      </div>

      {/* Realtime In-Ride Chat Drawer Modal */}
      {rideId && passengerId && (
        <InRideChatModal
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          rideId={rideId}
          currentUserId={passengerId}
          currentUserName="Passenger"
          currentUserRole="PASSENGER"
          recipientName={driverName}
          recipientPhone={driverPhone}
          rideStatus={status}
        />
      )}

    </div>
  );
}
