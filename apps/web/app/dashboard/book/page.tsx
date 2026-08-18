'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Navigation, Clock, Car, Users, ArrowRight, LocateFixed, Search } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../lib/api';
import { Loader } from '@googlemaps/js-api-loader';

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
  const [leafletMap, setLeafletMap] = useState<any>(null);
  const [leafletMarkers, setLeafletMarkers] = useState<any[]>([]);
  const [leafletPolyline, setLeafletPolyline] = useState<any>(null);

  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [pickupLocation, setPickupLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [dropoffLocation, setDropoffLocation] = useState<{ lat: number; lng: number } | null>(null);

  const [routeInfo, setRouteInfo] = useState<{ distanceText: string; durationText: string; distanceValue: number } | null>(null);
  const [selectedRide, setSelectedRide] = useState<'INSTANT' | 'CARPOOL' | null>(null);

  const [isSearching, setIsSearching] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [useOsmFallback, setUseOsmFallback] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Default Center: Lagos, Nigeria
  const defaultCenter = { lat: 6.5244, lng: 3.3792 };

  // 1. Initialize Leaflet (OpenStreetMap + CartoDB) Fallback
  const initLeafletMap = () => {
    if (typeof window === 'undefined' || !mapRef.current) return;
    
    // Load Leaflet CSS & JS dynamically
    const loadLeaflet = async () => {
      if (!(window as any).L) {
        if (!document.getElementById('leaflet-css')) {
          const link = document.createElement('link');
          link.id = 'leaflet-css';
          link.rel = 'stylesheet';
          link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          document.head.appendChild(link);
        }

        await new Promise((resolve, reject) => {
          if (document.getElementById('leaflet-js')) {
            resolve(true);
            return;
          }
          const script = document.createElement('script');
          script.id = 'leaflet-js';
          script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
          script.onload = () => resolve(true);
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      const L = (window as any).L;
      if (L && mapRef.current && !leafletMap) {
        // Clear container if Google Map failed
        mapRef.current.innerHTML = '';

        const lMap = L.map(mapRef.current, {
          center: [defaultCenter.lat, defaultCenter.lng],
          zoom: 13,
          zoomControl: false
        });

        // Sleek CartoDB Voyager Tile Layer
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; OpenStreetMap &copy; CARTO',
          subdomains: 'abcd',
          maxZoom: 19
        }).addTo(lMap);

        L.control.zoom({ position: 'bottomright' }).addTo(lMap);

        setLeafletMap(lMap);
        setUseOsmFallback(true);
        setIsMapLoaded(true);
      }
    };

    loadLeaflet().catch(err => {
      console.error('Leaflet fallback error:', err);
      setIsMapLoaded(true);
    });
  };

  // 2. Initialize Google Maps & Autocomplete with automatic fallback
  useEffect(() => {
    let isMounted = true;
    if (typeof window === 'undefined') return;

    // Listen for Google Maps Authentication Failure
    (window as any).gm_authFailure = () => {
      console.error('Google Maps Auth Failure: Invalid or un-activated API Key.');
      setMapError('Google Maps Authentication Failed. Please check your Google Maps API Key.');
    };

    try {
      const loader = new Loader({
        apiKey: GOOGLE_MAPS_API_KEY,
        version: 'weekly',
        libraries: ['places', 'geometry'],
      });

      loader.load().then(() => {
        if (!isMounted) return;

        if (mapRef.current && window.google && window.google.maps) {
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
        } else {
          initLeafletMap();
        }
      }).catch(err => {
        console.warn('Google Maps failed to load, initializing OpenStreetMap:', err);
        if (isMounted) {
          initLeafletMap();
        }
      });
    } catch (err) {
      console.warn('Google Maps initialization caught error, using OpenStreetMap:', err);
      if (isMounted) {
        initLeafletMap();
      }
    }

    return () => {
      isMounted = false;
    };
  }, []);

  // 3. OpenStreetMap Reverse & Forward Geocoding Helper
  const searchOsmLocation = async (query: string) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=ng&limit=1`);
      const data = await res.json();
      if (data && data.length > 0) {
        const item = data[0];
        return {
          address: item.display_name,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon)
        };
      }
    } catch (e) {
      console.error('OSM Geocode error:', e);
    }
    return null;
  };

  // 4. Auto-detect user current location
  const handleDetectLocation = () => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      setIsDetecting(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const loc = { lat: position.coords.latitude, lng: position.coords.longitude };
          
          if (map && window.google) {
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
              console.warn('Google Geocoder failed, falling back to Nominatim');
            }
          }

          // OpenStreetMap Reverse Geocoding fallback
          try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${loc.lat}&lon=${loc.lng}`);
            const data = await res.json();
            const addressName = data.display_name ? data.display_name.split(',').slice(0, 3).join(', ') : 'Current Location';
            setPickup(addressName);
            setPickupLocation(loc);

            if (leafletMap) {
              leafletMap.setView([loc.lat, loc.lng], 14);
            }
          } catch (err) {
            setPickup('Current Location');
            setPickupLocation(loc);
          } finally {
            setIsDetecting(false);
          }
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
    if (map || leafletMap) {
      handleDetectLocation();
    }
  }, [map, leafletMap]);

  // 5. Calculate Route & Render Markers/Polylines
  useEffect(() => {
    if (!pickupLocation || !dropoffLocation) return;

    // Google Maps Route calculation
    if (map && directionsRenderer && window.google) {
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
        return;
      } catch (e) {
        console.warn('Google Directions failed, using Haversine calculation');
      }
    }

    // Leaflet / OpenStreetMap Route calculation & Marker placing
    const L = (window as any).L;
    if (leafletMap && L) {
      // Clear previous markers & polyline
      leafletMarkers.forEach(m => leafletMap.removeLayer(m));
      if (leafletPolyline) leafletMap.removeLayer(leafletPolyline);

      const pMarker = L.marker([pickupLocation.lat, pickupLocation.lng]).addTo(leafletMap).bindPopup('Pickup Location');
      const dMarker = L.marker([dropoffLocation.lat, dropoffLocation.lng]).addTo(leafletMap).bindPopup('Destination');
      
      const poly = L.polyline([
        [pickupLocation.lat, pickupLocation.lng],
        [dropoffLocation.lat, dropoffLocation.lng]
      ], { color: '#2563EB', weight: 5, opacity: 0.8 }).addTo(leafletMap);

      leafletMap.fitBounds(poly.getBounds(), { padding: [50, 50] });

      setLeafletMarkers([pMarker, dMarker]);
      setLeafletPolyline(poly);

      // Haversine Distance Calculation for OSM fallback
      const R = 6371; // km
      const dLat = (dropoffLocation.lat - pickupLocation.lat) * Math.PI / 180;
      const dLon = (dropoffLocation.lng - pickupLocation.lng) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(pickupLocation.lat * Math.PI / 180) * Math.cos(dropoffLocation.lat * Math.PI / 180) *
                Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const distKm = parseFloat((R * c * 1.3).toFixed(1)); // 1.3x routing factor
      const durationMin = Math.round(distKm * 2.5); // ~25km/h avg speed

      setRouteInfo({
        distanceText: `${distKm} km`,
        durationText: `${durationMin} mins`,
        distanceValue: distKm
      });
    }
  }, [pickupLocation, dropoffLocation, map, leafletMap]);

  // Handle manual dropoff search for OSM fallback
  const handleDropoffSubmit = async () => {
    if (useOsmFallback && dropoff.length > 2 && !dropoffLocation) {
      const loc = await searchOsmLocation(dropoff);
      if (loc) {
        setDropoff(loc.address.split(',').slice(0, 3).join(', '));
        setDropoffLocation({ lat: loc.lat, lng: loc.lng });
      }
    }
  };

  // Dynamic Fare Formulas
  const instantFare = routeInfo ? Math.round(1000 + (routeInfo.distanceValue * 300)) : 4500;
  const poolFare = routeInfo ? Math.round(500 + (routeInfo.distanceValue * 100)) : 1200;

  // Confirm booking
  const handleConfirm = async () => {
    if (!pickup || !dropoff || !selectedRide) return;
    setIsSearching(true);
    setErrorMsg('');
    try {
      await apiFetch('/bookings/book', {
        method: 'POST',
        body: JSON.stringify({
          pickup,
          dropoff,
          rideType: selectedRide,
          fare: selectedRide === 'INSTANT' ? instantFare : poolFare,
          distance: routeInfo?.distanceText || 'N/A',
          duration: routeInfo?.durationText || 'N/A',
        })
      });
      router.push('/dashboard/rides');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to book ride');
      setIsSearching(false);
    }
  };

  return (
    <div className="relative h-[calc(100vh-6rem)] -m-6 md:-m-10 overflow-hidden bg-[#e5e9f0]">
      
      {/* 1. DUAL MAP CONTAINER (Google Maps or OpenStreetMap Voyager) */}
      <div ref={mapRef} className="absolute inset-0 z-0 w-full h-full" />

      {/* Loading Spinner */}
      {!isMapLoaded && (
        <div className="absolute inset-0 z-0 flex items-center justify-center bg-slate-100">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-bold text-slate-600">Loading Ówà Maps...</p>
          </div>
        </div>
      )}

      {/* 2. FOREGROUND FLOATING UI */}
      <div className="relative z-10 h-full w-full max-w-md mx-auto md:ml-10 flex flex-col justify-end md:justify-center p-4 pb-8 md:p-0">
        
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="bg-white/90 backdrop-blur-3xl shadow-[0_20px_60px_rgba(0,0,0,0.1)] rounded-[2rem] border border-white p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-black text-slate-900">Where to?</h2>
            {routeInfo && (
              <span className="text-xs font-bold bg-blue-50 text-blue-600 px-3 py-1 rounded-full border border-blue-100">
                {routeInfo.distanceText} • {routeInfo.durationText}
              </span>
            )}
          </div>

          {errorMsg && <div className="mb-4 text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">{errorMsg}</div>}

          {/* Location Inputs */}
          <div className="relative space-y-4 mb-2">
            
            {/* Connection Line */}
            <div className="absolute left-6 top-7 bottom-7 w-0.5 bg-slate-200" />

            {/* Pickup */}
            <div className="relative flex items-center bg-slate-100/80 rounded-2xl p-2 border border-slate-200/50 focus-within:border-blue-400 focus-within:bg-white transition-all shadow-inner">
              <div className="w-10 h-10 flex items-center justify-center z-10">
                <div className="w-3 h-3 rounded-full bg-blue-600 border-2 border-white shadow-sm" />
              </div>
              <input 
                ref={pickupInputRef}
                type="text" 
                placeholder={isDetecting ? 'Detecting your location...' : 'Enter pickup location'}
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                className="w-full bg-transparent border-none focus:ring-0 text-slate-800 font-bold placeholder:font-medium placeholder:text-slate-400 py-2 pr-10 outline-none"
              />
              <button 
                type="button"
                onClick={handleDetectLocation}
                className="absolute right-3 p-1.5 text-slate-400 hover:text-blue-600 transition-colors"
                title="Use Current Location"
              >
                <LocateFixed className={`w-5 h-5 ${isDetecting ? 'animate-spin text-blue-600' : ''}`} />
              </button>
            </div>

            {/* Dropoff */}
            <div className="relative flex items-center bg-slate-100/80 rounded-2xl p-2 border border-slate-200/50 focus-within:border-indigo-400 focus-within:bg-white transition-all shadow-inner">
              <div className="w-10 h-10 flex items-center justify-center z-10">
                <MapPin className="w-4 h-4 text-indigo-600" />
              </div>
              <input 
                ref={dropoffInputRef}
                type="text" 
                placeholder="Search destination"
                value={dropoff}
                onChange={(e) => setDropoff(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleDropoffSubmit(); }}
                onBlur={handleDropoffSubmit}
                className="w-full bg-transparent border-none focus:ring-0 text-slate-800 font-bold placeholder:font-medium placeholder:text-slate-400 py-2 pr-10 outline-none"
              />
              {useOsmFallback && (
                <button
                  type="button"
                  onClick={handleDropoffSubmit}
                  className="absolute right-3 p-1.5 text-slate-400 hover:text-indigo-600 transition-colors"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Ride Options */}
          <AnimatePresence>
            {(dropoff.length > 2 || routeInfo) && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="pt-6 pb-2 space-y-3">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Available Ówà Rides</h3>
                  
                  {/* Instant Ride Option */}
                  <button 
                    onClick={() => setSelectedRide('INSTANT')}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                      selectedRide === 'INSTANT' ? 'border-blue-600 bg-blue-50' : 'border-slate-100 hover:border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                        <Car className="w-6 h-6" />
                      </div>
                      <div className="text-left">
                        <div className="font-black text-slate-800">Ówà Instant</div>
                        <div className="text-xs font-medium text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {routeInfo ? routeInfo.durationText : '2 mins away'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-slate-800 text-lg">₦{instantFare.toLocaleString()}</div>
                    </div>
                  </button>

                  {/* Carpool Option */}
                  <button 
                    onClick={() => setSelectedRide('CARPOOL')}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                      selectedRide === 'CARPOOL' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-100 hover:border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center">
                        <Users className="w-6 h-6" />
                      </div>
                      <div className="text-left">
                        <div className="font-black text-slate-800">Ówà Pool</div>
                        <div className="text-xs font-medium text-slate-500 flex items-center gap-1">
                          <Navigation className="w-3 h-3" /> Shares route
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-slate-800 text-lg">₦{poolFare.toLocaleString()}</div>
                    </div>
                  </button>

                  {/* Confirm Button */}
                  <AnimatePresence>
                    {selectedRide && (
                      <motion.div
                        initial={{ y: 20, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        className="pt-4"
                      >
                        <button 
                          onClick={handleConfirm}
                          disabled={isSearching}
                          className="w-full py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-colors shadow-[0_10px_30px_rgba(15,23,42,0.2)] flex items-center justify-center gap-2"
                        >
                          {isSearching ? (
                            <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <>Confirm {selectedRide === 'INSTANT' ? 'Instant Ride' : 'Carpool'} <ArrowRight className="w-5 h-5" /></>
                          )}
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>

                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </motion.div>
      </div>
    </div>
  );
}
