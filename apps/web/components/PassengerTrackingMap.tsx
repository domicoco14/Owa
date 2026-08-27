'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Navigation, Clock, Car, ShieldCheck, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface PassengerTrackingMapProps {
  driverId: string;
  driverName?: string;
  status: 'ACCEPTED' | 'IN_PROGRESS';
  pickupAddress: string;
  dropoffAddress?: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLat?: number;
  dropoffLng?: number;
}

export function PassengerTrackingMap({
  driverId,
  driverName = 'Driver',
  status = 'ACCEPTED',
  pickupAddress,
  dropoffAddress,
  pickupLat,
  pickupLng,
  dropoffLat,
  dropoffLng,
}: PassengerTrackingMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [driverPos, setDriverPos] = useState<{ lat: number; lng: number } | null>(null);
  const [liveEta, setLiveEta] = useState<string>('Calculating ETA...');
  const [liveDistance, setLiveDistance] = useState<string | null>(null);

  const googleMapRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const destinationMarkerRef = useRef<any>(null);
  const directionsRendererRef = useRef<any>(null);
  const lastEtaFetchRef = useRef<number>(0);

  const isPickupPhase = status === 'ACCEPTED';
  const targetAddress = isPickupPhase ? pickupAddress : (dropoffAddress || 'Destination');
  const targetLat = isPickupPhase ? pickupLat : dropoffLat;
  const targetLng = isPickupPhase ? pickupLng : dropoffLng;

  // 1. Initial Fetch & Supabase Realtime Subscription to driver_locations
  useEffect(() => {
    if (!driverId) return;

    // Fetch initial driver position
    supabase
      .from('driver_locations')
      .select('*')
      .eq('driver_id', driverId)
      .single()
      .then(({ data }) => {
        if (data && data.lat && data.lng) {
          setDriverPos({ lat: data.lat, lng: data.lng });
        }
      });

    // Realtime subscription for live location updates from driver
    const channel = supabase
      .channel(`passenger-tracking-${driverId}`)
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

  // 2. Render Google Map with Phase-Aware Destination & Throttled Directions API ETA (25s throttle)
  useEffect(() => {
    if (!mapRef.current) return;
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const initMap = () => {
      if (!window.google || !window.google.maps) return;

      const center = driverPos || { lat: targetLat || 6.5244, lng: targetLng || 3.3792 };

      if (!googleMapRef.current) {
        const map = new window.google.maps.Map(mapRef.current, {
          center,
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
            strokeColor: isPickupPhase ? '#2563EB' : '#10B981',
            strokeWeight: 6,
            strokeOpacity: 0.8,
          },
        });
        directionsRendererRef.current = renderer;
      }

      // Add/Update Destination Location Marker
      if ((targetLat && targetLng) || targetAddress) {
        const destPos = (targetLat && targetLng)
          ? { lat: targetLat, lng: targetLng }
          : { lat: 6.5244, lng: 3.3792 };

        if (!destinationMarkerRef.current) {
          destinationMarkerRef.current = new window.google.maps.Marker({
            position: destPos,
            map: googleMapRef.current,
            title: isPickupPhase ? 'Pickup Location' : 'Dropoff Destination',
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: isPickupPhase ? '#2563EB' : '#10B981',
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 2,
            },
          });
        } else {
          destinationMarkerRef.current.setPosition(destPos);
          destinationMarkerRef.current.setTitle(isPickupPhase ? 'Pickup Location' : 'Dropoff Destination');
        }
      }

      // Add or Update Live Moving Driver Marker
      if (driverPos && googleMapRef.current) {
        if (!driverMarkerRef.current) {
          driverMarkerRef.current = new window.google.maps.Marker({
            position: driverPos,
            map: googleMapRef.current,
            title: `${driverName} (Live Location)`,
            icon: {
              path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
              scale: 7,
              fillColor: '#10B981',
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 2,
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
  }, [driverPos, targetAddress, targetLat, targetLng, driverName, isPickupPhase]);

  return (
    <div className="space-y-4 font-sans">
      
      {/* Live ETA Header Card */}
      <div className={`p-5 rounded-3xl shadow-lg flex items-center justify-between text-white ${
        isPickupPhase ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : 'bg-gradient-to-r from-emerald-600 to-teal-600'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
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

        <div className="text-right bg-white/20 px-4 py-2 rounded-2xl backdrop-blur-sm">
          <div className="text-[10px] font-extrabold uppercase text-white/80">
            {isPickupPhase ? 'Driver Arrival ETA' : 'Destination Arrival ETA'}
          </div>
          <div className="text-base font-black text-white flex items-center gap-1">
            <Clock className="w-4 h-4 text-white" /> {liveEta} {liveDistance ? `(${liveDistance})` : ''}
          </div>
        </div>
      </div>

      {/* Live Map Display */}
      <div className="relative w-full h-[350px] rounded-3xl overflow-hidden shadow-md border border-slate-200 bg-slate-100">
        <div ref={mapRef} className="w-full h-full" />
      </div>

    </div>
  );
}
