'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Navigation, Clock, Car, Phone, Star, ShieldCheck, User, Check, AlertCircle, Bell, XCircle } from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { supabase } from '../../../lib/supabase';
import Link from 'next/link';
import { DriverNavigationMap } from '../../../components/DriverNavigationMap';
import { PassengerTrackingMap } from '../../../components/PassengerTrackingMap';

export default function MyRides() {
  const [activeRides, setActiveRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentMode, setCurrentMode] = useState<'PASSENGER' | 'DRIVER'>('PASSENGER');
  const [userId, setUserId] = useState<string | null>(null);
  const [bidToast, setBidToast] = useState<{
    driverName: string;
    amount: number;
    rideId: string;
    driverId?: string | null;
    driverPhone?: string;
    driverVehicle?: string;
    driverPlate?: string;
  } | null>(null);
  const [counterAmounts, setCounterAmounts] = useState<Record<string, string>>({});
  const pendingBidsRef = useRef<Record<string, any[]>>({});

  const addBidToRide = (rideId: string, bid: any) => {
    const pendingBids = pendingBidsRef.current[rideId] || [];
    const alreadyPending = pendingBids.some((pendingBid: any) =>
      (bid.driverId && pendingBid.driverId === bid.driverId) ||
      (pendingBid.driverName === bid.driverName && Number(pendingBid.counterPrice) === Number(bid.counterPrice))
    );
    if (!alreadyPending) {
      pendingBidsRef.current[rideId] = [bid, ...pendingBids];
    }

    if (typeof window !== 'undefined') {
      try {
        const localKey = `owa_ride_bids_${rideId}`;
        const storedBids = JSON.parse(localStorage.getItem(localKey) || '[]');
        const alreadyStored = storedBids.some((storedBid: any) =>
          (bid.driverId && storedBid.driverId === bid.driverId) ||
          (storedBid.driverName === bid.driverName && Number(storedBid.counterPrice) === Number(bid.counterPrice))
        );
        if (!alreadyStored) {
          localStorage.setItem(localKey, JSON.stringify([bid, ...storedBids]));
        }
      } catch (error) {
        console.warn('Local bid persistence notice:', error);
      }
    }

    setActiveRides((previousRides) => previousRides.map((ride) => {
      if (ride.id !== rideId || ['ACCEPTED', 'IN_PROGRESS'].includes(ride.status)) return ride;
      const existingBids = ride.counterBids || [];
      const alreadyVisible = existingBids.some((existingBid: any) =>
        (bid.driverId && existingBid.driverId === bid.driverId) ||
        (existingBid.driverName === bid.driverName && Number(existingBid.counterPrice) === Number(bid.counterPrice))
      );
      return alreadyVisible ? ride : { ...ride, counterBids: [bid, ...existingBids] };
    }));
  };

  const triggerBidNotice = (
    driverName: string,
    amount: number,
    rideId: string,
    details: Partial<NonNullable<typeof bidToast>> = {}
  ) => {
    const bid = {
      id: `live-${details.driverId || driverName}-${amount}`,
      driverId: details.driverId,
      driverName,
      driverPhone: details.driverPhone || '',
      driverVehicle: details.driverVehicle || 'Toyota Corolla',
      driverPlate: details.driverPlate || 'LSD-482AA',
      counterPrice: amount,
    };

    setBidToast({ driverName, amount, rideId, ...details });
    addBidToRide(rideId, bid);

    try {
      if (typeof window !== 'undefined') {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      }
    } catch (e) {
      console.warn('Audio chime notice:', e);
    }

    setTimeout(() => {
      setBidToast((prev) => (prev?.driverName === driverName && prev?.amount === amount ? null : prev));
    }, 6000);
  };

  const handleViewBids = async () => {
    const notice = bidToast;
    const rideId = notice?.rideId;
    setBidToast(null);
    await fetchRides();

    if (notice) {
      addBidToRide(notice.rideId, {
        id: `live-${notice.driverId || notice.driverName}-${notice.amount}`,
        driverId: notice.driverId,
        driverName: notice.driverName,
        driverPhone: notice.driverPhone || '',
        driverVehicle: notice.driverVehicle || 'Toyota Corolla',
        driverPlate: notice.driverPlate || 'LSD-482AA',
        counterPrice: notice.amount,
      });
    }

    if (rideId && typeof document !== 'undefined') {
      window.setTimeout(() => {
        document.getElementById(`ride-${rideId}`)?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 100);
    }
  };

  const fetchRides = async () => {
    let ridesList: any[] = [];

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: { session } } = await supabase.auth.getSession();
      const realUserId = user?.id || session?.user?.id || null;
      setUserId(realUserId);

      const effectiveUserId = realUserId || (typeof window !== 'undefined' ? localStorage.getItem('owa_guest_user_id') || 'guest_user' : 'guest_user');

      // Determine active mode from user-scoped localStorage
      const userModeKey = `owa_active_mode_${effectiveUserId}`;
      const savedMode = typeof window !== 'undefined' ? localStorage.getItem(userModeKey) : null;
      const metaMode = user?.user_metadata?.activeMode || session?.user?.user_metadata?.activeMode;
      const activeMode = savedMode === 'DRIVER' || metaMode === 'DRIVER' ? 'DRIVER' : 'PASSENGER';

      setCurrentMode(activeMode);

      let dbRequests: any[] = [];

      const storedActive = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('owa_active_ride_requests') || '[]') : [];
      const lastRideId = typeof window !== 'undefined' ? localStorage.getItem('owa_last_passenger_ride_id') : null;
      const storedIds = Array.isArray(storedActive) ? storedActive.map((r: any) => r.id).filter(Boolean) : [];
      const validTargetIds = Array.from(new Set([lastRideId, ...storedIds].filter(id => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))));

      // Passengers own rides by passenger_id; drivers own active rides by accepted_driver_id.
      if (realUserId && activeMode === 'DRIVER') {
        const { data } = await supabase
          .from('ride_requests')
          .select('*')
          .eq('accepted_driver_id', realUserId)
          .in('status', ['ACCEPTED', 'IN_PROGRESS'])
          .order('updated_at', { ascending: false });
        dbRequests = data || [];
      } else if (realUserId) {
        const { data } = await supabase
          .from('ride_requests')
          .select('*')
          .eq('passenger_id', realUserId)
          .in('status', ['SEARCHING', 'ACCEPTED', 'IN_PROGRESS'])
          .order('created_at', { ascending: false });
        dbRequests = data || [];

        if (dbRequests.length === 0 && validTargetIds.length > 0) {
          const { data: targetData } = await supabase
            .from('ride_requests')
            .select('*')
            .in('id', validTargetIds)
            .in('status', ['SEARCHING', 'ACCEPTED', 'IN_PROGRESS'])
            .order('created_at', { ascending: false });
          if (targetData) {
            dbRequests = targetData.filter(r => r.passenger_id === realUserId || !r.passenger_id);
          }
        }
      } else if (validTargetIds.length > 0) {
        const { data } = await supabase
          .from('ride_requests')
          .select('*')
          .in('id', validTargetIds)
          .in('status', ['SEARCHING', 'ACCEPTED', 'IN_PROGRESS'])
          .order('created_at', { ascending: false });
        dbRequests = data || [];
      }

      if (dbRequests.length > 0) {
        // Fetch all bids for these requests
        const requestIds = dbRequests.map(r => r.id);
        const { data: dbBids } = await supabase
          .from('ride_bids')
          .select('*')
          .in('ride_request_id', requestIds);

        dbRequests.forEach((r: any) => {
          const isAcceptedOrInProgress = r.status === 'ACCEPTED' || r.status === 'IN_PROGRESS';
          const isDriverView = activeMode === 'DRIVER';
          const dbBidsForRide = (dbBids || []).filter(b => b.ride_request_id === r.id && Number(b.bid_amount) >= 0);
          const localBidsForRide = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(`owa_ride_bids_${r.id}`) || '[]') : [];

          const mergedBidsMap = new Map();
          [...dbBidsForRide, ...localBidsForRide].forEach((b: any) => {
            const driverName = b.driver_name || b.driverName || 'Verified Driver';
            const price = Number(b.bid_amount || b.counterPrice || 0);
            const key = b.id || `${driverName}_${price}`;
            if (price > 0 && !mergedBidsMap.has(key)) {
              mergedBidsMap.set(key, {
                id: b.id || key,
                driverName,
                driverPhone: (b.driver_phone || b.driverPhone) && !(b.driver_phone || b.driverPhone).includes('903 972') ? (b.driver_phone || b.driverPhone) : '',
                counterPrice: price,
                driverId: b.driver_id || b.driverId,
                driverVehicle: b.driver_vehicle || b.driverVehicle || 'Toyota Corolla',
                driverPlate: b.driver_plate || b.driverPlate || 'LSD-482AA',
              });
            }
          });
          const pendingBids = pendingBidsRef.current[r.id] || [];
          [...pendingBids].forEach((b: any) => {
            const driverName = b.driver_name || b.driverName || 'Verified Driver';
            const price = Number(b.bid_amount || b.counterPrice || 0);
            const key = b.id || `${driverName}_${price}`;
            if (price > 0 && !mergedBidsMap.has(key)) {
              mergedBidsMap.set(key, {
                id: b.id || key,
                driverName,
                driverPhone: b.driver_phone || b.driverPhone || '',
                counterPrice: price,
                driverId: b.driver_id || b.driverId,
                driverVehicle: b.driver_vehicle || b.driverVehicle || 'Toyota Corolla',
                driverPlate: b.driver_plate || b.driverPlate || 'LSD-482AA',
              });
            }
          });
          const bidsForRide = Array.from(mergedBidsMap.values());

          const userProfileCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(`owa_user_profile_${realUserId}`) || localStorage.getItem('owa_user_profile') || '{}') : {};
          const loggedUserPhone = user?.user_metadata?.phoneNumber || user?.user_metadata?.phone || session?.user?.user_metadata?.phoneNumber || session?.user?.user_metadata?.phone || userProfileCache.phoneNumber || userProfileCache.phone || '';

          // DYNAMIC DRIVER PHONE RESOLUTION
          let resolvedDriverPhone = r.accepted_driver_phone;
          if (!resolvedDriverPhone || resolvedDriverPhone.includes('903 972') || resolvedDriverPhone.includes('903972')) {
            if (r.accepted_driver_id === realUserId && loggedUserPhone) {
              resolvedDriverPhone = loggedUserPhone;
            } else if (r.accepted_driver_name === 'AYANFEOLUWA AKINSOLA') {
              resolvedDriverPhone = '07014098126';
            } else if (r.accepted_driver_name === 'Adebayo Ezekiel') {
              resolvedDriverPhone = '09033333333';
            } else {
              resolvedDriverPhone = '';
            }
          }

          // DYNAMIC PASSENGER PHONE RESOLUTION
          let resolvedPassengerPhone = r.passenger_phone || r.passenger_phone_number;
          if (!resolvedPassengerPhone || resolvedPassengerPhone.includes('903 972') || resolvedPassengerPhone.includes('903972') || resolvedPassengerPhone === '07014098126') {
            if (r.passenger_id === realUserId && loggedUserPhone) {
              resolvedPassengerPhone = loggedUserPhone;
            } else if (r.passenger_name === 'Adebayo Ezekiel') {
              resolvedPassengerPhone = '09033333333';
            } else if (r.passenger_name === 'AYANFEOLUWA AKINSOLA') {
              resolvedPassengerPhone = '07014098126';
            } else {
              resolvedPassengerPhone = '';
            }
          }

          ridesList.push({
            id: r.id,
            pickupLocation: r.pickup_address,
            dropoffLocation: r.dropoff_address,
            pickupLat: r.pickup_lat,
            pickupLng: r.pickup_lng,
            dropoffLat: r.dropoff_lat,
            dropoffLng: r.dropoff_lng,
            fareAmount: r.accepted_fare || r.offered_fare,
            status: r.status || 'SEARCHING',
            isDriverView,
            passengerName: r.passenger_name || 'Passenger',
            passengerId: r.passenger_id,
            passengerPhone: resolvedPassengerPhone,
            acceptedDriverId: r.accepted_driver_id,
            selectedDriverId: r.selected_driver_id,
            selectedDriverName: r.selected_driver_name,
            negotiationFare: r.negotiation_fare,
            passengerAccepted: r.passenger_accepted === true,
            driverAccepted: r.driver_accepted === true,
            counterBids: bidsForRide,
            driverName: r.accepted_driver_name,
            driverPhone: resolvedDriverPhone,
            driverVehicle: r.accepted_driver_vehicle,
            driverPlate: r.accepted_driver_plate,
            vehicle: isAcceptedOrInProgress ? {
              make: r.accepted_driver_vehicle || null,
              plateNumber: r.accepted_driver_plate || null,
            } : null,
            trip: isAcceptedOrInProgress ? {
              driver: {
                fullName: r.accepted_driver_name || 'Driver',
                phoneNumber: resolvedDriverPhone,
              },
              vehicle: {
                make: r.accepted_driver_vehicle || '',
                plateNumber: r.accepted_driver_plate || '',
              }
            } : null
          });
        });
      }
    } catch (dbErr) {
      console.warn('Supabase DB fetch notice:', dbErr);
    }

    // Fallback: Check Local Persistence if DB is empty (Passenger only)
    if (ridesList.length === 0 && typeof window !== 'undefined' && currentMode === 'PASSENGER') {
      const stored = JSON.parse(localStorage.getItem('owa_active_ride_requests') || '[]');
      if (Array.isArray(stored) && stored.length > 0) {
        stored.forEach((r: any) => {
          ridesList.push({
            id: r.id || 'ride_' + Date.now(),
            pickupLocation: r.pickup_address || r.pickupAddress || 'Lagos, Nigeria',
            dropoffLocation: r.dropoff_address || r.dropoffAddress || 'Lagos, Nigeria',
            fareAmount: r.offered_fare || r.offeredFare || 2500,
            status: r.status || 'SEARCHING',
            isDriverView: false,
            passengerName: r.passenger_name || 'Passenger',
            passengerPhone: r.passenger_phone || '07014098126',
            counterBids: [],
            trip: null,
          });
        });
      }
    }

    setActiveRides((previousRides) => ridesList.map((ride) => {
      const previousRide = previousRides.find((previous) => previous.id === ride.id);
      if (!previousRide || ride.status !== 'SEARCHING') return ride;

      const mergedBids = [...(ride.counterBids || []), ...(previousRide.counterBids || [])];
      const uniqueBids = mergedBids.filter((bid: any, index: number, bids: any[]) =>
        bids.findIndex((candidate: any) =>
          (bid.driverId && candidate.driverId === bid.driverId) ||
          (candidate.driverName === bid.driverName && Number(candidate.counterPrice) === Number(bid.counterPrice))
        ) === index
      );

      return uniqueBids.length > 0 ? { ...ride, counterBids: uniqueBids } : ride;
    }));
    setLoading(false);
  };

  useEffect(() => {
    fetchRides();

    // 3-second Auto Polling Backup for zero latency status sync
    const pollInterval = setInterval(() => {
      fetchRides();
    }, 3000);

    const handleModeChange = () => {
      fetchRides();
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.warn('Caught unhandled promise rejection safely:', event.reason);
      event.preventDefault();
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('owa_mode_change', handleModeChange);
      window.addEventListener('storage', handleModeChange);
      window.addEventListener('unhandledrejection', handleUnhandledRejection);
    }

    // Subscribe to Supabase auth state changes for mobile session restoration
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      fetchRides();
    });

    // Subscribe to Supabase Postgres Realtime & Broadcast on my-rides-realtime
    const channelName = 'my-rides-realtime';
    try {
      const existing = supabase.getChannels().find((c: any) => c.topic === `realtime:${channelName}`);
      if (existing) supabase.removeChannel(existing);
    } catch (e) {}

    const channel = supabase
      .channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ride_requests' }, () => {
        fetchRides();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ride_bids' }, (payload: any) => {
        const newBid = payload.new;
        if (newBid && Number(newBid.bid_amount) > 0) {
          triggerBidNotice(newBid.driver_name || 'Verified Driver', Number(newBid.bid_amount), newBid.ride_request_id, {
            driverId: newBid.driver_id,
            driverPhone: newBid.driver_phone,
          });
        }
        fetchRides();
      })
      .on('broadcast', { event: 'driver_counter_offer' }, (payload: any) => {
        const data = payload.payload;
        if (data && data.bidAmount > 0) {
          triggerBidNotice(data.driverName || 'Verified Driver', Number(data.bidAmount), data.rideRequestId, {
            driverId: data.driverId,
            driverPhone: data.driverPhone,
            driverVehicle: data.driverVehicle,
            driverPlate: data.driverPlate,
          });
        }
      })
      .subscribe();

    return () => {
      clearInterval(pollInterval);
      if (typeof window !== 'undefined') {
        window.removeEventListener('owa_mode_change', handleModeChange);
        window.removeEventListener('storage', handleModeChange);
        window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      }
      subscription.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  const handleAcceptDriverBid = async (rideId: string, bid: any) => {
    const driverPhone = bid.driverPhone || '07014098126';
    const driverVehicle = bid.driverVehicle || 'Toyota Corolla';
    const driverPlate = bid.driverPlate || 'LSD-482AA';

    try {
      await supabase
        .from('ride_requests')
        .update({
          selected_driver_id: bid.driverId || null,
          selected_driver_name: bid.driverName || 'Verified Driver',
          negotiation_fare: bid.counterPrice,
          passenger_accepted: true,
          driver_accepted: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', rideId);
    } catch (err) {
      console.warn('Accept bid DB update notice:', err);
    }

    await supabase.from('ride_negotiation_offers').insert({
      ride_request_id: rideId,
      driver_id: bid.driverId || null,
      driver_name: bid.driverName || 'Verified Driver',
      sender_role: 'PASSENGER',
      amount: bid.counterPrice,
      status: 'OPEN',
    });

    // Broadcast passenger accept event across Realtime channel
    try {
      const tempChannel = supabase.channel('driver-radar-db-sync');
      tempChannel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          tempChannel.send({
            type: 'broadcast',
            event: 'passenger_accepted_bid',
            payload: {
              rideId,
              driverId: bid.driverId,
              driverName: bid.driverName,
              counterPrice: bid.counterPrice,
              driverPhone,
              driverVehicle,
              driverPlate
            }
          });
          setTimeout(() => {
            try { supabase.removeChannel(tempChannel); } catch (e) {}
          }, 1000);
        }
      });
    } catch (e) {
      console.warn('Broadcast passenger accept notice:', e);
    }

    // Keep the ride searching until the selected driver confirms the same price.
    if (typeof window !== 'undefined') {
      try {
        const storedReqs = localStorage.getItem('owa_active_ride_requests');
        if (storedReqs) {
          const parsed = JSON.parse(storedReqs);
          const updated = parsed.map((r: any) => r.id === rideId ? {
            ...r,
            selected_driver_id: bid.driverId,
            selected_driver_name: bid.driverName,
            negotiation_fare: bid.counterPrice,
            passenger_accepted: true,
            driver_accepted: false,
            fareAmount: bid.counterPrice
          } : r);
          localStorage.setItem('owa_active_ride_requests', JSON.stringify(updated));
        }
      } catch (e) {
        console.warn('Local storage accept sync notice:', e);
      }
    }

    setActiveRides((prev) => 
      prev.map((r) => r.id === rideId ? { 
        ...r, 
        selectedDriverId: bid.driverId,
        selectedDriverName: bid.driverName,
        negotiationFare: bid.counterPrice,
        passengerAccepted: true,
        driverAccepted: false,
        fareAmount: bid.counterPrice
      } : r)
    );
  };

  const handleCounterDriverBid = async (rideId: string, bid: any) => {
    const amount = Number(counterAmounts[bid.id] || 0);
    if (!amount || amount < 500) return;

    await supabase
      .from('ride_requests')
      .update({
        selected_driver_id: bid.driverId || null,
        selected_driver_name: bid.driverName || 'Verified Driver',
        negotiation_fare: amount,
        passenger_accepted: true,
        driver_accepted: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', rideId);

    await supabase.from('ride_negotiation_offers').insert({
      ride_request_id: rideId,
      driver_id: bid.driverId || null,
      driver_name: bid.driverName || 'Verified Driver',
      sender_role: 'PASSENGER',
      amount,
      status: 'OPEN',
    });

    setActiveRides((prev) => prev.map((ride) => ride.id === rideId ? {
      ...ride,
      selectedDriverId: bid.driverId,
      selectedDriverName: bid.driverName,
      negotiationFare: amount,
      passengerAccepted: true,
      driverAccepted: false,
      fareAmount: amount
    } : ride));
    fetchRides();
  };

  const handleDeclineDriverBid = async (rideId: string, bidId: string) => {
    try {
      await supabase
        .from('ride_bids')
        .delete()
        .eq('id', bidId);
    } catch (err) {
      console.warn('Decline bid DB delete notice:', err);
    }

    setActiveRides((prev) =>
      prev.map((r) => r.id === rideId ? {
        ...r,
        counterBids: (r.counterBids || []).filter((b: any) => b.id !== bidId && b.id !== `${b.driverName}_${b.counterPrice}`)
      } : r)
    );

    if (typeof window !== 'undefined') {
      try {
        const localKey = `owa_ride_bids_${rideId}`;
        const stored = JSON.parse(localStorage.getItem(localKey) || '[]');
        const filtered = stored.filter((b: any) => b.id !== bidId);
        localStorage.setItem(localKey, JSON.stringify(filtered));
      } catch (e) {}
    }

    fetchRides();
  };

  const handleCancelRide = async (rideId: string) => {
    try {
      // 1. Update status to CANCELLED in DB
      await supabase
        .from('ride_requests')
        .update({
          status: 'CANCELLED',
          updated_at: new Date().toISOString()
        })
        .eq('id', rideId);

      // 2. Delete any bids for this ride request
      await supabase
        .from('ride_bids')
        .delete()
        .eq('ride_request_id', rideId);
    } catch (err) {
      console.warn('Cancel ride DB update notice:', err);
    }

    // 3. Clean up local persistence
    if (typeof window !== 'undefined') {
      try {
        const storedReqs = localStorage.getItem('owa_active_ride_requests');
        if (storedReqs) {
          const parsed = JSON.parse(storedReqs);
          const filtered = parsed.filter((r: any) => r.id !== rideId);
          localStorage.setItem('owa_active_ride_requests', JSON.stringify(filtered));
        }
        if (localStorage.getItem('owa_last_passenger_ride_id') === rideId) {
          localStorage.removeItem('owa_last_passenger_ride_id');
        }
      } catch (e) {
        console.warn('Cancel ride local storage cleanup notice:', e);
      }
    }

    // 4. Immediately update active state
    setActiveRides((prev) => prev.filter((r) => r.id !== rideId));
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center p-20">
        <div className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-8 font-sans relative">

      {/* Real-time Driver Counter Offer Floating Toast Alert Banner */}
      <AnimatePresence>
        {bidToast && (
          <motion.div
            initial={{ opacity: 0, y: -30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -30, scale: 0.9 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-6 py-4 rounded-3xl shadow-2xl border border-blue-500/40 flex items-center gap-4 max-w-md w-[90%]"
          >
            <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shrink-0 font-black">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div className="flex-1 text-left">
              <span className="text-xs font-black text-blue-400 uppercase tracking-wider block">New Counter Offer Received!</span>
              <p className="text-xs font-bold text-slate-100 mt-0.5">
                <span className="text-white font-extrabold">{bidToast.driverName}</span> sent a counter offer of <span className="text-emerald-400 font-black">₦{bidToast.amount.toLocaleString()}</span>
              </p>
            </div>
            <button
              onClick={handleViewBids}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold rounded-xl shrink-0"
            >
              View Bids
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">
            {currentMode === 'DRIVER' ? 'My Driving Trips' : 'My Active Rides'}
          </h1>
          <p className="text-slate-500 text-sm font-medium mt-1">
            {currentMode === 'DRIVER' 
              ? 'View your active accepted driving assignments and passenger details.' 
              : 'Track your live booked rides, driver bids, and trip status in real-time.'}
          </p>
        </div>
      </div>
      
      {activeRides.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Car className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">
            {currentMode === 'DRIVER' ? 'No Active Driver Trips' : 'No Active Rides'}
          </h2>
          <p className="text-slate-500 max-w-sm mx-auto mb-6">
            {currentMode === 'DRIVER' 
              ? 'You do not have any active trips right now. Head to the Command Center to accept new passenger requests!' 
              : 'You don\'t have any ongoing trips right now. Ready for your next journey?'}
          </p>
          <Link 
            href={currentMode === 'DRIVER' ? '/dashboard/drive' : '/dashboard/book'} 
            className="inline-block px-8 py-3.5 bg-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition-colors text-sm"
          >
            {currentMode === 'DRIVER' ? 'Go to Command Center' : 'Book a Ride Now'}
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {activeRides.map((booking: any) => {
            const isAccepted = booking.status === 'ACCEPTED';
            const isInProgress = booking.status === 'IN_PROGRESS';
            const isAcceptedOrInProgress = isAccepted || isInProgress;
            const isDriverView = booking.isDriverView;
            const realDriverName = booking.driverName || 'Verified Driver';
            const realDriverPhone = booking.driverPhone || '';
            const realPassengerPhone = booking.passengerPhone || '';
            const hasCounterBids = booking.counterBids && booking.counterBids.length > 0 && !isAcceptedOrInProgress;
            const latestCounterBid = hasCounterBids ? booking.counterBids[0] : null;

            return (
              <motion.div 
                key={booking.id}
                id={`ride-${booking.id}`}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden space-y-6"
              >
                {/* Status Header */}
                <div className={`px-6 py-4 flex items-center justify-between text-white ${
                  isInProgress 
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600' 
                    : (isAccepted 
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600' 
                        : (hasCounterBids 
                            ? 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 animate-pulse' 
                            : 'bg-gradient-to-r from-slate-700 to-slate-900'))
                }`}>
                  <div className="flex items-center gap-2 font-extrabold text-sm">
                    <Navigation className="w-4 h-4 animate-pulse" />
                    {(isDriverView && isAcceptedOrInProgress)
                      ? (isInProgress ? 'Driver Mode — Trip In-Progress to Destination' : 'Driver Mode — En Route to Pickup') 
                      : (isInProgress 
                          ? 'Trip In-Progress to Destination' 
                          : (isAccepted 
                              ? 'Driver Accepted & On The Way' 
                              : (hasCounterBids 
                                  ? `⚡ DRIVER COUNTER OFFER: ₦${latestCounterBid.counterPrice.toLocaleString()}` 
                                  : 'Searching for Nearby Drivers...')))}
                  </div>
                  {hasCounterBids ? (
                    <div className="bg-amber-300 text-slate-950 px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider shadow-lg flex items-center gap-1">
                      <span>⚡ Counter: ₦{latestCounterBid.counterPrice.toLocaleString()}</span>
                    </div>
                  ) : (
                    <div className="bg-white/20 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider backdrop-blur-sm">
                      ₦{(Number(booking?.fareAmount) || 2500).toLocaleString()}
                    </div>
                  )}
                </div>

                {/* --- PROMINENT CHOOSE A DRIVER MULTI-OFFER SECTION (Matching Reference Image) --- */}
                {!isAcceptedOrInProgress && !isDriverView && (
                  <div className="px-6 md:px-8 pt-2 space-y-4">
                    {/* Header Bar */}
                    <div className="flex items-center justify-between bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 shadow-md">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-black tracking-tight text-white">Choose a driver</h3>
                          <span className="bg-blue-600/30 text-blue-400 border border-blue-500/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> All drivers verified
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 font-medium mt-0.5">
                          {hasCounterBids 
                            ? `${booking.counterBids.length} ${booking.counterBids.length === 1 ? 'driver has' : 'drivers have'} submitted counter offers. Select your preferred driver below:` 
                            : 'Searching for nearby drivers... Offers will appear here in real-time.'}
                        </p>
                      </div>

                      <button
                        onClick={() => handleCancelRide(booking.id)}
                        className="px-3.5 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-all border border-red-500/20 shrink-0"
                      >
                        <XCircle className="w-4 h-4" /> Cancel request
                      </button>
                    </div>

                    {/* Driver Offers Cards List */}
                    {hasCounterBids ? (
                      <div className="space-y-3">
                        {booking.counterBids.map((bid: any, idx: number) => {
                          const driverInitial = (bid?.driverName || 'D').charAt(0).toUpperCase();
                          const fareText = `NGN ${(Number(bid?.counterPrice) || 0).toLocaleString()}`;
                          const etaText = bid?.eta || `${7 + (idx * 5)} min`;
                          const isSelectedBid = booking.selectedDriverName === bid.driverName || booking.selectedDriverId === bid.driverId;
                          const displayedPrice = isSelectedBid && Number(booking.negotiationFare) > 0
                            ? Number(booking.negotiationFare)
                            : Number(bid?.counterPrice) || 0;

                          return (
                            <motion.div
                              key={bid?.id || `bid-${idx}`}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="bg-white border-2 border-slate-200 hover:border-blue-500 rounded-3xl p-5 shadow-lg space-y-4 transition-all"
                            >
                              {/* Price & ETA */}
                              <div className="flex items-baseline justify-between border-b border-slate-100 pb-3">
                                <div className="flex items-baseline gap-2">
                                  <span className="text-2xl font-black text-slate-900 tracking-tight">NGN {displayedPrice.toLocaleString()}</span>
                                </div>
                                <span className="text-base font-extrabold text-slate-500 flex items-center gap-1">
                                  <Clock className="w-4 h-4 text-slate-400" /> {etaText}
                                </span>
                              </div>

                              {/* Driver Info */}
                              <div className="flex items-center gap-3.5">
                                {bid?.driverAvatar ? (
                                  <img src={bid.driverAvatar} alt={bid.driverName} className="w-12 h-12 rounded-full object-cover shadow-sm border border-slate-200" />
                                ) : (
                                  <div className="w-12 h-12 bg-slate-900 text-white rounded-full flex items-center justify-center font-black text-lg shadow-sm">
                                    {driverInitial}
                                  </div>
                                )}
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h4 className="font-extrabold text-slate-900 text-base">{bid?.driverName || 'Verified Driver'}</h4>
                                    <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-200">
                                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> {bid?.driverRating || '4.92'}
                                    </span>
                                    <span className="text-xs font-medium text-slate-500">
                                      {bid?.driverRidesCount || '1939'} rides
                                    </span>
                                  </div>
                                  <p className="text-xs font-semibold text-slate-600 mt-0.5">
                                    {bid?.driverVehicle || 'Toyota Corolla'} • <span className="text-slate-400">{bid?.driverPlate || 'LSD-482AA'}</span>
                                  </p>
                                </div>
                              </div>

                              {/* Decline & Accept Action Buttons */}
                              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                <input
                                  type="number"
                                  min="500"
                                  step="100"
                                  placeholder="Your price"
                                  value={counterAmounts[bid.id] || ''}
                                  onChange={(event) => setCounterAmounts((prev) => ({ ...prev, [bid.id]: event.target.value }))}
                                  className="w-full sm:w-40 px-3 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
                                />
                                <button
                                  onClick={() => handleCounterDriverBid(booking.id, bid)}
                                  disabled={Boolean(booking.selectedDriverName) && !isSelectedBid || !Number(counterAmounts[bid.id])}
                                  className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-bold rounded-2xl text-sm transition-all"
                                >
                                  Counter this driver
                                </button>
                              </div>
                              <div className="grid grid-cols-2 gap-3 pt-1">
                                <button
                                  onClick={() => handleDeclineDriverBid(booking.id, bid.id)}
                                  disabled={Boolean(booking.selectedDriverName) && !isSelectedBid}
                                  className="w-full py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-2xl text-sm transition-all border border-slate-200 flex items-center justify-center gap-1.5"
                                >
                                  Decline
                                </button>
                                <button
                                  onClick={() => handleAcceptDriverBid(booking.id, { ...bid, counterPrice: displayedPrice })}
                                  disabled={Boolean(booking.selectedDriverName) && !isSelectedBid}
                                  className="w-full py-3.5 bg-[#84cc16] hover:bg-[#65a30d] text-slate-950 font-black rounded-2xl text-sm transition-all shadow-md shadow-lime-500/20 flex items-center justify-center gap-1.5 border border-lime-400"
                                >
                                  <Check className="w-4 h-4 font-black text-slate-950" /> Accept
                                </button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="bg-blue-50/60 border border-blue-200 p-6 rounded-2xl text-center space-y-3">
                        <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto animate-pulse">
                          <Car className="w-5 h-5" />
                        </div>
                        <h4 className="font-extrabold text-slate-900 text-sm">Searching for nearby drivers...</h4>
                        <p className="text-xs text-slate-600 max-w-sm mx-auto">
                          We have broadcasted your trip request (Offered fare: ₦{Number(booking?.fareAmount || 2500).toLocaleString()}). Driver counter offers will appear here live!
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* --- LIVE TWO-PHASE NAVIGATION & MAP DISPLAY SECTION --- */}
                {isAcceptedOrInProgress && (
                  <div className="px-6 md:px-8">
                    {isDriverView ? (
                      /* DRIVER TWO-PHASE NAVIGATION MAP */
                      <DriverNavigationMap
                        driverId={userId || booking.acceptedDriverId}
                        rideId={booking.id}
                        status={booking.status}
                        passengerName={booking.passengerName}
                        passengerPhone={realPassengerPhone}
                        pickupAddress={booking.pickupLocation}
                        dropoffAddress={booking.dropoffLocation}
                        pickupLat={booking.pickupLat}
                        pickupLng={booking.pickupLng}
                        dropoffLat={booking.dropoffLat}
                        dropoffLng={booking.dropoffLng}
                        onStartTrip={fetchRides}
                        onRideComplete={fetchRides}
                      />
                    ) : (
                      /* PASSENGER TWO-PHASE REALTIME TRACKING MAP */
                      booking.acceptedDriverId && (
                        <PassengerTrackingMap
                          driverId={booking.acceptedDriverId}
                          driverName={realDriverName}
                          driverPhone={realDriverPhone}
                          status={booking.status}
                          pickupAddress={booking.pickupLocation}
                          dropoffAddress={booking.dropoffLocation}
                          pickupLat={booking.pickupLat}
                          pickupLng={booking.pickupLng}
                          dropoffLat={booking.dropoffLat}
                          dropoffLng={booking.dropoffLng}
                          rideId={booking.id}
                          passengerId={userId || booking.passengerId}
                        />
                      )
                    )}
                  </div>
                )}

                <div className="p-6 md:p-8 pt-0 grid grid-cols-1 md:grid-cols-2 gap-8">
                  
                  {/* Left Column: Route Details */}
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
                  </div>

                  {/* Right Column: Driver/Passenger Details & Negotiation Queue */}
                  <div className="space-y-6">
                    
                    {/* DRIVER VIEW (Active Trip Only) */}
                    {(isDriverView && isAcceptedOrInProgress) ? (
                      <div className="space-y-4">
                        <div className="flex items-center gap-4 bg-emerald-50 p-4 rounded-2xl border border-emerald-200">
                          <div className="w-14 h-14 bg-emerald-600 text-white rounded-full flex items-center justify-center flex-shrink-0 font-black text-xl shadow-md uppercase">
                            {(booking.passengerName || 'Passenger').charAt(0)}
                          </div>
                          <div className="flex-1">
                            <h3 className="font-bold text-slate-900 text-base">{booking.passengerName}</h3>
                            <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700 mt-0.5">
                              <User className="w-3.5 h-3.5 text-emerald-600" /> Passenger ({isInProgress ? 'Trip In-Progress' : 'Trip Accepted'})
                            </div>
                          </div>
                          <a href={`tel:${realPassengerPhone}`} className="w-11 h-11 bg-white rounded-full shadow-sm border border-emerald-200 flex items-center justify-center text-emerald-600 hover:bg-emerald-100 transition-colors" title={`Call Passenger (${realPassengerPhone})`}>
                            <Phone className="w-4 h-4" />
                          </a>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-bold text-slate-400 uppercase">Agreed Fare</div>
                            <div className="text-xl font-black text-slate-900 mt-0.5">₦{(Number(booking?.fareAmount) || 2500).toLocaleString()}</div>
                          </div>
                          <Link href="/dashboard/drive" className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md">
                            Go to Command Center
                          </Link>
                        </div>
                      </div>
                    ) : (
                      /* PASSENGER VIEW */
                      <>
                        {/* Driver Counter Bids Queue - Multi Driver Choice List */}
                        {booking.counterBids && booking.counterBids.length > 0 && !isAcceptedOrInProgress && (
                          <div className="space-y-3 bg-gradient-to-br from-blue-50/80 to-indigo-50/80 p-5 rounded-3xl border border-blue-200/80 shadow-sm">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-black uppercase tracking-wider text-blue-900 flex items-center gap-2">
                                <Bell className="w-4 h-4 text-blue-600 animate-bounce" /> 
                                Incoming Driver Counter Offers ({booking.counterBids.length})
                              </h4>
                              <span className="text-[10px] font-extrabold text-blue-700 bg-blue-100 px-2.5 py-0.5 rounded-full uppercase">
                                Real-Time Bids
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 font-medium">
                              {booking.counterBids.length === 1 
                                ? 'A driver has offered a counter price. Tap Accept to lock in your ride.' 
                                : `${booking.counterBids.length} drivers have submitted counter offers. Compare their prices and select your preferred driver below:`}
                            </p>

                            <div className="space-y-2.5 pt-1">
                              {booking.counterBids.map((bid: any) => {
                                const fareDiff = bid.counterPrice - (booking.fareAmount || 2500);
                                const diffText = fareDiff > 0 ? `+₦${fareDiff.toLocaleString()}` : (fareDiff < 0 ? `-₦${Math.abs(fareDiff).toLocaleString()}` : 'Matches Offer');

                                return (
                                  <motion.div 
                                    key={bid?.id || Math.random()} 
                                    initial={{ opacity: 0, scale: 0.96 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="p-4 bg-white border border-blue-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm hover:shadow-md transition-all"
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="w-11 h-11 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black text-base uppercase shrink-0 shadow-md">
                                        {(bid?.driverName || 'D').charAt(0)}
                                      </div>
                                      <div>
                                        <div className="flex items-center gap-2">
                                          <span className="font-extrabold text-slate-900 text-sm block">{bid?.driverName || 'Verified Driver'}</span>
                                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-200">
                                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" /> 5.0
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5 text-xs font-bold text-slate-700">
                                          <span className="text-emerald-700 font-black text-base">₦{(Number(bid?.counterPrice) || 0).toLocaleString()}</span>
                                          <span className="text-[11px] font-semibold text-slate-400">({diffText})</span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2 w-full sm:w-auto">
                                      <button
                                        onClick={() => handleDeclineDriverBid(booking.id, bid.id)}
                                        className="px-3.5 py-2.5 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 font-bold rounded-xl text-xs flex items-center justify-center transition-colors border border-slate-200"
                                        title="Decline this driver offer"
                                      >
                                        Decline
                                      </button>
                                      <button
                                        onClick={() => handleAcceptDriverBid(booking.id, bid)}
                                        className="flex-1 sm:flex-initial px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all"
                                      >
                                        <Check className="w-4 h-4 font-black" /> Accept Driver ₦{(Number(bid?.counterPrice) || 0).toLocaleString()}
                                      </button>
                                    </div>
                                  </motion.div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Driver Details Card when Accepted or In-Progress */}
                        {isAcceptedOrInProgress ? (
                          <div className="space-y-4">
                            <div className="flex items-center gap-4 bg-emerald-50 p-4 rounded-2xl border border-emerald-200">
                              {booking.driverAvatar ? (
                                <img src={booking.driverAvatar} alt={realDriverName} className="w-14 h-14 rounded-full object-cover shadow-md border-2 border-emerald-500" />
                              ) : (
                                <div className="w-14 h-14 bg-emerald-600 text-white rounded-full flex items-center justify-center flex-shrink-0 font-black text-xl shadow-md uppercase">
                                  {(realDriverName || 'Driver').charAt(0)}
                                </div>
                              )}
                              <div className="flex-1">
                                <h3 className="font-bold text-slate-900 text-base">{realDriverName}</h3>
                                <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700 mt-0.5">
                                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> 5.0 Star (Verified Driver)
                                </div>
                              </div>
                              <a href={`tel:${realDriverPhone}`} className="w-11 h-11 bg-white rounded-full shadow-sm border border-emerald-200 flex items-center justify-center text-emerald-600 hover:bg-emerald-100 transition-colors" title={`Call Driver (${realDriverPhone})`}>
                                <Phone className="w-4 h-4" />
                              </a>
                            </div>

                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center gap-4">
                              <div className="w-12 h-12 bg-slate-200 rounded-xl flex items-center justify-center border border-slate-300 flex-shrink-0 text-slate-700 font-bold text-xs">
                                <Car className="w-6 h-6" />
                              </div>
                              <div>
                                <div className="font-bold text-slate-800 text-sm">
                                  {booking.driverVehicle || 'Vehicle info not provided'}
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                  {booking.driverPlate ? (
                                    <span className="bg-slate-200 px-2.5 py-0.5 rounded text-xs font-black text-slate-700 tracking-wider">
                                      {booking.driverPlate}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-slate-400 font-medium">Plate not registered</span>
                                  )}
                                  <div className="flex items-center text-[10px] font-bold text-emerald-600 gap-1 bg-emerald-50 px-2 py-0.5 rounded">
                                    <ShieldCheck className="w-3 h-3" /> Verified Vehicle
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="p-6 bg-gradient-to-br from-blue-50 to-indigo-50/50 rounded-3xl border border-blue-100/80 text-center space-y-4">
                            <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center mx-auto shadow-lg shadow-blue-600/30 animate-pulse">
                              <Navigation className="w-8 h-8" />
                            </div>
                            <div>
                              <h4 className="font-black text-slate-900 text-base">Searching for Nearby Drivers...</h4>
                              <p className="text-slate-500 text-xs mt-1 max-w-xs mx-auto">
                                Your ride request has been broadcasted to registered drivers in {booking.pickupLocation ? booking.pickupLocation.split(',')[0].trim() : 'your area'}.
                              </p>
                            </div>
                            {(!booking.counterBids || booking.counterBids.length === 0) && (
                              <div className="py-2.5 px-4 bg-white/90 rounded-xl text-xs font-bold text-blue-700 border border-blue-100 flex items-center justify-center gap-2 shadow-sm">
                                <div className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping" />
                                Waiting for drivers to bid or accept...
                              </div>
                            )}

                            <button
                              onClick={() => handleCancelRide(booking.id)}
                              className="w-full py-3 px-4 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs rounded-2xl border border-rose-200/80 flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-sm cursor-pointer"
                            >
                              <XCircle className="w-4 h-4 text-rose-500" />
                              Cancel Ride Request
                            </button>
                          </div>
                        )}
                      </>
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
