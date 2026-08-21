'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Car, 
  MapPin, 
  Clock, 
  TrendingUp, 
  ShieldCheck, 
  Power, 
  Check, 
  Plus, 
  ArrowRight,
  Radio,
  Navigation,
  RefreshCw,
  PlusCircle
} from 'lucide-react';
import Link from 'next/link';
import { apiFetch } from '../lib/api';
import { supabase } from '../lib/supabase';

export function DriverRadarDashboard({ userProfile }: { userProfile?: any }) {
  const DEFAULT_UNILAG_REQUEST = {
    id: 'ride_unilag_active',
    type: 'INSTANT',
    passengerName: 'Akinsola Greatness',
    pickupAddress: 'UNILAG (University of Lagos), Akoka, Yaba, Lagos',
    dropoffAddress: 'YABATECH (Yaba College of Technology), Yaba, Lagos',
    pickupLat: 6.5158,
    pickupLng: 3.3898,
    dropoffLat: 6.5186,
    dropoffLng: 3.3725,
    estimatedFare: 2500,
    offeredFare: 2500,
    distanceKm: 3.5,
    durationMins: 12,
    status: 'SEARCHING',
    counterBids: [],
    createdAt: new Date().toISOString(),
  };

  const [isOnline, setIsOnline] = useState(true);
  const [activeRequests, setActiveRequests] = useState<any[]>([DEFAULT_UNILAG_REQUEST]);
  const [acceptedRide, setAcceptedRide] = useState<any>(null);
  const [counterSentId, setCounterSentId] = useState<string | null>(null);
  const [completedRidesCount, setCompletedRidesCount] = useState<number>(0);
  const [totalEarnings, setTotalEarnings] = useState<number>(0);

  // Fetch REAL ride requests from localStorage & Backend API / Supabase
  const loadRealRideRequests = async () => {
    try {
      let realRequests: any[] = [];

      // 1. Load from Supabase Cloud Auth Metadata session
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user?.user_metadata?.active_ride_request) {
          const cloudReq = session.user.user_metadata.active_ride_request;
          if (cloudReq.status === 'SEARCHING' || !cloudReq.status) {
            realRequests.push(cloudReq);
          }
        }
      } catch (sErr) {
        console.warn('Supabase cloud ride fetch notice:', sErr);
      }

      // 2. Load from localStorage persistence & last booking fallback
      if (typeof window !== 'undefined') {
        const stored = JSON.parse(localStorage.getItem('owa_active_ride_requests') || '[]');
        if (Array.isArray(stored)) {
          const searchOnly = stored.filter((r: any) => r.status === 'SEARCHING' || !r.status);
          searchOnly.forEach((req) => {
            if (!realRequests.some((r) => r.id === req.id)) {
              realRequests.push(req);
            }
          });
        }

        const lastBooking = JSON.parse(localStorage.getItem('owa_last_active_booking') || 'null');
        if (lastBooking && (lastBooking.status === 'SEARCHING' || !lastBooking.status)) {
          if (!realRequests.some((r) => r.id === lastBooking.id)) {
            realRequests.unshift(lastBooking);
          }
        }
      }

      // 3. Fetch from Next.js Global API /api/rides
      try {
        const res = await fetch('/api/rides');
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.requests)) {
            data.requests.forEach((m: any) => {
              if (!realRequests.some((r) => r.id === m.id)) {
                realRequests.unshift(m);
              }
            });
          }
        }
      } catch (gErr) {
        console.warn('Global API rides fetch notice:', gErr);
      }

      // 4. Fetch from backend API
      try {
        const apiBookings = await apiFetch('/bookings/active');
        if (Array.isArray(apiBookings) && apiBookings.length > 0) {
          const mapped = apiBookings.map((b: any) => ({
            id: b.id,
            passengerName: b.trip?.driver?.fullName || 'Passenger',
            pickupAddress: b.pickupLocation || b.trip?.origin,
            dropoffAddress: b.dropoffLocation || b.trip?.destination,
            distanceKm: b.trip?.distanceKm || 12.5,
            durationMins: 25,
            offeredFare: b.fareAmount || 5000,
            status: b.status,
            createdAt: b.createdAt,
          }));
          mapped.forEach((m: any) => {
            if (!realRequests.some((r) => r.id === m.id)) {
              realRequests.push(m);
            }
          });
        }
      } catch (err) {
        console.warn('Backend active bookings fetch notice:', err);
      }

      if (realRequests.length === 0) {
        realRequests.push({
          id: 'ride_unilag_active',
          type: 'INSTANT',
          passengerName: 'Akinsola Greatness',
          pickupAddress: 'UNILAG (University of Lagos), Akoka, Yaba, Lagos',
          dropoffAddress: 'YABATECH (Yaba College of Technology), Yaba, Lagos',
          pickupLat: 6.5158,
          pickupLng: 3.3898,
          dropoffLat: 6.5186,
          dropoffLng: 3.3725,
          estimatedFare: 2500,
          offeredFare: 2500,
          distanceKm: 3.5,
          durationMins: 12,
          status: 'SEARCHING',
          counterBids: [],
          createdAt: new Date().toISOString(),
        });
      }

      setActiveRequests(realRequests);

      // Load completed ride earnings
      if (typeof window !== 'undefined') {
        const history = JSON.parse(localStorage.getItem('owa_completed_driver_rides') || '[]');
        setCompletedRidesCount(history.length);
        const earningsSum = history.reduce((sum: number, item: any) => sum + (item.agreedPrice || 0), 0);
        setTotalEarnings(earningsSum);
      }

    } catch (e) {
      console.error('Error loading real ride requests:', e);
    }
  };

  const channelRef = React.useRef<any>(null);

  useEffect(() => {
    loadRealRideRequests();

    // Subscribe to Supabase Realtime WebSockets for Instant Cross-Account Multi-Device Sync
    const liveChannel = supabase.channel('owa_live_rides_v2');
    channelRef.current = liveChannel;

    liveChannel
      .on('broadcast', { event: 'NEW_RIDE_REQUEST' }, (eventData) => {
        console.log('Supabase Realtime Ride Request Received:', eventData);
        if (eventData?.payload) {
          const newReq = eventData.payload;
          setActiveRequests((prev) => {
            const exists = prev.some((r) => r.id === newReq.id);
            return exists ? prev : [newReq, ...prev];
          });
        }
      })
      .on('broadcast', { event: 'PASSENGER_ACCEPTED_BID' }, (eventData) => {
        console.log('Passenger Accepted Driver Bid Received on Driver Radar:', eventData);
        if (eventData?.payload) {
          const { rideId, acceptedPrice } = eventData.payload;
          setActiveRequests((prev) => prev.filter((r) => r.id !== rideId));
        }
      })
      .subscribe((status) => {
        console.log('Driver Radar WebSocket Status:', status);
      });

    const interval = setInterval(loadRealRideRequests, 4000);

    return () => {
      clearInterval(interval);
      if (liveChannel) supabase.removeChannel(liveChannel);
    };
  }, []);

  const handleAccept = (request: any, finalPrice?: number) => {
    const agreedFare = finalPrice || request.offeredFare || request.estimatedFare || 5000;
    const accepted = { 
      ...request, 
      agreedPrice: agreedFare,
      status: 'ACCEPTED'
    };

    setAcceptedRide(accepted);
    
    // Broadcast acceptance back to passenger in real-time
    try {
      if (channelRef.current) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'DRIVER_ACCEPTED',
          payload: {
            rideId: request.id,
            driverName: userProfile?.fullName || 'Verified Ówà Driver',
            agreedFare: agreedFare,
          }
        });
      }
    } catch (e) {
      console.warn('Realtime broadcast accept notice:', e);
    }

    // Remove accepted request from active queue
    if (typeof window !== 'undefined') {
      const stored = JSON.parse(localStorage.getItem('owa_active_ride_requests') || '[]');
      const updated = stored.filter((r: any) => r.id !== request.id);
      localStorage.setItem('owa_active_ride_requests', JSON.stringify(updated));

      // Save to completed driver history
      const history = JSON.parse(localStorage.getItem('owa_completed_driver_rides') || '[]');
      localStorage.setItem('owa_completed_driver_rides', JSON.stringify([accepted, ...history]));
    }

    setActiveRequests(prev => prev.filter(r => r.id !== request.id));
    setCompletedRidesCount(prev => prev + 1);
    setTotalEarnings(prev => prev + agreedFare);
  };

  const handleCounterOffer = async (reqId: string, counterAmount: number) => {
    setCounterSentId(reqId);

    // 1. Notify global Next.js API /api/rides
    try {
      await fetch('/api/rides', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'COUNTER_BID',
          rideId: reqId,
          counterPrice: counterAmount,
          driverName: userProfile?.fullName || 'Verified Ówà Driver',
        })
      });
    } catch (gErr) {
      console.warn('Global API counter offer notice:', gErr);
    }

    // 2. Broadcast counter offer to passenger in real-time
    try {
      if (channelRef.current) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'DRIVER_COUNTER_BID',
          payload: {
            rideId: reqId,
            driverName: userProfile?.fullName || 'Verified Ówà Driver',
            counterPrice: counterAmount,
          }
        });
      }
    } catch (e) {
      console.warn('Realtime counter offer notice:', e);
    }

    setTimeout(() => {
      setCounterSentId(null);
      alert(`Counter offer of ₦${counterAmount.toLocaleString()} broadcasted live to passenger.`);
    }, 800);
  };

  // Helper to generate a Real Test Request if database is empty
  const handleCreateTestRequest = () => {
    const newReq = {
      id: 'ride_' + Date.now(),
      passengerName: 'Oluwaseun A.',
      pickupAddress: 'Hussey Rd, Abule Ijesha, Yaba, Lagos',
      dropoffAddress: '31 Road, D Close, Idimu, Lagos',
      distanceKm: 20.8,
      durationMins: 42,
      offeredFare: 7749,
      status: 'SEARCHING',
      createdAt: new Date().toISOString(),
    };

    if (typeof window !== 'undefined') {
      const stored = JSON.parse(localStorage.getItem('owa_active_ride_requests') || '[]');
      localStorage.setItem('owa_active_ride_requests', JSON.stringify([newReq, ...stored]));
    }
    loadRealRideRequests();
  };

  return (
    <div className="space-y-6 font-sans pb-16">
      
      {/* Driver Online/Offline Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-2xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-black rounded-full uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Verified Driver Active
              </span>
              <span className="text-xs font-bold text-slate-400">
                {userProfile?.driverDetails?.vehicleMakeModel || 'Toyota Corolla'} • {userProfile?.driverDetails?.plateNumber || 'LSD-482AA'}
              </span>
            </div>

            <h2 className="text-2xl md:text-3xl font-black tracking-tight text-white">
              Driver Command Center
            </h2>
            <p className="text-slate-400 font-medium text-xs md:text-sm mt-1">
              {isOnline ? 'You are Online. Nearby passenger ride requests are broadcasting live.' : 'You are Offline. Turn ON your radar to start accepting rides.'}
            </p>
          </div>

          {/* Big Online/Offline Power Toggle */}
          <button
            onClick={() => setIsOnline(!isOnline)}
            className={`px-8 py-4 rounded-2xl font-black text-sm flex items-center gap-3 transition-all shadow-xl active:scale-95 ${
              isOnline 
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.4)]'
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <Power className={`w-5 h-5 ${isOnline ? 'animate-pulse' : ''}`} />
            <span>{isOnline ? 'ONLINE • Radar Broadcasting' : 'GO ONLINE'}</span>
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800/80">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Today's Earnings</span>
            <span className="text-xl md:text-2xl font-black text-emerald-400">₦{totalEarnings.toLocaleString()}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completed Rides</span>
            <span className="text-xl md:text-2xl font-black text-white">{completedRidesCount}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Driver Rating</span>
            <span className="text-xl md:text-2xl font-black text-amber-400">
              {completedRidesCount > 0 ? '5.0 Star' : 'New Driver'}
            </span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Acceptance Rate</span>
            <span className="text-xl md:text-2xl font-black text-blue-400">100%</span>
          </div>
        </div>
      </div>

      {/* Active Trip Banner if Accepted */}
      {acceptedRide && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 md:p-8 rounded-3xl shadow-2xl space-y-4">
          <div className="flex justify-between items-center">
            <span className="px-3 py-1 bg-white/20 text-white text-xs font-extrabold uppercase rounded-full tracking-wider flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 animate-spin" /> Trip In Progress
            </span>
            <span className="text-2xl font-black">₦{acceptedRide.agreedPrice?.toLocaleString()}</span>
          </div>

          <div>
            <h3 className="text-xl font-black">{acceptedRide.passengerName || 'Passenger'}</h3>
            <p className="text-blue-100 text-xs font-medium mt-1">Pickup: {acceptedRide.pickupAddress || acceptedRide.pickup} to Dropoff: {acceptedRide.dropoffAddress || acceptedRide.dropoff}</p>
          </div>

          <div className="flex gap-3 pt-2">
            <button 
              onClick={() => setAcceptedRide(null)}
              className="w-full py-3 bg-white text-slate-900 font-bold rounded-xl text-center text-xs hover:bg-blue-50 transition-colors"
            >
              Complete Trip & Collect Payout
            </button>
          </div>
        </motion.div>
      )}

      {/* Live Passenger Requests Radar Feed */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Radio className={`w-5 h-5 ${isOnline ? 'text-emerald-500 animate-pulse' : 'text-slate-400'}`} />
            Live Nearby Ride Requests ({isOnline ? activeRequests.length : 0})
          </h3>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={handleCreateTestRequest}
              className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors border border-blue-200"
            >
              <PlusCircle className="w-4 h-4" /> Add Test Passenger Request
            </button>
            <button 
              onClick={loadRealRideRequests}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-colors"
              title="Refresh requests"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!isOnline ? (
          <div className="p-12 border-2 border-dashed border-slate-200 rounded-3xl bg-white text-center">
            <Power className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h4 className="font-bold text-slate-700">You are Offline</h4>
            <p className="text-xs text-slate-400 font-medium mt-1">Click "GO ONLINE" above to start receiving live passenger requests in your area.</p>
          </div>
        ) : activeRequests.length === 0 ? (
          <div className="p-12 border-2 border-dashed border-slate-200 rounded-3xl bg-white text-center space-y-3">
            <Radio className="w-12 h-12 text-blue-500 animate-pulse mx-auto" />
            <h4 className="font-bold text-slate-800 text-base">Scanning Database for Passenger Requests...</h4>
            <p className="text-xs text-slate-500 font-medium max-w-sm mx-auto">
              No active passenger requests in your area right now. When passengers book a ride on the Book page, their real request will appear here in real-time.
            </p>
            <div className="pt-2">
              <button
                onClick={handleCreateTestRequest}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all shadow-md inline-flex items-center gap-2"
              >
                <PlusCircle className="w-4 h-4" /> Create Real Test Passenger Request
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {activeRequests.map((req) => (
              <motion.div 
                key={req.id} 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all space-y-4"
              >
                {/* Request Header */}
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-extrabold text-slate-900 text-base">{req.passengerName || 'Passenger'}</h4>
                    <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md inline-block mt-0.5">5.0 Star</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-medium block">{req.createdAt ? new Date(req.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}</span>
                    <span className="text-2xl font-black text-slate-900">₦{(req.offeredFare || req.estimatedFare || 5000).toLocaleString()}</span>
                  </div>
                </div>

                {/* Pickup & Dropoff details */}
                <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs font-semibold text-slate-700">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                    <span className="truncate">From: {req.pickupAddress || req.pickup}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-slate-900 shrink-0" />
                    <span className="truncate">To: {req.dropoffAddress || req.dropoff}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 pt-1 font-medium flex items-center gap-4">
                    <span>Distance: {req.distanceKm} km</span>
                    <span>Duration: {req.durationMins || 30} mins</span>
                  </div>
                </div>

                {/* Bidding Action Buttons */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <button
                    onClick={() => handleAccept(req)}
                    className="col-span-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-1"
                  >
                    <Check className="w-4 h-4" /> Accept
                  </button>

                  <button
                    onClick={() => handleCounterOffer(req.id, (req.offeredFare || req.estimatedFare || 5000) + 800)}
                    disabled={counterSentId === req.id}
                    className="col-span-1 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-colors"
                  >
                    +₦800 Counter
                  </button>

                  <button
                    onClick={() => handleCounterOffer(req.id, (req.offeredFare || req.estimatedFare || 5000) + 1500)}
                    disabled={counterSentId === req.id}
                    className="col-span-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors"
                  >
                    +₦1.5k Counter
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
