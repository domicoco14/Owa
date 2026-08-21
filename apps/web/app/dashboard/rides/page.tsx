'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Navigation, Clock, Car, Phone, Star, ShieldCheck, User, Check, AlertCircle } from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { supabase } from '../../../lib/supabase';
import Link from 'next/link';

export default function MyRides() {
  const [activeRides, setActiveRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRides = async () => {
    let ridesList: any[] = [];

    // 1. Check Supabase Cloud Auth Session metadata
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.user_metadata?.active_ride_request) {
        const r = session.user.user_metadata.active_ride_request;
        ridesList.push({
          id: r.id || 'ride_' + Date.now(),
          pickupLocation: r.pickupAddress || r.pickup || 'Lagos, Nigeria',
          dropoffLocation: r.dropoffAddress || r.dropoff || 'Lagos, Nigeria',
          fareAmount: r.offeredFare || r.estimatedFare || 5000,
          status: r.status || 'SEARCHING',
          counterBids: r.counterBids || [],
          trip: {
            tripType: r.type === 'CARPOOL' ? 'CARPOOL' : 'INSTANT_RIDE',
            driver: {
              fullName: r.driverName || 'Verified Ówà Driver',
              phoneNumber: '+234 903 972 5859',
            },
            vehicle: {
              make: 'Toyota',
              model: 'Corolla',
              color: 'Silver',
              plateNumber: 'LSD-482AA',
              isVerified: true,
            }
          }
        });
      }
    } catch (sErr) {
      console.warn('Supabase cloud ride fetch notice:', sErr);
    }

    // 2. Check Local Persistence
    if (typeof window !== 'undefined') {
      const stored = JSON.parse(localStorage.getItem('owa_active_ride_requests') || '[]');
      if (Array.isArray(stored) && stored.length > 0) {
        const mapped = stored.map((r: any) => ({
          id: r.id || 'ride_' + Date.now(),
          pickupLocation: r.pickupAddress || r.pickup || 'Lagos, Nigeria',
          dropoffLocation: r.dropoffAddress || r.dropoff || 'Lagos, Nigeria',
          fareAmount: r.offeredFare || r.estimatedFare || 5000,
          status: r.status || 'SEARCHING',
          counterBids: r.counterBids || [],
          trip: {
            tripType: r.type === 'CARPOOL' ? 'CARPOOL' : 'INSTANT_RIDE',
            driver: {
              fullName: r.driverName || 'Verified Ówà Driver',
              phoneNumber: '+234 903 972 5859',
            },
            vehicle: {
              make: 'Toyota',
              model: 'Corolla',
              color: 'Silver',
              plateNumber: 'LSD-482AA',
              isVerified: true,
            }
          }
        }));

        mapped.forEach((m: any) => {
          if (!ridesList.some((r) => r.id === m.id)) {
            ridesList.push(m);
          }
        });
      }
    }

    // 3. Check owa_last_active_booking fallback persistence
    if (typeof window !== 'undefined') {
      const last = JSON.parse(localStorage.getItem('owa_last_active_booking') || 'null');
      if (last && !ridesList.some((r) => r.id === last.id)) {
        ridesList.unshift({
          id: last.id || 'ride_' + Date.now(),
          pickupLocation: last.pickupAddress || last.pickup || 'Lagos, Nigeria',
          dropoffLocation: last.dropoffAddress || last.dropoff || 'Lagos, Nigeria',
          fareAmount: last.offeredFare || last.estimatedFare || 5000,
          status: last.status || 'SEARCHING',
          counterBids: last.counterBids || [],
          trip: {
            tripType: last.type === 'CARPOOL' ? 'CARPOOL' : 'INSTANT_RIDE',
            driver: {
              fullName: last.driverName || 'Searching for nearby drivers...',
              phoneNumber: '+234 903 972 5859',
            },
            vehicle: {
              make: 'Toyota',
              model: 'Corolla',
              color: 'Silver',
              plateNumber: 'LSD-482AA',
              isVerified: true,
            }
          }
        });
      }
    }

    // 4. Fetch from Next.js Global API /api/rides
    try {
      const res = await fetch('/api/rides');
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.allRides)) {
          data.allRides.forEach((m: any) => {
            const idx = ridesList.findIndex((r) => r.id === m.id);
            const mappedRide = {
              id: m.id || 'ride_' + Date.now(),
              pickupLocation: m.pickupAddress || m.pickup || 'Lagos, Nigeria',
              dropoffLocation: m.dropoffAddress || m.dropoff || 'Lagos, Nigeria',
              fareAmount: m.offeredFare || m.estimatedFare || 5000,
              status: m.status || 'SEARCHING',
              counterBids: m.counterBids || [],
              trip: {
                tripType: m.type === 'CARPOOL' ? 'CARPOOL' : 'INSTANT_RIDE',
                driver: {
                  fullName: m.driverName || 'Searching for nearby drivers...',
                  phoneNumber: '+234 903 972 5859',
                },
                vehicle: {
                  make: 'Toyota',
                  model: 'Corolla',
                  color: 'Silver',
                  plateNumber: 'LSD-482AA',
                  isVerified: true,
                }
              }
            };

            if (idx !== -1) {
              ridesList[idx] = mappedRide;
            } else {
              ridesList.unshift(mappedRide);
            }
          });
        }
      }
    } catch (gErr) {
      console.warn('Global API rides fetch notice:', gErr);
    }

    // 6. Hard-sanitize all rides: if status is NOT ACCEPTED, FORCE driver & vehicle to NULL
    const cleansedList = ridesList.map((r: any) => {
      const isAccepted = r.status === 'ACCEPTED';
      return {
        ...r,
        trip: isAccepted ? r.trip : null,
        driver: isAccepted ? (r.driver || r.trip?.driver) : null,
        vehicle: isAccepted ? (r.vehicle || r.trip?.vehicle) : null,
      };
    });

    setActiveRides(cleansedList);
    setLoading(false);
  };

  const channelRef = React.useRef<any>(null);

  useEffect(() => {
    fetchRides();

    // Subscribe to Supabase Realtime WebSockets for Driver Counter-Bids & Acceptance
    const liveChannel = supabase.channel('owa_live_rides_v2');
    channelRef.current = liveChannel;

    liveChannel
      .on('broadcast', { event: 'DRIVER_ACCEPTED' }, (payload) => {
        console.log('Driver Accepted Event received on Passenger MyRides:', payload);
        if (payload?.payload) {
          const { rideId, driverName, agreedFare } = payload.payload;
          setActiveRides((prev) => 
            prev.map((r) => r.id === rideId ? { 
              ...r, 
              status: 'ACCEPTED', 
              fareAmount: agreedFare,
              trip: {
                ...r.trip,
                driver: { ...r.trip.driver, fullName: driverName }
              }
            } : r)
          );
        }
      })
      .on('broadcast', { event: 'DRIVER_COUNTER_BID' }, (payload) => {
        console.log('Driver Counter Bid received on Passenger MyRides:', payload);
        if (payload?.payload) {
          const { rideId, driverName, counterPrice } = payload.payload;
          setActiveRides((prev) => 
            prev.map((r) => r.id === rideId ? { 
              ...r, 
              counterBids: [
                ...(r.counterBids || []),
                { driverName, counterPrice, id: 'bid_' + Date.now() }
              ]
            } : r)
          );
        }
      })
      .subscribe((status) => {
        console.log('Passenger MyRides WebSocket Status:', status);
      });

    return () => {
      if (liveChannel) supabase.removeChannel(liveChannel);
    };
  }, []);

  const handleAcceptDriverBid = (rideId: string, bidPrice: number) => {
    setActiveRides((prev) => 
      prev.map((r) => r.id === rideId ? { ...r, status: 'ACCEPTED', fareAmount: bidPrice, counterBids: [] } : r)
    );

    // Broadcast passenger acceptance back to driver in real-time
    try {
      if (channelRef.current) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'PASSENGER_ACCEPTED_BID',
          payload: {
            rideId: rideId,
            acceptedPrice: bidPrice,
          }
        });
      }
    } catch (e) {
      console.warn('Passenger accept broadcast notice:', e);
    }

    // Update local persistence
    if (typeof window !== 'undefined') {
      const stored = JSON.parse(localStorage.getItem('owa_active_ride_requests') || '[]');
      const updated = stored.map((r: any) => r.id === rideId ? { ...r, status: 'ACCEPTED', offeredFare: bidPrice } : r);
      localStorage.setItem('owa_active_ride_requests', JSON.stringify(updated));
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-20">
        <div className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans max-w-5xl mx-auto pb-16">
      <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-6">My Active Rides</h1>
      
      {activeRides.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-100">
          <div className="w-20 h-20 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <Car className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">No Active Rides</h2>
          <p className="text-slate-500 max-w-sm mx-auto mb-6">You don't have any ongoing trips right now. Ready for your next journey?</p>
          <Link href="/dashboard/book" className="inline-block px-8 py-3.5 bg-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-colors text-sm">
            Book a Ride Now
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {activeRides.map((booking: any) => {
            const trip = booking.trip;
            const driver = trip?.driver;
            const vehicle = trip?.vehicle;
            const isAccepted = booking.status === 'ACCEPTED';

            return (
              <motion.div 
                key={booking.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden space-y-0"
              >
                {/* Status Header */}
                <div className={`px-6 py-4 flex items-center justify-between text-white ${
                  isAccepted ? 'bg-gradient-to-r from-emerald-600 to-teal-600' : 'bg-gradient-to-r from-blue-600 to-indigo-600'
                }`}>
                  <div className="flex items-center gap-2 font-extrabold text-sm">
                    <Navigation className="w-4 h-4 animate-pulse" />
                    {isAccepted ? 'Driver Accepted & On The Way' : 'Searching for Nearby Drivers...'}
                  </div>
                  <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider backdrop-blur-sm">
                    ₦{(booking.fareAmount || 5000).toLocaleString()}
                  </div>
                </div>

                <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                  
                  {/* Left Column: Route */}
                    <div className="space-y-6">
                    <div className="relative">
                      <div className="absolute left-[11px] top-6 bottom-6 w-0.5 bg-slate-200" />
                      
                      <div className="flex gap-4 items-start mb-6">
                        <div className="w-6 h-6 rounded-full bg-blue-100 border-2 border-blue-600 flex-shrink-0 z-10 mt-1" />
                        <div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">Pickup Location</div>
                          <div className="font-bold text-slate-800 text-base">{booking.pickupLocation}</div>
                        </div>
                      </div>

                      <div className="flex gap-4 items-start">
                        <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 z-10 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-0.5">Dropoff Location</div>
                          <div className="font-bold text-slate-800 text-base">{booking.dropoffLocation}</div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Pickup time estimate shown ONLY when driver is accepted */}
                    {isAccepted && (
                      <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 flex items-center justify-between text-xs">
                        <div className="text-emerald-700 font-bold uppercase tracking-wider">Driver Arrival ETA</div>
                        <div className="font-black text-emerald-900 text-sm flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-emerald-600" /> 
                          3 - 5 mins
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Driver Info & Counter Bids */}
                  <div className="space-y-6">
                    
                    {/* Incoming Driver Counter Bids Negotiation Queue */}
                    {booking.counterBids && booking.counterBids.length > 0 && !isAccepted && (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                          <AlertCircle className="w-4 h-4 text-blue-600" /> Incoming Driver Counter Offers
                        </h4>
                        {booking.counterBids.map((bid: any) => (
                          <div key={bid.id} className="p-4 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between">
                            <div>
                              <span className="font-bold text-slate-900 text-sm block">{bid.driverName}</span>
                              <span className="text-xs font-semibold text-blue-700">Counter Price: ₦{bid.counterPrice.toLocaleString()}</span>
                            </div>
                            <button
                              onClick={() => handleAcceptDriverBid(booking.id, bid.counterPrice)}
                              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center gap-1 shadow-md"
                            >
                              <Check className="w-3.5 h-3.5" /> Accept ₦{bid.counterPrice.toLocaleString()}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Driver & Vehicle Card - ONLY SHOWN WHEN A DRIVER ACCEPTS */}
                    {isAccepted ? (
                      <div className="space-y-4">
                        {/* Driver Card */}
                        <div className="flex items-center gap-4 bg-emerald-50 p-4 rounded-2xl border border-emerald-200">
                          <div className="w-14 h-14 bg-emerald-600 text-white rounded-full flex items-center justify-center flex-shrink-0 font-black text-xl shadow-md">
                            {(driver?.fullName || booking.driverName || 'D').charAt(0)}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-bold text-slate-900 text-base">{driver?.fullName || booking.driverName}</h3>
                            <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700 mt-0.5">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> 5.0 Star (Verified Driver)
                            </div>
                          </div>
                          <a href={`tel:${driver?.phoneNumber || '09039725859'}`} className="w-11 h-11 bg-white rounded-full shadow-sm border border-emerald-200 flex items-center justify-center text-emerald-600 hover:bg-emerald-100 transition-colors">
                            <Phone className="w-4 h-4" />
                          </a>
                        </div>

                        {/* Vehicle Details */}
                        {vehicle && (
                          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-4">
                            <div className="w-14 h-11 bg-slate-200 rounded-lg flex flex-col items-center justify-center border border-slate-300">
                              <div className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">{vehicle.make}</div>
                            </div>
                            <div>
                              <div className="font-bold text-slate-800 text-sm">{vehicle.color} {vehicle.make} {vehicle.model}</div>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="bg-slate-200 px-2 py-0.5 rounded text-xs font-black text-slate-700 tracking-wider">
                                  {vehicle.plateNumber}
                                </span>
                                <div className="flex items-center text-[10px] font-bold text-emerald-600 gap-1 bg-emerald-50 px-2 py-0.5 rounded">
                                  <ShieldCheck className="w-3 h-3" /> Verified Vehicle
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* Live Radar Searching Card when waiting for driver bids */
                      <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50/50 rounded-3xl border border-blue-100/80 text-center space-y-4">
                        <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center mx-auto shadow-lg shadow-blue-600/30 animate-pulse">
                          <Navigation className="w-8 h-8" />
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900 text-base">Searching for Nearby Drivers...</h4>
                          <p className="text-slate-500 text-xs mt-1 max-w-xs mx-auto">Your ride request has been broadcasted to registered drivers in Akoka & Yaba.</p>
                        </div>
                        {(!booking.counterBids || booking.counterBids.length === 0) && (
                          <div className="py-2.5 px-4 bg-white/90 rounded-xl text-xs font-bold text-blue-700 border border-blue-100 flex items-center justify-center gap-2 shadow-sm">
                            <div className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping" />
                            Waiting for drivers to bid or accept...
                          </div>
                        )}
                      </div>
                    )}

                  </div>

                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
