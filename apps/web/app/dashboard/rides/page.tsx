'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Clock, Car, Phone, Star, ShieldCheck, User } from 'lucide-react';
import { apiFetch } from '../../../../lib/api';

export default function MyRides() {
  const [activeRides, setActiveRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRides = async () => {
      try {
        const rides = await apiFetch('/bookings/active');
        setActiveRides(rides || []);
      } catch (err) {
        console.error('Failed to fetch rides:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRides();
  }, []);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black text-slate-900 tracking-tight mb-8">Active Ride</h1>
      
      {activeRides.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-slate-100">
          <div className="w-20 h-20 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-6">
            <Car className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">No Active Rides</h2>
          <p className="text-slate-500 max-w-sm mx-auto mb-6">You don't have any ongoing trips right now. Want to go somewhere?</p>
          <a href="/dashboard/book" className="inline-block px-8 py-3 bg-blue-600 text-white font-bold rounded-xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-colors">
            Book a Ride
          </a>
        </div>
      ) : (
        <div className="space-y-6">
          {activeRides.map((booking: any) => {
            const trip = booking.trip;
            const driver = trip.driver;
            const vehicle = trip.vehicle;

            return (
              <motion.div 
                key={booking.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden"
              >
                {/* Status Header */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 flex items-center justify-between text-white">
                  <div className="flex items-center gap-2 font-bold">
                    <Navigation className="w-5 h-5 animate-pulse" />
                    Driver is on the way
                  </div>
                  <div className="bg-white/20 px-3 py-1 rounded-full text-sm font-semibold backdrop-blur-sm">
                    {trip.tripType === 'INSTANT_RIDE' ? 'Instant Ride' : 'Carpool'}
                  </div>
                </div>

                <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                  
                  {/* Left Column: Route */}
                  <div className="space-y-6">
                    <div className="relative">
                      {/* Connection Line */}
                      <div className="absolute left-[11px] top-6 bottom-6 w-0.5 bg-slate-200" />
                      
                      <div className="flex gap-4 items-start mb-6">
                        <div className="w-6 h-6 rounded-full bg-blue-100 border-2 border-blue-600 flex-shrink-0 z-10 mt-1" />
                        <div>
                          <div className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Pickup</div>
                          <div className="font-semibold text-slate-800 text-lg">{booking.pickupLocation}</div>
                        </div>
                      </div>

                      <div className="flex gap-4 items-start">
                        <div className="w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center flex-shrink-0 z-10 mt-1">
                          <MapPin className="w-4 h-4 text-indigo-600" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Dropoff</div>
                          <div className="font-semibold text-slate-800 text-lg">{booking.dropoffLocation}</div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
                      <div className="text-slate-500 font-medium">Estimated Arrival</div>
                      <div className="font-bold text-slate-900 text-lg flex items-center gap-2">
                        <Clock className="w-5 h-5 text-blue-600" /> 
                        5 mins
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Driver Info */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-4 bg-blue-50/50 p-4 rounded-2xl border border-blue-100/50">
                      <div className="w-16 h-16 bg-blue-200 text-blue-700 rounded-full flex items-center justify-center flex-shrink-0">
                        <User className="w-8 h-8" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-slate-900 text-lg">{driver?.fullName || 'Driver'}</h3>
                        <div className="flex items-center gap-1 text-sm font-medium text-slate-500">
                          <Star className="w-4 h-4 text-amber-400 fill-amber-400" /> 4.9 (120 trips)
                        </div>
                      </div>
                      <a href={`tel:${driver?.phoneNumber}`} className="w-12 h-12 bg-white rounded-full shadow-sm border border-slate-100 flex items-center justify-center text-blue-600 hover:bg-blue-50 transition-colors">
                        <Phone className="w-5 h-5" />
                      </a>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-4">
                      <div className="w-16 h-12 bg-slate-200 rounded-lg flex flex-col items-center justify-center border-2 border-slate-300">
                        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{vehicle?.make}</div>
                      </div>
                      <div>
                        <div className="font-bold text-slate-800 text-lg">{vehicle?.color} {vehicle?.make} {vehicle?.model}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="bg-slate-200 px-2 py-0.5 rounded text-sm font-black text-slate-700 tracking-wider">
                            {vehicle?.plateNumber}
                          </span>
                          {vehicle?.isVerified && (
                            <div className="flex items-center text-xs font-bold text-emerald-600 gap-1 bg-emerald-50 px-2 py-0.5 rounded">
                              <ShieldCheck className="w-3 h-3" /> Verified
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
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
