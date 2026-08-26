'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Navigation, AlertCircle, CheckCircle, MapPin, Phone, Car } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface DriverNavigationMapProps {
  driverId: string;
  rideId: string;
  passengerName: string;
  passengerPhone?: string;
  pickupAddress: string;
  dropoffAddress?: string;
  pickupLat?: number;
  pickupLng?: number;
  onRideComplete?: () => void;
}

export function DriverNavigationMap({
  driverId,
  rideId,
  passengerName,
  passengerPhone,
  pickupAddress,
  dropoffAddress,
  pickupLat,
  pickupLng,
  onRideComplete,
}: DriverNavigationMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [driverPos, setDriverPos] = useState<{ lat: number; lng: number } | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [completing, setCompleting] = useState(false);

  const watchIdRef = useRef<number | null>(null);
  const lastSentRef = useRef<number>(0);
  const googleMapRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const directionsRendererRef = useRef<any>(null);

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
      const newPos = { lat, lng };

      setDriverPos(newPos);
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

    // Fallback initial location fetch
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

  // 2. Initialize Google Maps & Render Driver Position + Route to Pickup
  useEffect(() => {
    if (!mapRef.current) return;

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const initMap = () => {
      if (!window.google || !window.google.maps) return;

      const defaultCenter = driverPos || { lat: pickupLat || 6.5244, lng: pickupLng || 3.3792 };

      if (!googleMapRef.current) {
        const map = new window.google.maps.Map(mapRef.current, {
          center: defaultCenter,
          zoom: 14,
          disableDefaultUI: false,
          zoomControl: true,
          styles: [
            { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
          ],
        });
        googleMapRef.current = map;

        const renderer = new window.google.maps.DirectionsRenderer({
          map,
          suppressMarkers: false,
          polylineOptions: {
            strokeColor: '#2563EB',
            strokeWeight: 6,
            strokeOpacity: 0.8,
          },
        });
        directionsRendererRef.current = renderer;
      }

      // Update or create Driver Marker
      if (driverPos && googleMapRef.current) {
        if (!driverMarkerRef.current) {
          driverMarkerRef.current = new window.google.maps.Marker({
            position: driverPos,
            map: googleMapRef.current,
            title: 'Your Location (Driver)',
            icon: {
              path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
              scale: 6,
              fillColor: '#10B981',
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 2,
            },
          });
        } else {
          driverMarkerRef.current.setPosition(driverPos);
        }
      }

      // Render Route to Pickup Location
      if (driverPos && (pickupAddress || (pickupLat && pickupLng))) {
        const directionsService = new window.google.maps.DirectionsService();
        const destination = (pickupLat && pickupLng) 
          ? { lat: pickupLat, lng: pickupLng } 
          : pickupAddress;

        directionsService.route(
          {
            origin: driverPos,
            destination,
            travelMode: window.google.maps.TravelMode.DRIVING,
          },
          (result: any, status: any) => {
            if (status === window.google.maps.DirectionsStatus.OK && directionsRendererRef.current) {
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
  }, [driverPos, pickupAddress, pickupLat, pickupLng]);

  // Complete Ride Handler
  const handleCompleteRide = async () => {
    setCompleting(true);

    // 1. Stop watching position
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    try {
      // 2. Update ride_requests status to COMPLETED
      await supabase
        .from('ride_requests')
        .update({
          status: 'COMPLETED',
          updated_at: new Date().toISOString(),
        })
        .eq('id', rideId);

      // 3. Clear driver_locations entry
      if (driverId) {
        await supabase.from('driver_locations').delete().eq('driver_id', driverId);
      }
    } catch (e) {
      console.warn('Error completing ride:', e);
    }

    setCompleting(false);
    if (onRideComplete) {
      onRideComplete();
    }
  };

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
      <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-black rounded-full uppercase tracking-wider flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              {isBroadcasting ? 'Broadcasting Live GPS' : 'GPS Active'}
            </span>
            {routeInfo && (
              <span className="text-xs font-bold text-blue-400">
                {routeInfo.duration} ({routeInfo.distance}) to Passenger Pickup
              </span>
            )}
          </div>

          <h3 className="text-xl font-black text-white">Navigation to Passenger</h3>
          <p className="text-xs text-slate-400 mt-0.5">Pickup: <span className="text-slate-200 font-bold">{pickupAddress}</span></p>
        </div>

        <div className="flex items-center gap-3">
          {passengerPhone && (
            <a 
              href={`tel:${passengerPhone}`} 
              className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 border border-slate-700 transition-colors"
            >
              <Phone className="w-4 h-4 text-emerald-400" /> Call {passengerName.split(' ')[0]}
            </a>
          )}

          <button
            onClick={handleCompleteRide}
            disabled={completing}
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-2"
          >
            <CheckCircle className="w-4 h-4" />
            {completing ? 'Completing Ride...' : 'Complete Trip'}
          </button>
        </div>
      </div>

      {/* Interactive Google Navigation Map */}
      <div className="relative w-full h-[400px] rounded-3xl overflow-hidden shadow-md border border-slate-200 bg-slate-100">
        <div ref={mapRef} className="w-full h-full" />
      </div>

    </div>
  );
}
