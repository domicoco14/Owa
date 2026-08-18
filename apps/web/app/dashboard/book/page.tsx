'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Navigation, Clock, Car, Users, ArrowRight, LocateFixed, Search, AlertTriangle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../lib/api';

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
  const [selectedRide, setSelectedRide] = useState<'INSTANT' | 'CARPOOL' | null>(null);

  const [isSearching, setIsSearching] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);

  // Default Center: Lagos, Nigeria
  const defaultCenter = { lat: 6.5244, lng: 3.3792 };

  // 1. Initialize Google Maps via robust Script Injection
  useEffect(() => {
    let isMounted = true;
    if (typeof window === 'undefined') return;

    // Global Auth Failure Handler
    (window as any).gm_authFailure = () => {
      console.error('Google Maps Auth Failure detected.');
      if (isMounted) {
        setMapError('Google Maps Key Error: Please verify your Google Cloud Console API settings.');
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
              strokeWeight: 5,
              strokeOpacity: 0.8,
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

    // If Google Maps is already on the window
    if (window.google && window.google.maps) {
      initMapInstance();
      return;
    }

    // Inject Google Maps script dynamically
    const scriptId = 'google-maps-sdk-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement;

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        initMapInstance();
      };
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
      if (script) {
        script.removeEventListener('load', initMapInstance);
      }
    };
  }, []);

  // Auto-detect user current location via Geolocation API & Google Geocoder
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
        (err) => {
          console.warn('Geolocation failed:', err);
          setIsDetecting(false);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  };

  // Run location detection once map ready
  useEffect(() => {
    if (map) {
      handleDetectLocation();
    }
  }, [map]);

  // Calculate Route & Render Markers/Polylines
  useEffect(() => {
    if (!pickupLocation || !dropoffLocation) return;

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
                setRouteInfo({
                  distanceText: leg.distance.text,
                  durationText: leg.duration.text,
                  distanceValue: leg.distance.value / 1000,
                });
              }
            }
          }
        );
      } catch (e) {
        console.error('Directions error:', e);
      }
    }
  }, [pickupLocation, dropoffLocation, map]);

  const calculateFare = (type: 'INSTANT' | 'CARPOOL') => {
    if (!routeInfo) return 0;
    const baseFare = type === 'INSTANT' ? 1500 : 800;
    const perKmRate = type === 'INSTANT' ? 300 : 150;
    return Math.round(baseFare + routeInfo.distanceValue * perKmRate);
  };

  const handleBookRide = async () => {
    if (!selectedRide || !pickupLocation || !dropoffLocation || !routeInfo) return;

    setIsSearching(true);
    try {
      const payload = {
        type: selectedRide,
        pickupAddress: pickup,
        dropoffAddress: dropoff,
        pickupLat: pickupLocation.lat,
        pickupLng: pickupLocation.lng,
        dropoffLat: dropoffLocation.lat,
        dropoffLng: dropoffLocation.lng,
        estimatedFare: calculateFare(selectedRide),
        distanceKm: routeInfo.distanceValue,
      };

      const response = await apiFetch('/rides/request', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (response && response.ride) {
        router.push(`/dashboard/rides/${response.ride.id}`);
      } else {
        router.push('/dashboard/rides');
      }
    } catch (err: any) {
      console.warn('Backend ride request simulated:', err);
      setTimeout(() => {
        setIsSearching(false);
        router.push('/dashboard/overview');
      }, 1500);
    }
  };

  return (
    <div className="relative w-full h-[calc(100vh-5rem)] overflow-hidden bg-slate-900">
      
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
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-900/60 backdrop-blur-md">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-white font-bold text-sm tracking-wide">Loading Google Maps...</p>
          </div>
        </div>
      )}

      {/* Floating Interactive Booking Panel */}
      <div className="absolute top-6 left-6 z-20 w-full max-w-md">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white/95 backdrop-blur-2xl p-6 sm:p-8 rounded-[2.5rem] border border-white/60 shadow-[0_30px_100px_-20px_rgba(0,0,0,0.3)]"
        >
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Book a Ride</h2>
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 border border-blue-100 rounded-full">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              <span className="text-xs font-bold text-blue-700">Ówà Google Engine</span>
            </div>
          </div>

          {/* Location Inputs */}
          <div className="space-y-4 relative mb-6">
            
            {/* Pickup Input */}
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-blue-600 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />
              </div>
              <input
                ref={pickupInputRef}
                type="text"
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                placeholder="Enter pickup location..."
                className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-sm"
              />
              <button
                onClick={handleDetectLocation}
                disabled={isDetecting}
                title="Use current location"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors disabled:opacity-50"
              >
                <LocateFixed className={`w-5 h-5 ${isDetecting ? 'animate-spin text-blue-600' : ''}`} />
              </button>
            </div>

            {/* Connecting Indicator */}
            <div className="absolute left-6 top-1/2 -translate-y-1/2 w-0.5 h-6 bg-slate-200 -z-0 pointer-events-none" />

            {/* Dropoff Input */}
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-slate-900 bg-slate-900" />
              <input
                ref={dropoffInputRef}
                type="text"
                value={dropoff}
                onChange={(e) => setDropoff(e.target.value)}
                placeholder="Where to?"
                className="w-full pl-12 pr-12 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition-all text-sm"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-slate-400">
                <Search className="w-5 h-5" />
              </div>
            </div>

          </div>

          {/* Route Summary */}
          {routeInfo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="p-4 bg-blue-50/50 border border-blue-100 rounded-2xl mb-6 flex justify-between items-center"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-600 text-white rounded-xl">
                  <Navigation className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Distance & Time</p>
                  <p className="text-base font-black text-slate-900">{routeInfo.distanceText} • {routeInfo.durationText}</p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Ride Options */}
          {routeInfo && (
            <div className="space-y-3 mb-6">
              
              {/* Instant Ride Option */}
              <button
                onClick={() => setSelectedRide('INSTANT')}
                className={`w-full p-4 rounded-2xl border transition-all text-left flex items-center justify-between group ${
                  selectedRide === 'INSTANT'
                    ? 'border-blue-600 bg-blue-50/50 shadow-md ring-2 ring-blue-600/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl transition-colors ${selectedRide === 'INSTANT' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                    <Car className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Ówà Instant</h4>
                    <p className="text-xs font-medium text-slate-500">Private ride • 2-4 mins pickup</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-slate-900 text-lg">₦{calculateFare('INSTANT').toLocaleString()}</p>
                </div>
              </button>

              {/* Smart Carpool Option */}
              <button
                onClick={() => setSelectedRide('CARPOOL')}
                className={`w-full p-4 rounded-2xl border transition-all text-left flex items-center justify-between group ${
                  selectedRide === 'CARPOOL'
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-md ring-2 ring-indigo-600/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl transition-colors ${selectedRide === 'CARPOOL' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">Ówà Smart Pool</h4>
                    <p className="text-xs font-medium text-slate-500">Shared commute • Save up to 50%</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-black text-slate-900 text-lg">₦{calculateFare('CARPOOL').toLocaleString()}</p>
                </div>
              </button>

            </div>
          )}

          {/* Book Action Button */}
          <button
            disabled={!selectedRide || isSearching}
            onClick={handleBookRide}
            className="w-full py-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold rounded-2xl transition-all shadow-xl flex items-center justify-center gap-2 text-sm"
          >
            {isSearching ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Finding Nearby Drivers...</span>
              </div>
            ) : (
              <>
                <span>Request {selectedRide ? `Ówà ${selectedRide}` : 'Ride'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

        </motion.div>
      </div>
    </div>
  );
}
