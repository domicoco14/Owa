'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  ArrowRight, 
  Wallet, 
  MapPin, 
  CarFront, 
  TrendingUp, 
  Clock, 
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import { apiFetch } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { DriverRadarDashboard } from '../../components/DriverRadarDashboard';

export default function DashboardOverview() {
  const [user, setUser] = useState<any>(null);
  const [activeMode, setActiveMode] = useState<'PASSENGER' | 'DRIVER'>('PASSENGER');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await apiFetch('/users/me');
        if (data && (data.fullName || data.email)) {
          setUser(data);
          if (data.activeMode) setActiveMode(data.activeMode);
          return;
        }
      } catch (error) {
        console.warn('Backend loadProfile notice:', error);
      }

      // Fallback to Supabase session metadata
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const meta = session.user.user_metadata || {};
          const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('owa_user_profile') || '{}') : {};
          setUser({
            fullName: meta.full_name || meta.fullName || localCache.fullName || null,
            email: session.user.email,
            driverDetails: meta.driverDetails || localCache.driverDetails,
          });
        }
      } catch (sessionErr) {
        console.error('Session fallback also failed:', sessionErr);
      } finally {
        setIsLoading(false);
      }
    }
    loadProfile();
  }, []);

  if (activeMode === 'DRIVER') {
    return <DriverRadarDashboard userProfile={user} />;
  }


  const recentActivity = [
    { id: 1, type: 'RIDE', from: 'Lekki Phase 1', to: 'Yaba Tech', date: 'Today, 09:42 AM', amount: '-₦4,500', status: 'Completed' },
    { id: 2, type: 'FUND', from: 'Bank Transfer', to: 'Main Wallet', date: 'Yesterday, 14:15 PM', amount: '+₦20,000', status: 'Success' },
    { id: 3, type: 'ESCROW', from: 'Scheduled Ride', to: 'Escrow Wallet', date: '2 days ago', amount: '₦12,500', status: 'Held' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-3 md:space-y-4"
    >
      {/* Header Section */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight mb-0.5 drop-shadow-sm">
            Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">{isLoading ? '...' : (user?.fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'User')}</span>
          </h2>
          <p className="text-slate-500 font-medium text-xs md:text-sm tracking-tight">
            Here's what is happening with your account today.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Link href="/dashboard/wallet" className="px-4 py-2 md:px-5 md:py-2.5 bg-white border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition-colors shadow-sm text-center flex items-center justify-center text-sm">
            Top Up Wallet
          </Link>
          <Link href="/dashboard/book" className="px-4 py-2 md:px-5 md:py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors shadow-sm flex items-center justify-center gap-2 group text-sm">
            Book a Ride
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </motion.div>

      {/* Wallet Cards Section */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        
        {/* Main Wallet Card */}
        <motion.div 
          whileHover={{ scale: 1.01, translateY: -2 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 p-4 md:p-6 shadow-[0_20px_40px_-10px_rgba(37,99,235,0.4)] text-white group cursor-default border border-white/10"
        >
          {/* Animated Noise Texture Overlay */}
          <div className="absolute inset-0 opacity-[0.03] mix-blend-overlay pointer-events-none" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }} />
          
          {/* Dynamic Light Beams */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-[50px] rounded-full -translate-y-1/2 translate-x-1/3 group-hover:bg-white/20 group-hover:scale-150 transition-all duration-700 ease-out" />
          <div className="absolute bottom-0 left-0 w-40 h-40 bg-blue-400/30 blur-[40px] rounded-full translate-y-1/3 -translate-x-1/4" />
          
          {/* Shimmer Effect */}
          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent group-hover:animate-[shimmer_2s_infinite] skew-x-12" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4 md:mb-5">
              <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/20">
                <Wallet className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold text-blue-100 tracking-wide uppercase text-[10px] md:text-xs">Available Balance</span>
            </div>
            
            <div className="mb-1 flex items-baseline">
              <span className="text-lg md:text-xl font-medium text-blue-200 mr-1">₦</span>
              <span className="text-3xl md:text-4xl font-black tracking-tight leading-none">
                {isLoading ? '...' : (user?.wallet?.balance || '0.00')}
              </span>
            </div>
            <p className="text-blue-200 font-medium text-[10px] md:text-xs flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              Ready for your next trip
            </p>
          </div>
        </motion.div>

        {/* Escrow Wallet Card */}
        <motion.div 
          whileHover={{ scale: 1.01, translateY: -2 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="relative overflow-hidden rounded-2xl bg-white/70 backdrop-blur-xl border border-white/60 p-4 md:p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] group hover:shadow-[0_20px_40px_-10px_rgba(0,0,0,0.08)] transition-all duration-300"
        >
          <div className="absolute top-0 right-0 w-48 h-48 bg-slate-100/50 blur-3xl rounded-full -translate-y-1/2 translate-x-1/3 group-hover:bg-blue-50/50 transition-colors duration-500" />
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4 md:mb-5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center border border-slate-200 group-hover:bg-blue-50 group-hover:border-blue-100 group-hover:text-blue-600 transition-colors duration-300">
                  <ShieldCheck className="w-4 h-4 text-slate-500 group-hover:text-blue-600 transition-colors" />
                </div>
                <span className="font-bold text-slate-500 uppercase text-[10px] md:text-xs tracking-wide">Escrow Held</span>
              </div>
              <span className="text-[9px] md:text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">Secure</span>
            </div>
            
            <div className="mb-1 flex items-baseline">
              <span className="text-base md:text-lg font-bold text-slate-400 mr-1">₦</span>
              <span className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-none">
                {isLoading ? '...' : (user?.wallet?.escrowBalance || '0.00')}
              </span>
            </div>
            <p className="text-slate-500 font-medium text-[10px] md:text-xs">
              Funds locked for scheduled rides
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* Grid for Activity and Upsell */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 xl:grid-cols-3 gap-3 md:gap-4">
        
        {/* Recent Activity */}
        <div className="xl:col-span-2 bg-white/60 backdrop-blur-xl border border-white/80 rounded-2xl p-4 md:p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3 md:mb-4">
            <h3 className="text-base md:text-lg font-bold text-slate-800 tracking-tight">Recent Activity</h3>
            <Link href="/dashboard/rides" className="text-blue-600 text-xs md:text-sm font-bold hover:text-blue-700 flex items-center gap-1">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          
          <div className="space-y-2 flex-1 overflow-y-auto">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between p-2 md:p-3 rounded-xl hover:bg-slate-50 transition-colors group">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 md:w-10 md:h-10 flex-shrink-0 rounded-full flex items-center justify-center border ${
                    activity.type === 'RIDE' ? 'bg-indigo-50 border-indigo-100 text-indigo-600' :
                    activity.type === 'FUND' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' :
                    'bg-amber-50 border-amber-100 text-amber-600'
                  }`}>
                    {activity.type === 'RIDE' ? <CarFront className="w-3.5 h-3.5 md:w-4 md:h-4" /> :
                     activity.type === 'FUND' ? <Wallet className="w-3.5 h-3.5 md:w-4 md:h-4" /> :
                     <Clock className="w-3.5 h-3.5 md:w-4 md:h-4" />}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-slate-800 text-xs md:text-sm truncate">{activity.type === 'RIDE' ? 'Ride Payment' : activity.type === 'FUND' ? 'Wallet Top Up' : 'Escrow Hold'}</h4>
                    <p className="text-[10px] md:text-xs font-medium text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-2.5 h-2.5 flex-shrink-0" />
                      <span className="truncate">{activity.type === 'RIDE' ? `${activity.from} to ${activity.to}` : activity.from}</span>
                    </p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 ml-2">
                  <div className={`font-bold text-xs md:text-sm ${
                    activity.amount.startsWith('+') ? 'text-emerald-600' :
                    activity.amount.startsWith('-') ? 'text-slate-800' :
                    'text-amber-600'
                  }`}>
                    {activity.amount}
                  </div>
                  <div className="text-[9px] md:text-[10px] font-medium text-slate-400 mt-0.5">{activity.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upgrade / Upsell Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-slate-900 p-5 md:p-6 text-white flex flex-col justify-between group shadow-sm">
          <div className="absolute top-0 right-0 w-48 h-48 bg-blue-500/20 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2 group-hover:bg-blue-500/30 transition-colors" />
          
          <div className="relative z-10 mb-4 md:mb-6">
            <div className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center mb-3 md:mb-4">
              <CarFront className="w-4 h-4 md:w-5 md:h-5 text-blue-400" />
            </div>
            <h3 className="text-lg md:text-xl font-bold mb-1.5">Turn Empty Seats Into Cash.</h3>
            <p className="text-slate-400 font-medium text-[10px] md:text-xs leading-relaxed">
              Upgrade to a Community or Commercial Driver today and start earning money on your daily commute.
            </p>
          </div>
          
          <Link href="/dashboard/driver-portal" className="relative z-10 w-full py-2.5 md:py-3 bg-white text-slate-900 font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-blue-50 transition-colors shadow-md text-xs md:text-sm">
            Become a Driver
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

      </motion.div>
    </motion.div>
  );
}
