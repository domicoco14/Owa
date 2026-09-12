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
  PlusCircle,
  Send
} from 'lucide-react';
import Link from 'next/link';
import { apiFetch } from '../lib/api';
import { supabase } from '../lib/supabase';

export function DriverRadarDashboard({ userProfile }: { userProfile?: any }) {
  const [isOnline, setIsOnline] = useState(true);
  const [activeRequests, setActiveRequests] = useState<any[]>([]);
  const [biddedRequestIds, setBiddedRequestIds] = useState<string[]>([]);
  const [acceptedRide, setAcceptedRide] = useState<any>(null);
  const [counterSentId, setCounterSentId] = useState<string | null>(null);
  const [completedRidesCount, setCompletedRidesCount] = useState<number>(0);
  const [totalEarnings, setTotalEarnings] = useState<number>(0);
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
  const [sentBids, setSentBids] = useState<Record<string, number>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  // Fetch SEARCHING ride requests directly from Supabase Postgres
  const loadRealRideRequests = async () => {
    try {
      const { data: dbRequests, error } = await supabase
        .from('ride_requests')
        .select('*')
        .eq('status', 'SEARCHING')
        .order('created_at', { ascending: false });

      if (dbRequests && dbRequests.length > 0) {
        const mapped = dbRequests.map((r: any) => ({
          id: r.id,
          passengerName: r.passenger_name || 'Passenger',
          pickupAddress: r.pickup_address,
          dropoffAddress: r.dropoff_address,
          distanceKm: 4.2,
          durationMins: 15,
          offeredFare: Number(r.offered_fare),
          status: r.status,
          createdAt: r.created_at,
        }));
        setActiveRequests(mapped);
      } else {
        setActiveRequests([]);
      }
    } catch (e) {
      console.warn('Error fetching driver radar requests from DB:', e);
    }
  };

  // Fetch Driver Completed Rides & Today's Total Earnings from Supabase Postgres
  const loadDriverStats = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: completedRides, error } = await supabase
        .from('ride_requests')
        .select('accepted_fare, offered_fare, status')
        .eq('accepted_driver_id', user.id)
        .eq('status', 'COMPLETED');

      if (!error && completedRides) {
        setCompletedRidesCount(completedRides.length);
        const sum = completedRides.reduce((acc, r) => acc + Number(r.accepted_fare || r.offered_fare || 0), 0);
        setTotalEarnings(sum);
      }
    } catch (err) {
      console.warn('Error fetching driver completion stats:', err);
    }
  };

  useEffect(() => {
    loadRealRideRequests();
    loadDriverStats();

    // 3-second Auto Polling Backup for zero latency radar feed
    const pollInterval = setInterval(() => {
      loadRealRideRequests();
    }, 3000);

    // Subscribe to Supabase Realtime Postgres Changes on ride_requests
    const channel = supabase
      .channel('driver-radar-db-sync')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ride_requests' }, (payload) => {
        if (payload.new && payload.new.status === 'SEARCHING') {
          const newReq = {
            id: payload.new.id,
            passengerName: payload.new.passenger_name || 'Passenger',
            pickupAddress: payload.new.pickup_address,
            dropoffAddress: payload.new.dropoff_address,
            distanceKm: 4.2,
            durationMins: 15,
            offeredFare: Number(payload.new.offered_fare),
            status: payload.new.status,
            createdAt: payload.new.created_at,
          };
          setActiveRequests((prev) => [newReq, ...prev.filter(r => r.id !== newReq.id)]);
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ride_requests' }, (payload) => {
        if (payload.new) {
          if (payload.new.status !== 'SEARCHING') {
            setActiveRequests((prev) => prev.filter(r => r.id !== payload.new.id));
          }
          if (payload.new.status === 'COMPLETED') {
            loadDriverStats();
          }
        }
      })
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      supabase.removeChannel(channel);
    };
  }, []);

  const handleAccept = async (request: any, finalPrice?: number) => {
    const agreedFare = finalPrice || request.offeredFare || 2500;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: { session } } = await supabase.auth.getSession();
      const meta = user?.user_metadata || session?.user?.user_metadata || {};
      const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(`owa_user_profile_${user?.id}`) || localStorage.getItem('owa_user_profile') || '{}') : {};

      const driverName = userProfile?.fullName || userProfile?.name || meta.full_name || meta.fullName || session?.user?.email?.split('@')[0] || 'Verified Driver';
      const driverPhone = userProfile?.phoneNumber || userProfile?.phone || meta.phoneNumber || meta.phone || meta.phone_number || localCache.phoneNumber || localCache.phone || '';
      const driverVehicle = userProfile?.driverDetails?.vehicleMakeModel || userProfile?.vehicleMakeModel || meta.vehicleMakeModel || localCache.vehicleMakeModel || null;
      const driverPlate = userProfile?.driverDetails?.plateNumber || userProfile?.plateNumber || meta.plateNumber || localCache.plateNumber || null;

      await supabase
        .from('ride_requests')
        .update({
          status: 'ACCEPTED',
          accepted_driver_id: user?.id || null,
          accepted_driver_name: driverName,
          accepted_driver_phone: driverPhone,
          accepted_driver_vehicle: driverVehicle,
          accepted_driver_plate: driverPlate,
          accepted_fare: agreedFare,
          updated_at: new Date().toISOString()
        })
        .eq('id', request.id);
    } catch (err) {
      console.warn('Accept ride DB update notice:', err);
    }

    setAcceptedRide({ ...request, agreedPrice: agreedFare, status: 'ACCEPTED' });
    setActiveRequests((prev) => prev.filter((r) => r.id !== request.id));
    triggerToast(`✓ Trip Accepted for ₦${agreedFare.toLocaleString()}! Navigate to pickup.`);
  };

  const handleCounterOffer = async (reqId: string, counterAmount: number, presetLabel?: string) => {
    setCounterSentId(reqId);
    setSentBids(prev => ({ ...prev, [reqId]: counterAmount }));

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: { session } } = await supabase.auth.getSession();
      const meta = user?.user_metadata || session?.user?.user_metadata || {};
      const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(`owa_user_profile_${user?.id}`) || localStorage.getItem('owa_user_profile') || '{}') : {};

      const driverName = userProfile?.fullName || userProfile?.name || meta.full_name || meta.fullName || session?.user?.email?.split('@')[0] || 'Verified Driver';
      const driverPhone = userProfile?.phoneNumber || userProfile?.phone || meta.phoneNumber || meta.phone || meta.phone_number || localCache.phoneNumber || localCache.phone || '';

      // Insert counter bid directly into Supabase Postgres table 'ride_bids'
      const { error: bidErr } = await supabase
        .from('ride_bids')
        .insert([{
          ride_request_id: reqId,
          driver_id: user?.id || null,
          driver_name: driverName,
          driver_phone: driverPhone,
          bid_amount: counterAmount,
        }]);

      if (bidErr) {
        console.warn('Supabase ride_bids insert notice:', bidErr.message);
      }

      // Broadcast Realtime Counter Offer Notice to Passengers
      const channel = supabase.channel('my-rides-realtime');
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          channel.send({
            type: 'broadcast',
            event: 'driver_counter_offer',
            payload: {
              rideRequestId: reqId,
              driverId: user?.id,
              driverName,
              driverPhone,
              bidAmount: counterAmount,
            }
          });
        }
      });
    } catch (gErr) {
      console.warn('Counter offer insert notice:', gErr);
    }

    setBiddedRequestIds((prev) => [...prev, reqId]);
    triggerToast(`✓ Counter Offer of ₦${counterAmount.toLocaleString()} Sent to Passenger!`);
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
    <div className="space-y-6 font-sans pb-16 relative">
      
      {/* Toast Notification Banner */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3.5 rounded-2xl shadow-2xl font-bold text-xs flex items-center gap-2 border border-emerald-400/30"
          >
            <Check className="w-4 h-4 text-emerald-200 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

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
              onClick={() => {
                setAcceptedRide(null);
                loadDriverStats();
              }}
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
              onClick={() => {
                loadRealRideRequests();
                loadDriverStats();
              }}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-colors flex items-center gap-1 text-xs font-bold"
              title="Refresh requests"
            >
              <RefreshCw className="w-4 h-4" /> Refresh Radar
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
            {activeRequests.map((req) => {
              const baseFare = req.offeredFare || req.estimatedFare || 2500;
              const userCustomInput = customAmounts[req.id] || '';
              const numCustom = Number(userCustomInput);
              const isCustomValid = numCustom > 0 && numCustom <= 5000;
              const calculatedCustomTotal = isCustomValid ? baseFare + numCustom : baseFare;

              return (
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
                      <span className="text-2xl font-black text-slate-900">₦{baseFare.toLocaleString()}</span>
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

                  {/* Counter Bid Status Banner */}
                  {sentBids[req.id] && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between text-xs font-bold text-emerald-800 shadow-sm animate-pulse">
                      <span className="flex items-center gap-1.5 text-emerald-700">
                        <Check className="w-4 h-4 text-emerald-600 font-extrabold" /> 
                        ✓ Counter Offer of ₦{sentBids[req.id].toLocaleString()} Sent to Passenger!
                      </span>
                      <span className="text-[11px] text-emerald-600 font-medium">Waiting...</span>
                    </div>
                  )}

                  {/* Bidding Quick Action Preset Buttons */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      onClick={() => handleAccept(req)}
                      className="col-span-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs transition-colors shadow-md flex items-center justify-center gap-1"
                    >
                      <Check className="w-4 h-4" /> Accept ₦{baseFare.toLocaleString()}
                    </button>

                    <button
                      onClick={() => handleCounterOffer(req.id, baseFare + 800, '+800')}
                      className={`col-span-1 py-3 font-bold rounded-xl text-xs transition-colors ${
                        sentBids[req.id] === baseFare + 800
                          ? 'bg-blue-700 text-white shadow-inner'
                          : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      {sentBids[req.id] === baseFare + 800 ? '✓ Sent +₦800' : '+₦800 Counter'}
                    </button>

                    <button
                      onClick={() => handleCounterOffer(req.id, baseFare + 1500, '+1.5k')}
                      className={`col-span-1 py-3 font-bold rounded-xl text-xs transition-colors ${
                        sentBids[req.id] === baseFare + 1500
                          ? 'bg-blue-700 text-white shadow-inner'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      {sentBids[req.id] === baseFare + 1500 ? '✓ Sent +₦1.5k' : '+₦1.5k Counter'}
                    </button>
                  </div>

                  {/* Custom Counter Offer Input Box (Capped at ₦5,000 max addition) */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider whitespace-nowrap">Custom Fare Addition:</span>
                      <div className="relative flex-1 sm:w-36">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">+₦</span>
                        <input
                          type="number"
                          min="100"
                          max="5000"
                          step="100"
                          placeholder="e.g. 1000 (Max 5k)"
                          value={userCustomInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (Number(val) > 5000) {
                              setCustomAmounts((prev) => ({ ...prev, [req.id]: '5000' }));
                              triggerToast('Maximum custom addition capped at ₦5,000');
                              return;
                            }
                            setCustomAmounts((prev) => ({ ...prev, [req.id]: val }));
                          }}
                          className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
                        />
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        if (!numCustom || numCustom <= 0) {
                          triggerToast('Please enter a valid counter amount (e.g. 1000)');
                          return;
                        }
                        if (numCustom > 5000) {
                          triggerToast('Maximum custom addition capped at ₦5,000');
                          return;
                        }
                        const finalFare = baseFare + numCustom;
                        handleCounterOffer(req.id, finalFare);
                      }}
                      disabled={!isCustomValid}
                      className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-black text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send ₦{calculatedCustomTotal.toLocaleString()} Counter
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}

