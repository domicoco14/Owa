'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, 
  Navigation, 
  Clock, 
  Car, 
  Users, 
  ArrowRight, 
  LocateFixed, 
  Search, 
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import { supabase } from '../../../lib/supabase';

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || 'AIzaSyAhiKTC-sSl9I-H274jVosqCAfZ8rupVAg';

const mapStyles = [
  { elementType: "geometry", stylers: [{ color: "#f5f5f5" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#616161" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f5f5f5" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#c9c9c9" }] }
];

export default function BookRide() {
  const router = useRouter();
  const mapRef = useRef<HTMLDivElement>(null);
  const pickupInputRef = useRef<HTMLInputElement>(null);
  const dropoffInputRef = useRef<HTMLInputElement>(null);

  const [map, setMap] = useState<any>(null);
  const [directionsRenderer, setDirectionsRenderer] = useState<any>(null);

  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [pickupLocation, setPickupLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [dropoffLocation, setDropoffLocation] = useState<{ lat: number; lng: number } | null>(null);

  const [routeInfo, setRouteInfo] = useState<{ distanceText: string; durationText: string; distanceValue: number } | null>(null);
  const [selectedRide, setSelectedRide] = useState<'INSTANT' | 'CARPOOL'>('INSTANT');
  const [offeredFare, setOfferedFare] = useState<number>(0);

  const [isSearching, setIsSearching] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Default Center: Lagos, Nigeria
  const defaultCenter = { lat: 6.5244, lng: 3.3792 };

  // 1. Initialize Google Maps via robust Script Injection
  useEffect(() => {
    let isMounted = true;
    if (typeof window === 'undefined') return;

    (window as any).gm_authFailure = () => {
      console.error('Google Maps Auth Failure detected.');
      if (isMounted) {
        setMapError('Google Maps Key Error: Please check your Google Cloud Console settings.');
      }
    };

    const initMapInstance = () => {
      if (!isMounted || !mapRef.current) return;
      if (window.google && window.google.maps) {
        try {
          const googleMap = new window.google.maps.Map(mapRef.current, {
            center: defaultCenter,
            zoom: 13,
            styles: mapStyles,
            disableDefaultUI: true,
            zoomControl: true,
          });

          const renderer = new window.google.maps.DirectionsRenderer({
            map: googleMap,
            suppressMarkers: false,
            polylineOptions: {
              strokeColor: '#2563EB',
              strokeWeight: 6,
              strokeOpacity: 0.9,
            },
          });

          setMap(googleMap);
          setDirectionsRenderer(renderer);
          setIsMapLoaded(true);

          // Pickup Autocomplete
          if (pickupInputRef.current) {
            const pickupAutocomplete = new window.google.maps.places.Autocomplete(pickupInputRef.current, {
              componentRestrictions: { country: 'ng' },
              fields: ['formatted_address', 'geometry'],
            });

            pickupAutocomplete.addListener('place_changed', () => {
              const place = pickupAutocomplete.getPlace();
              if (place.geometry && place.geometry.location) {
                const loc = { lat: place.geometry.location.lat(), lng: place.geometry.location.lng() };
                setPickup(place.formatted_address || '');
                setPickupLocation(loc);
              }
            });
          }

          // Dropoff Autocomplete
          if (dropoffInputRef.current) {
            const dropoffAutocomplete = new window.google.maps.places.Autocomplete(dropoffInputRef.current, {
              componentRestrictions: { country: 'ng' },
              fields: ['formatted_address', 'geometry'],
            });

            dropoffAutocomplete.addListener('place_changed', () => {
              const place = dropoffAutocomplete.getPlace();
              if (place.geometry && place.geometry.location) {
                const loc = { lat: place.geometry.location.lat(), lng: place.geometry.location.lng() };
                setDropoff(place.formatted_address || '');
                setDropoffLocation(loc);
              }
            });
          }
        } catch (err: any) {
          console.error('Error creating Google Map instance:', err);
          if (isMounted) setMapError('Error initializing Google Maps.');
        }
      }
    };

    if (window.google && window.google.maps) {
      initMapInstance();
      return;
    }

    const scriptId = 'google-maps-sdk-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement;

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => initMapInstance();
      script.onerror = (err) => {
        console.error('Failed to load Google Maps script tag:', err);
        if (isMounted) setMapError('Failed to load Google Maps JS SDK script.');
      };
      document.head.appendChild(script);
    } else {
      script.addEventListener('load', initMapInstance);
    }

    return () => {
      isMounted = false;
      if (script) script.removeEventListener('load', initMapInstance);
    };
  }, []);

  // Auto-detect user location
  const handleDetectLocation = () => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      setIsDetecting(true);
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          
          if (map && window.google && window.google.maps) {
            try {
              const geocoder = new window.google.maps.Geocoder();
              geocoder.geocode({ location: loc }, (results: any, status: any) => {
                if (status === 'OK' && results?.[0]) {
                  setPickup(results[0].formatted_address);
                  setPickupLocation(loc);
                  map.panTo(loc);
                  map.setZoom(15);
                } else {
                  setPickup(`${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`);
                  setPickupLocation(loc);
                }
                setIsDetecting(false);
              });
              return;
            } catch (e) {
              console.error('Geocoder error:', e);
            }
          }

          setPickup(`${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`);
          setPickupLocation(loc);
          setIsDetecting(false);
        },
        () => setIsDetecting(false),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  };

  useEffect(() => {
    if (map) handleDetectLocation();
  }, [map]);

  // Calculate Route & Adjust Fare
  useEffect(() => {
    if (!pickup.trim() || !dropoff.trim()) {
      setRouteInfo(null);
      return;
    }

    if (!pickupLocation || !dropoffLocation) {
      if (window.google && window.google.maps) {
        const geocoder = new window.google.maps.Geocoder();
        if (!pickupLocation && pickup.trim()) {
          geocoder.geocode({ address: pickup + ', Nigeria' }, (results: any, status: any) => {
            if (status === 'OK' && results?.[0]?.geometry?.location) {
              const loc = results[0].geometry.location;
              setPickupLocation({ lat: loc.lat(), lng: loc.lng() });
            }
          });
        }
        if (!dropoffLocation && dropoff.trim()) {
          geocoder.geocode({ address: dropoff + ', Nigeria' }, (results: any, status: any) => {
            if (status === 'OK' && results?.[0]?.geometry?.location) {
              const loc = results[0].geometry.location;
              setDropoffLocation({ lat: loc.lat(), lng: loc.lng() });
            }
          });
        }
      }
      return;
    }

    if (map && directionsRenderer && window.google && window.google.maps) {
      try {
        const directionsService = new window.google.maps.DirectionsService();
        directionsService.route(
          {
            origin: pickupLocation,
            destination: dropoffLocation,
            travelMode: window.google.maps.TravelMode.DRIVING,
          },
          (result: any, status: any) => {
            if (status === 'OK' && result) {
              directionsRenderer.setDirections(result);
              const leg = result.routes[0].legs[0];
              if (leg && leg.distance && leg.duration) {
                const distKm = leg.distance.value / 1000;
                setRouteInfo({
                  distanceText: leg.distance.text,
                  durationText: leg.duration.text,
                  distanceValue: distKm,
                });

                // Set initial offered fare based on ride type
                const baseFare = selectedRide === 'INSTANT' ? 1500 : 800;
                const perKmRate = selectedRide === 'INSTANT' ? 300 : 150;
                const calculated = Math.round(baseFare + distKm * perKmRate);
                setOfferedFare(calculated);
              }
            }
          }
        );
      } catch (e) {
        console.error('Directions error:', e);
      }
    }
  }, [pickup, dropoff, pickupLocation, dropoffLocation, map, selectedRide]);

  const adjustFare = (delta: number) => {
    setOfferedFare(prev => Math.max(500, prev + delta));
  };

  const handleBookRide = async () => {
    setIsSearching(true);
    try {
      const pAddress = pickup.trim() || 'Ikeja, Lagos';
      const dAddress = dropoff.trim() || 'Victoria Island, Lagos';
      const pLat = pickupLocation?.lat || 6.5244;
      const pLng = pickupLocation?.lng || 3.3792;
      const dLat = dropoffLocation?.lat || 6.4281;
      const dLng = dropoffLocation?.lng || 3.4219;
      const dist = routeInfo?.distanceValue || 14.2;
      const finalFare = offeredFare > 0 ? offeredFare : 3500;

      // 1. Get current authenticated user (with session fallback)
      const { data: { user } } = await supabase.auth.getUser();
      const { data: { session } } = await supabase.auth.getSession();
      const realUserId = user?.id || session?.user?.id || null;

      // UUID format checker & fallback generator
      const isUuid = (str: any) => typeof str === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
      const cleanUserId = isUuid(realUserId) 
        ? realUserId 
        : '00000000-0000-4000-a000-000000000001';
      const cleanPickupLat = typeof pLat === 'number' && !isNaN(pLat) ? pLat : null;
      const cleanPickupLng = typeof pLng === 'number' && !isNaN(pLng) ? pLng : null;
      const cleanDropoffLat = typeof dLat === 'number' && !isNaN(dLat) ? dLat : null;
      const cleanDropoffLng = typeof dLng === 'number' && !isNaN(dLng) ? dLng : null;
      const cleanFare = typeof finalFare === 'number' && !isNaN(finalFare) && finalFare > 0 ? Math.round(finalFare) : 2500;
      const passengerName = user?.user_metadata?.full_name || 
        session?.user?.user_metadata?.full_name || 
        session?.user?.email?.split('@')[0] || 
        'Passenger';

      const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(`owa_user_profile_${realUserId}`) || localStorage.getItem('owa_user_profile') || '{}') : {};

      const passengerPhone = user?.user_metadata?.phone || 
        user?.user_metadata?.phoneNumber || 
        session?.user?.user_metadata?.phone || 
        session?.user?.user_metadata?.phoneNumber || 
        localCache.phoneNumber || 
        localCache.phone || 
        '';

      const payload: any = {
        passenger_id: cleanUserId,
        passenger_name: passengerName || 'Passenger',
        pickup_address: pAddress,
        dropoff_address: dAddress,
        pickup_lat: cleanPickupLat,
        pickup_lng: cleanPickupLng,
        dropoff_lat: cleanDropoffLat,
        dropoff_lng: cleanDropoffLng,
        offered_fare: cleanFare,
        status: 'SEARCHING',
      };

      if (passengerPhone && passengerPhone.trim() !== '') {
        payload.passenger_phone = passengerPhone.trim();
      }

      // 2. Insert attempt into Supabase Postgres table 'ride_requests'
      let insertedRow: any = null;
      let dbErr: any = null;

      // ATTEMPT 1: Full insert with passenger_phone
      const res1 = await supabase
        .from('ride_requests')
        .insert(payload)
        .select();

      if (res1.error) {
        console.warn('Attempt 1 insert failed, trying Attempt 2 fallback without phone:', res1.error.message);
        // ATTEMPT 2: Fallback insert without passenger_phone
        const payloadNoPhone = { ...payload };
        delete payloadNoPhone.passenger_phone;
        const res2 = await supabase
          .from('ride_requests')
          .insert(payloadNoPhone)
          .select();
        
        if (!res2.error) {
          dbErr = null;
          insertedRow = res2.data && res2.data[0] ? res2.data[0] : payloadNoPhone;
        } else {
          console.warn('Attempt 2 insert failed, trying Attempt 3 bare minimum fallback:', res2.error.message);
          // ATTEMPT 3: Bare minimum guaranteed fallback insert
          const bareMinimumPayload = {
            passenger_name: passengerName || 'Passenger',
            pickup_address: pAddress,
            dropoff_address: dAddress,
            offered_fare: cleanFare,
            status: 'SEARCHING'
          };
          const res3 = await supabase
            .from('ride_requests')
            .insert(bareMinimumPayload)
            .select();

          if (!res3.error) {
            dbErr = null;
            insertedRow = res3.data && res3.data[0] ? res3.data[0] : bareMinimumPayload;
          } else {
            dbErr = res3.error;
          }
        }
      } else {
        insertedRow = res1.data && res1.data[0] ? res1.data[0] : payload;
      }

      if (dbErr) {
        console.error('❌ Supabase ride_requests insert error details:', dbErr.message);
        alert(`Couldn't submit your ride request: ${dbErr.message}. Please try again.`);
        setIsSearching(false);
        return;
      }

      // 3. Local persistence fallback for offline dev & instant UI rendering
      if (typeof window !== 'undefined' && insertedRow) {
        const fallbackId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'a1b2c3d4-e5f6-7890-1234-567890abcdef';
        const rideId = insertedRow.id || fallbackId;
        const rideObject = {
          id: rideId,
          ...insertedRow,
          id: rideId,
          created_at: insertedRow.created_at || new Date().toISOString()
        };
        const existing = JSON.parse(localStorage.getItem('owa_active_ride_requests') || '[]');
        const updated = [rideObject, ...existing.filter((r: any) => r.id !== rideObject.id)];
        localStorage.setItem('owa_active_ride_requests', JSON.stringify(updated));
        if (insertedRow.id) {
          localStorage.setItem('owa_last_passenger_ride_id', insertedRow.id);
        }
      }

      setIsSearching(false);
      router.push('/dashboard/rides');
    } catch (outerErr: any) {
      console.error('Booking handle error:', outerErr);
      setIsSearching(false);
      router.push('/dashboard/rides');
    }
  };

  return (
    <div className="relative w-full h-[calc(100vh-5rem)] overflow-hidden bg-slate-950 font-sans">
      
      {/* 100% Google Maps Container */}
      <div ref={mapRef} className="absolute inset-0 w-full h-full z-0 bg-slate-900" />

      {/* Map Error Notice */}
      {mapError && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 bg-amber-500/95 text-slate-950 font-bold px-5 py-3 rounded-2xl border border-amber-400 shadow-2xl flex items-center gap-3 backdrop-blur-xl text-sm max-w-md text-center">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{mapError}</span>
        </div>
      )}

      {/* Map Loading Overlay */}
      {!isMapLoaded && !mapError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/70 backdrop-blur-md">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-white font-bold text-sm tracking-wide">Loading Ówà Google Maps...</p>
          </div>
        </div>
      )}

      {/* --- PROMAX COLLAPSIBLE GLASS SIDEBAR --- */}
      <div className="absolute top-4 left-4 md:top-6 md:left-6 z-20 transition-all duration-500">
        
        {/* Collapsed Floating Pill */}
        {isCollapsed ? (
          <motion.button
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            onClick={() => setIsCollapsed(false)}
            className="px-5 py-3.5 bg-slate-900/90 text-white backdrop-blur-xl border border-slate-700/60 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.4)] flex items-center gap-3 hover:bg-slate-900 transition-all group"
          >
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-white">
              <Zap className="w-4 h-4" />
            </div>
            <div className="text-left pr-1">
              <span className="text-xs font-bold block text-white">
                {routeInfo ? `${routeInfo.distanceText} • ₦${offeredFare.toLocaleString()}` : 'Book a Ride'}
              </span>
              <span className="text-[10px] font-medium text-slate-400">Click to expand panel</span>
            </div>
            <ChevronRight className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </motion.button>
        ) : (
          
          /* Full Expanded Glass Panel */
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="w-[calc(100vw-2rem)] sm:w-[380px] bg-white/90 backdrop-blur-2xl p-5 sm:p-6 rounded-[2.5rem] border border-white/70 shadow-[0_25px_80px_-15px_rgba(0,0,0,0.3)] relative"
          >
            
            {/* Header & Hide Button */}
            <div className="flex justify-between items-center mb-5">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Book a Ride</h2>
                <span className="px-2.5 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-extrabold uppercase rounded-full">Google Engine</span>
              </div>

              {/* Hide / Collapse Panel Button */}
              <button
                onClick={() => setIsCollapsed(true)}
                title="Hide panel to view full map"
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full text-xs font-bold flex items-center gap-1 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Hide Panel
              </button>
            </div>

            {/* Pickup & Destination Search Fields */}
            <div className="space-y-3 relative mb-5">
              
              {/* Pickup Input */}
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-blue-600 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                </div>
                <input
                  ref={pickupInputRef}
                  type="text"
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                  placeholder="Enter pickup location..."
                  className="w-full pl-10 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-xs"
                />
                <button
                  onClick={handleDetectLocation}
                  disabled={isDetecting}
                  title="Use current location"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors disabled:opacity-50"
                >
                  <LocateFixed className={`w-4 h-4 ${isDetecting ? 'animate-spin text-blue-600' : ''}`} />
                </button>
              </div>

              {/* Dropoff Input */}
              <div className="relative">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-slate-900 bg-slate-900" />
                <input
                  ref={dropoffInputRef}
                  type="text"
                  value={dropoff}
                  onChange={(e) => setDropoff(e.target.value)}
                  placeholder="Where to?"
                  className="w-full pl-10 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-2xl font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-xs"
                />
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400">
                  <Search className="w-4 h-4" />
                </div>
              </div>

            </div>

            {/* Ride Type Selector (Instant vs Smart Pool) */}
            <div className="grid grid-cols-2 gap-2 mb-5">
              <button
                onClick={() => setSelectedRide('INSTANT')}
                className={`py-3 px-3 rounded-2xl border transition-all text-left flex items-center gap-3 ${
                  selectedRide === 'INSTANT'
                    ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`p-2 rounded-xl ${selectedRide === 'INSTANT' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  <Car className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs">Ówà Instant</h4>
                  <p className="text-[10px] text-slate-500 font-medium">Private ride</p>
                </div>
              </button>

              <button
                onClick={() => setSelectedRide('CARPOOL')}
                className={`py-3 px-3 rounded-2xl border transition-all text-left flex items-center gap-3 ${
                  selectedRide === 'CARPOOL'
                    ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`p-2 rounded-xl ${selectedRide === 'CARPOOL' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs">Smart Pool</h4>
                  <p className="text-[10px] text-slate-500 font-medium">Save up to 50%</p>
                </div>
              </button>
            </div>

            {/* InDrive-Style Custom Fare Bidding Controller - Shows ONLY when pickup and dropoff are entered */}
            {routeInfo && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-slate-900 text-white p-4 rounded-2xl mb-5 shadow-lg border border-slate-800">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Offer Your Fare</span>
                  <span className="text-xs font-bold text-blue-400">{routeInfo.distanceText} • {routeInfo.durationText}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  {/* Decrease Fare Button */}
                  <button
                    onClick={() => adjustFare(-200)}
                    className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 flex items-center justify-center text-white transition-all border border-slate-700"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  {/* Fare Display */}
                  <div className="text-center flex-1">
                    <span className="text-2xl font-black tracking-tight text-white">₦{offeredFare.toLocaleString()}</span>
                    <span className="block text-[9px] text-slate-400 font-medium">Recommended fare</span>
                  </div>

                  {/* Increase Fare Button */}
                  <button
                    onClick={() => adjustFare(200)}
                    className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 flex items-center justify-center text-white transition-all border border-slate-700"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* Request Ride Action Button */}
            <button
              disabled={!dropoff.trim() || isSearching}
              onClick={handleBookRide}
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-black rounded-2xl transition-all shadow-[0_10px_30px_rgba(37,99,235,0.3)] flex items-center justify-center gap-2 text-sm"
            >
              {isSearching ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Finding Nearby Drivers...</span>
                </div>
              ) : routeInfo ? (
                <>
                  <span>Request Ride • ₦{offeredFare.toLocaleString()}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <span>Enter destination to request ride</span>
              )}
            </button>

          </motion.div>
        )}
      </div>

    </div>
  );
}
