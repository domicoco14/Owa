'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Search, Navigation, Clock, Car, Users, ArrowRight, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../../lib/api';

export default function BookRide() {
  const router = useRouter();
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [selectedRide, setSelectedRide] = useState<'INSTANT' | 'CARPOOL' | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');

  // Auto-detect location on mount
  React.useEffect(() => {
    if (typeof window !== 'undefined' && navigator.geolocation) {
      setIsDetecting(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
            const data = await res.json();
            
            const address = data.address;
            const locationName = address.road 
              ? `${address.road}, ${address.city || address.town || address.state}` 
              : data.display_name.split(',').slice(0, 2).join(', ');
            
            setPickup(locationName);
          } catch (err) {
            console.error('Failed to reverse geocode', err);
            setPickup('Current Location');
          } finally {
            setIsDetecting(false);
          }
        },
        (err) => {
          console.warn('Geolocation denied or failed', err);
          setIsDetecting(false);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  }, []);

  // Call the backend to create the ride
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
          rideType: selectedRide
        })
      });
      // Redirect to active rides
      router.push('/dashboard/rides');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to book ride');
      setIsSearching(false);
    }
  };

  // Trigger options when both fields have some text
  const handleDropoffChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDropoff(e.target.value);
    if (e.target.value.length > 2 && pickup.length > 2) {
      setShowOptions(true);
    }
  };

  return (
    <div className="relative h-[calc(100vh-6rem)] -m-6 md:-m-10 overflow-hidden bg-[#e5e9f0]">
      
      {/* 1. MOCK MAP BACKGROUND */}
      {/* This structure makes it incredibly easy to swap out with a <GoogleMap> or <MapboxMap> component later */}
      <div className="absolute inset-0 z-0 flex items-center justify-center">
        {/* Decorative Grid to simulate map tiles */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10" />
        
        {/* Animated Radar / Ping to make it feel alive */}
        <div className="relative flex items-center justify-center">
          <motion.div 
            animate={{ scale: [1, 2.5, 4], opacity: [0.5, 0.2, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeOut" }}
            className="absolute w-32 h-32 bg-blue-500 rounded-full"
          />
          <motion.div 
            animate={{ scale: [1, 2, 3], opacity: [0.6, 0.3, 0] }}
            transition={{ duration: 3, delay: 1, repeat: Infinity, ease: "easeOut" }}
            className="absolute w-24 h-24 bg-blue-500 rounded-full"
          />
          <div className="w-6 h-6 bg-blue-600 rounded-full border-4 border-white shadow-xl z-10" />
          
          {/* Mock Cars nearby */}
          <motion.div 
            animate={{ x: [0, 20, 40, 20, 0], y: [0, -10, -20, -10, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            className="absolute -top-32 -left-48 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center text-blue-600 border border-slate-100"
          >
            <Car className="w-4 h-4" />
          </motion.div>
          
          <motion.div 
            animate={{ x: [0, -30, -60, -30, 0], y: [0, 40, 20, 40, 0] }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear", delay: 2 }}
            className="absolute top-48 right-32 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center text-blue-600 border border-slate-100"
          >
            <Car className="w-4 h-4" />
          </motion.div>
        </div>
      </div>

      {/* 2. FOREGROUND FLOATING UI */}
      <div className="relative z-10 h-full w-full max-w-md mx-auto md:ml-10 flex flex-col justify-end md:justify-center p-4 pb-8 md:p-0">
        
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className="bg-white/90 backdrop-blur-3xl shadow-[0_20px_60px_rgba(0,0,0,0.1)] rounded-[2rem] border border-white p-6"
        >
          <h2 className="text-2xl font-black text-slate-800 mb-6">Where to?</h2>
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
                type="text" 
                placeholder={isDetecting ? 'Detecting your location...' : 'Current Location'}
                value={pickup}
                onChange={(e) => setPickup(e.target.value)}
                className="w-full bg-transparent border-none focus:ring-0 text-slate-800 font-bold placeholder:font-medium placeholder:text-slate-400 py-2 pr-4 outline-none"
                disabled={isDetecting}
              />
            </div>

            {/* Dropoff */}
            <div className="relative flex items-center bg-slate-100/80 rounded-2xl p-2 border border-slate-200/50 focus-within:border-indigo-400 focus-within:bg-white transition-all shadow-inner">
              <div className="w-10 h-10 flex items-center justify-center z-10">
                <MapPin className="w-4 h-4 text-indigo-600" />
              </div>
              <input 
                type="text" 
                placeholder="Search destination"
                value={dropoff}
                onChange={handleDropoffChange}
                className="w-full bg-transparent border-none focus:ring-0 text-slate-800 font-bold placeholder:font-medium placeholder:text-slate-400 py-2 pr-4 outline-none"
              />
            </div>
          </div>

          {/* Ride Options (Animated to reveal when typing dropoff) */}
          <AnimatePresence>
            {showOptions && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="pt-6 pb-2 space-y-3">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">Suggested Rides</h3>
                  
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
                        <div className="font-black text-slate-800">Shride Instant</div>
                        <div className="text-xs font-medium text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" /> 2 mins away
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-slate-800 text-lg">₦4,500</div>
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
                        <div className="font-black text-slate-800">Shride Pool</div>
                        <div className="text-xs font-medium text-slate-500 flex items-center gap-1">
                          <Navigation className="w-3 h-3" /> Shares route
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-black text-slate-800 text-lg">₦1,200</div>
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
