'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Navigation, Clock, Car, ShieldCheck, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface PassengerTrackingMapProps {
  driverId: string;
  driverName?: string;
  pickupAddress: string;
  pickupLat?: number;
  pickupLng?: number;
}

export function PassengerTrackingMap({
  driverId,
  driverName = 'Driver',
  pickupAddress,
  pickupLat,
  pickupLng,
}: PassengerTrackingMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [driverPos, setDriverPos] = useState<{ lat: number; lng: number } | null>(null);
  const [liveEta, setLiveEta] = useState<string>('3 - 5 mins');
  const [liveDistance, setLiveDistance] = useState<string | null>(null);

  const googleMapRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const pickupMarkerRef = useRef<any>(null);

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

  // 2. Render Google Map with Live Moving Driver Marker & Calculated ETA
  useEffect(() => {
    if (!mapRef.current) return;
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    const initMap = () => {
      if (!window.google || !window.google.maps) return;

      const center = driverPos || { lat: pickupLat || 6.5244, lng: pickupLng || 3.3792 };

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
      }

      // Add Pickup Location Marker
      if ((pickupLat && pickupLng) || pickupAddress) {
        const pickupPos = (pickupLat && pickupLng)
          ? { lat: pickupLat, lng: pickupLng }
          : { lat: 6.5244, lng: 3.3792 };

        if (!pickupMarkerRef.current) {
          pickupMarkerRef.current = new window.google.maps.Marker({
            position: pickupPos,
            map: googleMapRef.current,
            title: 'Your Pickup Location',
            icon: {
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: '#2563EB',
              fillOpacity: 1,
              strokeColor: '#FFFFFF',
              strokeWeight: 2,
            },
          });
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
          // Smooth marker movement
          driverMarkerRef.current.setPosition(driverPos);
        }

        // Pan map bounds to include both driver and pickup location
        const bounds = new window.google.maps.LatLngBounds();
        bounds.extend(driverPos);
        if (pickupLat && pickupLng) {
          bounds.extend({ lat: pickupLat, lng: pickupLng });
        }
        googleMapRef.current.fitBounds(bounds, 60);

        // Compute Live Distance & ETA
        if (window.google.maps.geometry && pickupLat && pickupLng) {
          const p1 = new window.google.maps.LatLng(driverPos.lat, driverPos.lng);
          const p2 = new window.google.maps.LatLng(pickupLat, pickupLng);
          const meters = window.google.maps.geometry.spherical.computeDistanceBetween(p1, p2);
          const km = (meters / 1000).toFixed(1);
          const mins = Math.max(1, Math.round(meters / 500)); // Rough 30km/h city driving speed
          setLiveDistance(`${km} km away`);
          setLiveEta(`${mins} min${mins > 1 ? 's' : ''}`);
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
  }, [driverPos, pickupAddress, pickupLat, pickupLng, driverName]);

  return (
    <div className="space-y-4 font-sans">
      
      {/* Live ETA Header Card */}
      <div className="bg-emerald-600 text-white p-5 rounded-3xl shadow-lg flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            <Car className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-100 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-white animate-ping" />
              Live Driver Location
            </div>
            <div className="text-lg font-black text-white">{driverName} is on the way</div>
          </div>
        </div>

        <div className="text-right bg-white/20 px-4 py-2 rounded-2xl backdrop-blur-sm">
          <div className="text-[10px] font-extrabold uppercase text-emerald-100">Driver Arrival ETA</div>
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
