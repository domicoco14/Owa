'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Navigation, User, X, Check, Activity, Clock } from 'lucide-react';
import Link from 'next/link';

export default function DriveInterface() {
  const [isOnline, setIsOnline] = useState(true);
  const [incomingRequest, setIncomingRequest] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(15);
  const [isAccepted, setIsAccepted] = useState(false);

  // Simulate an incoming ride request after 4 seconds of being online
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (isOnline && !incomingRequest && !isAccepted) {
      timeout = setTimeout(() => {
        setIncomingRequest(true);
      }, 4000);
    }
    return () => clearTimeout(timeout);
  }, [isOnline, incomingRequest, isAccepted]);

  // Countdown timer for the request
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (incomingRequest && timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining((prev) => prev - 1);
      }, 1000);
    } else if (timeRemaining === 0) {
      setIncomingRequest(false); // Request expired
    }
    return () => clearInterval(interval);
  }, [incomingRequest, timeRemaining]);

  const handleAccept = () => {
    setIncomingRequest(false);
    setIsAccepted(true);
  };

  const handleDecline = () => {
    setIncomingRequest(false);
    setTimeRemaining(15); // Reset for the next one
  };

  return (
    <div className="relative h-[calc(100vh-6rem)] -m-6 md:-m-10 overflow-hidden bg-slate-900">
      
      {/* 1. MOCK MAP BACKGROUND (Dark Mode for Drivers) */}
      <div className="absolute inset-0 z-0 flex items-center justify-center">
        {/* Dark Grid to simulate map tiles */}
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.05]" />
        
        <AnimatePresence>
          {isOnline && !isAccepted && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative flex items-center justify-center"
            >
              {/* Radar Pings */}
              <motion.div 
                animate={{ scale: [1, 3, 5], opacity: [0.3, 0.1, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeOut" }}
                className="absolute w-40 h-40 bg-emerald-500 rounded-full"
              />
              <motion.div 
                animate={{ scale: [1, 2.5, 4], opacity: [0.4, 0.2, 0] }}
                transition={{ duration: 3, delay: 1, repeat: Infinity, ease: "easeOut" }}
                className="absolute w-32 h-32 bg-emerald-500 rounded-full"
              />
              <div className="w-8 h-8 bg-emerald-500 rounded-full border-4 border-slate-900 shadow-xl z-10 flex items-center justify-center">
                <Navigation className="w-3 h-3 text-slate-900 fill-slate-900" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Route Map Mock (When accepted) */}
        {isAccepted && (
          <div className="absolute inset-0 flex flex-col items-center justify-center opacity-40">
            <svg className="w-full h-full max-w-2xl" viewBox="0 0 400 400" preserveAspectRatio="none">
              <motion.path 
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 2, ease: "easeInOut" }}
                d="M 50 350 Q 100 200 200 200 T 350 50" 
                fill="none" 
                stroke="#3b82f6" 
                strokeWidth="4" 
                strokeDasharray="8 8" 
              />
            </svg>
          </div>
        )}
      </div>

      {/* 2. TOP STATUS BAR */}
      <div className="absolute top-6 left-0 right-0 z-20 flex justify-center px-4">
        <motion.button 
          onClick={() => setIsOnline(!isOnline)}
          className={`flex items-center gap-3 px-6 py-3 rounded-full font-bold shadow-xl backdrop-blur-xl transition-all ${
            isOnline ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800/80 text-slate-400 border border-slate-700'
          }`}
        >
          <div className="relative">
            <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-slate-500'}`} />
            {isOnline && <div className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-75" />}
          </div>
          {isOnline ? "You're Online - Searching for riders" : "You're Offline"}
        </motion.button>
      </div>

      {/* 3. INCOMING RIDE POPUP */}
      <AnimatePresence>
        {incomingRequest && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm pb-10 px-4 md:items-center"
          >
            <motion.div 
              initial={{ y: 100, scale: 0.9, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 50, scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="w-full max-w-md bg-white rounded-[2rem] overflow-hidden shadow-2xl relative"
            >
              {/* Timeout Progress Bar */}
              <div className="h-2 w-full bg-slate-100">
                <motion.div 
                  initial={{ width: "100%" }}
                  animate={{ width: "0%" }}
                  transition={{ duration: 15, ease: "linear" }}
                  className="h-full bg-red-500"
                />
              </div>

              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-blue-100 rounded-full flex items-center justify-center border-4 border-blue-50">
                      <User className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-800">Sarah J.</h3>
                      <div className="flex items-center gap-1 text-sm font-bold text-amber-500">
                        ★ 4.9 <span className="text-slate-400 font-medium">(120 rides)</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-black text-emerald-600">₦3,200</div>
                    <div className="text-sm font-bold text-slate-400 uppercase tracking-wide">Payout</div>
                  </div>
                </div>

                <div className="space-y-6 mb-10">
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0 mt-1">
                      <Navigation className="w-4 h-4 text-slate-500" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Pickup (2 mins away)</div>
                      <div className="font-bold text-slate-800 text-lg">Yaba College of Technology</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0 mt-1">
                      <MapPin className="w-4 h-4 text-slate-500" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Dropoff (15 mins trip)</div>
                      <div className="font-bold text-slate-800 text-lg">Lekki Phase 1, Admiralty Way</div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button 
                    onClick={handleDecline}
                    className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-red-50 hover:text-red-500 transition-colors shrink-0"
                  >
                    <X className="w-8 h-8" />
                  </button>
                  <button 
                    onClick={handleAccept}
                    className="flex-1 h-20 rounded-full bg-slate-900 text-white font-black text-xl hover:bg-slate-800 transition-colors shadow-lg flex items-center justify-center gap-3 relative overflow-hidden group"
                  >
                    <div className="absolute inset-0 bg-emerald-500 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                    <span className="relative z-10 flex items-center gap-2">Accept Ride <Check className="w-6 h-6" /></span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. ACTIVE ROUTE UI (After accepting) */}
      <AnimatePresence>
        {isAccepted && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="absolute bottom-6 left-4 right-4 md:left-auto md:right-10 md:w-96 bg-white/90 backdrop-blur-3xl p-6 rounded-[2rem] shadow-2xl border border-white"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse" />
                <span className="font-bold text-slate-800">Navigating to pickup</span>
              </div>
              <div className="font-black text-blue-600">2 min</div>
            </div>
            
            <div className="p-4 bg-slate-100 rounded-2xl flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <User className="w-10 h-10 p-2 bg-white rounded-full text-blue-600 shadow-sm" />
                <div>
                  <div className="font-bold text-slate-800">Sarah J.</div>
                  <div className="text-sm font-medium text-slate-500">Wait at Main Gate</div>
                </div>
              </div>
            </div>

            <button 
              onClick={() => { setIsAccepted(false); setIsOnline(true); }}
              className="w-full py-4 bg-emerald-500 text-white font-bold rounded-2xl hover:bg-emerald-600 transition-colors shadow-lg"
            >
              Passenger Picked Up
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
