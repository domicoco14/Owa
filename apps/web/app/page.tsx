'use client';

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { Shield, Clock, Wallet, MapPin, ChevronRight, CheckCircle2, UserCheck, CreditCard, ArrowRight, Menu, X, Star, Car, Users, SplitSquareHorizontal, CalendarDays, Briefcase, GraduationCap } from "lucide-react";

// --- Custom Counter Hook for the Wallet ---
const useCounter = (end: number, duration: number = 2) => {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let startTime: number | null = null;
    const animate = (time: number) => {
      if (!startTime) startTime = time;
      const progress = Math.min((time - startTime) / (duration * 1000), 1);
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setCount(Math.floor(ease * end));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [end, duration]);
  return count;
};

const WalletCounter = () => {
  const balance = useCounter(45000, 2.5);
  return (
    <span className="font-mono tabular-nums tracking-tighter">
      ₦{balance.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
    </span>
  );
};

// --- Animations ---
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } }
};
const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15 } }
};

export default function Page() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const { scrollYProgress } = useScroll();
  const y1 = useTransform(scrollYProgress, [0, 1], [0, 300]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -200]);

  const ecosystemTabs = [
    { id: 0, title: "Instant Ride", icon: Car, desc: "Need to move now? Book a reliable ride in seconds. Your standard, on-demand ride-hailing experience." },
    { id: 1, title: "Smart Carpool", icon: Users, desc: "Commuting? Find verified peers traveling your exact route and split the cost of the trip." },
    { id: 2, title: "Ride Split", icon: SplitSquareHorizontal, desc: "Already booked a ride? Match with someone mid-trip heading the same way and cut your fare in half." },
    { id: 3, title: "Scheduled Shuttle", icon: CalendarDays, desc: "Daily commute? Subscribe to verified shuttles and secure your seat for a stress-free week." },
  ];

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-slate-900 font-sans selection:bg-blue-200 overflow-hidden relative">
      
      {/* --- Ambient Radial Mesh Background --- */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <motion.div style={{ y: y1 }} className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] min-w-[500px] min-h-[500px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(59,130,246,0.15)_0%,_rgba(253,253,253,0)_70%)] blur-[80px]" />
        <motion.div style={{ y: y2 }} className="absolute top-[20%] right-[-20%] w-[60vw] h-[60vw] min-w-[600px] min-h-[600px] rounded-full bg-[radial-gradient(ellipse_at_center,_rgba(99,102,241,0.1)_0%,_rgba(253,253,253,0)_70%)] blur-[100px]" />
      </div>
      
      {/* --- Floating Glass Navigation --- */}
      <motion.nav 
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="fixed w-full top-0 z-50 px-4 sm:px-6 pt-4 sm:pt-6"
      >
        <div className="max-w-7xl mx-auto">
          <div className="h-16 md:h-[72px] bg-white/70 backdrop-blur-2xl border border-white/40 shadow-[0_8px_30px_rgba(0,0,0,0.04)] rounded-full flex items-center px-4 md:px-8 transition-all duration-300 relative">
            <div className="flex-1 flex items-center">
              <Link href="/" className="flex items-center gap-3 group">
                <div className="relative w-48 h-16 md:w-72 md:h-20 -ml-2">
                  <Image src="/owa-logo-real.png" alt="Ówà Logo" fill className="object-contain object-left group-hover:opacity-80 transition-opacity" />
                </div>
              </Link>
            </div>
            
            <div className="hidden md:flex items-center gap-10 absolute left-1/2 -translate-x-1/2">
              <Link href="#ecosystem" className="text-base font-bold text-slate-600 hover:text-blue-600 transition-colors">Ecosystem</Link>
              <Link href="#drivers" className="text-base font-bold text-slate-600 hover:text-blue-600 transition-colors">Drivers</Link>
              <Link href="#safety" className="text-base font-bold text-slate-600 hover:text-blue-600 transition-colors">Safety</Link>
            </div>
            
            <div className="hidden md:flex flex-1 items-center justify-end gap-3">
              <Link href="/auth" className="px-5 py-2.5 rounded-full text-sm font-semibold text-slate-700 hover:bg-slate-100/80 transition-colors">
                Log in
              </Link>
              <Link href="/auth?mode=signup">
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="px-6 py-2.5 rounded-full text-sm font-bold bg-slate-900 text-white shadow-[0_4px_14px_rgba(0,0,0,0.1)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)] hover:bg-slate-800 transition-all"
                >
                  Get Started
                </motion.button>
              </Link>
            </div>
            
            {/* Mobile Menu Toggle */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="sm:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-full transition-colors z-50"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="absolute top-24 left-4 right-4 bg-white/95 backdrop-blur-3xl border border-white/50 shadow-2xl rounded-3xl p-6 sm:hidden flex flex-col gap-4 origin-top z-40"
            >
              <a href="#ecosystem" onClick={() => setMobileMenuOpen(false)} className="text-slate-900 font-semibold py-2">Ecosystem</a>
              <a href="#drivers" onClick={() => setMobileMenuOpen(false)} className="text-slate-900 font-semibold py-2">Drivers</a>
              <a href="#safety" onClick={() => setMobileMenuOpen(false)} className="text-slate-900 font-semibold py-2">Safety</a>
              <div className="h-[1px] bg-slate-100 my-2" />
              <Link href="/auth" className="w-full text-center px-5 py-3 rounded-xl text-sm font-semibold text-slate-900 bg-slate-50 hover:bg-slate-100 transition-colors">
                Log in
              </Link>
              <Link href="/auth?mode=signup" className="w-full text-center px-5 py-3 rounded-xl text-sm font-bold bg-slate-900 text-white">
                Get Started
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>

      {/* --- Cinematic Hero Section --- */}
      <main className="relative z-10 pt-36 md:pt-48 pb-20 md:pb-32 px-4 md:px-6 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-20 items-center">
          
          {/* Left: Typography & CTAs */}
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="flex flex-col items-center lg:items-start text-center lg:text-left z-10"
          >
            <motion.h1 variants={fadeUp} className="text-5xl sm:text-6xl md:text-7xl lg:text-[6rem] font-black leading-[1.02] tracking-[-0.04em] text-slate-900 mb-6 drop-shadow-sm">
              One app. <br className="hidden lg:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 pb-2 drop-shadow-md">
                Every way to move.
              </span>
            </motion.h1>
            
            <motion.p variants={fadeUp} className="text-lg sm:text-xl text-slate-600 mb-10 max-w-lg leading-relaxed font-medium tracking-tight">
              Ówà is the all-in-one mobility platform. Book instant rides, split fares with commuters, or subscribe to scheduled shuttles. Save money, travel safely.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <Link href="/auth?mode=signup" className="w-full sm:w-auto group">
                <div className="relative inline-block w-full rounded-full p-[2px] overflow-hidden">
                  <span className="absolute inset-[-1000%] animate-[spin_3s_linear_infinite] bg-[conic-gradient(from_90deg_at_50%_50%,#E2CBFF_0%,#393BB2_50%,#E2CBFF_100%)] group-hover:bg-[conic-gradient(from_90deg_at_50%_50%,#6366f1_0%,#3b82f6_50%,#6366f1_100%)] transition-colors duration-500" />
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="relative flex w-full h-full items-center justify-center gap-3 px-8 py-4 rounded-full bg-slate-900 text-white font-semibold text-lg overflow-hidden backdrop-blur-3xl transition-shadow"
                  >
                    <span className="relative z-10">Ride with Ówà</span>
                    <ChevronRight className="relative z-10 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </motion.button>
                </div>
              </Link>
              
              <Link href="/auth?mode=signup" className="w-full sm:w-auto">
                <motion.button 
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full px-8 py-4 rounded-full bg-white/40 backdrop-blur-xl border border-white shadow-[0_8px_30px_rgba(59,130,246,0.08)] text-slate-800 font-bold text-lg hover:bg-white hover:shadow-[0_8px_30px_rgba(59,130,246,0.15)] hover:border-blue-100 transition-all flex items-center justify-center"
                >
                  Drive & Earn
                </motion.button>
              </Link>
            </motion.div>
          </motion.div>

          {/* Right: Floating Glass 3D Composition */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
            className="relative h-[450px] sm:h-[550px] lg:h-[700px] flex items-center justify-center perspective-1000"
          >
            {/* Ambient Glow behind image */}
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/30 via-indigo-400/20 to-purple-500/30 rounded-full blur-[100px] animate-pulse duration-1000" />

            {/* Main Glass Card */}
            <motion.div 
              whileHover={{ rotateY: -10, rotateX: 5, scale: 1.02, transition: { type: 'spring', stiffness: 300, damping: 20 } }}
              style={{ rotateY: useTransform(scrollYProgress, [0, 1], [0, -25]), rotateX: useTransform(scrollYProgress, [0, 1], [0, 15]) }}
              className="relative w-full max-w-[340px] sm:max-w-md aspect-[4/5] rounded-[2.5rem] bg-white/20 backdrop-blur-3xl border border-white/60 shadow-[0_30px_100px_-20px_rgba(37,99,235,0.2)] p-4 overflow-visible transform-style-3d group cursor-pointer"
            >
               {/* Inner Highlight for Glass Edge */}
               <div className="absolute inset-0 rounded-[2.5rem] border-[1.5px] border-white/50 pointer-events-none mix-blend-overlay" />
               
               {/* Internal Image */}
               <div className="relative w-full h-full rounded-[2rem] overflow-hidden bg-slate-100 shadow-inner">
                  <Image src="/commuter.png" alt="Commuter" fill className="object-cover object-[center_20%] scale-105 group-hover:scale-110 transition-transform duration-700 ease-out" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent" />
               </div>

               {/* Widget 1: Matched Peer */}
               <motion.div 
                 animate={{ y: [0, -12, 0] }}
                 transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                 className="absolute -bottom-6 -left-6 sm:-bottom-10 sm:-left-10 p-4 sm:p-5 rounded-3xl bg-white/90 backdrop-blur-xl border border-white/60 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.12)] flex items-center gap-4 z-20 w-64"
               >
                 <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-inner">
                   <SplitSquareHorizontal className="w-6 h-6" />
                 </div>
                 <div>
                   <p className="text-slate-900 font-bold text-sm">Ride Split Matched</p>
                   <div className="flex items-center gap-1 text-slate-500 text-xs font-medium mt-0.5">
                     <span>Fare reduced by 50%</span>
                   </div>
                 </div>
               </motion.div>

               {/* Widget 2: Fare Split */}
               <motion.div 
                 animate={{ y: [0, 12, 0] }}
                 transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                 className="hidden sm:flex absolute top-12 -right-8 p-4 rounded-2xl bg-white/90 backdrop-blur-xl border border-white/60 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.12)] flex-col gap-1 z-20"
               >
                 <p className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">New Fare</p>
                 <p className="text-slate-900 font-black text-xl">₦2,000</p>
               </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </main>

      {/* --- Choose How You Move (4-in-1 Ecosystem) --- */}
      <section id="ecosystem" className="py-24 md:py-32 relative z-10 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            className="text-center max-w-2xl mx-auto mb-16 md:mb-24"
          >
            <motion.h2 variants={fadeUp} className="text-blue-600 font-bold tracking-widest uppercase text-xs mb-4">4-in-1 Ecosystem</motion.h2>
            <motion.h3 variants={fadeUp} className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter mb-6">Choose how you move.</motion.h3>
            <motion.p variants={fadeUp} className="text-lg text-slate-500 font-medium">Why download four different apps when Ówà gives you the power to choose exactly how you travel, every single day.</motion.p>
          </motion.div>

          {/* Interactive Ecosystem Grid */}
          <div className="grid md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto">
            {ecosystemTabs.map((tab, i) => (
              <motion.div 
                key={tab.id}
                initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-50px" }}
                variants={{ hidden: { opacity: 0, y: 30 }, visible: { opacity: 1, y: 0, transition: { duration: 0.8, delay: i * 0.15, ease: [0.16, 1, 0.3, 1] } } }}
                className="group relative bg-white p-8 md:p-10 rounded-[2rem] border border-slate-200 shadow-sm hover:shadow-[0_20px_50px_rgba(0,0,0,0.06)] hover:-translate-y-1 transition-all duration-500"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-[2rem]" />
                <div className="relative z-10 flex items-start gap-6">
                  <div className="w-14 h-14 shrink-0 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 group-hover:scale-110 transition-all duration-500">
                    <tab.icon className="w-6 h-6" strokeWidth={2} />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-slate-900 mb-2">{tab.title}</h4>
                    <p className="text-slate-500 font-medium leading-relaxed">{tab.desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* --- Drive on Your Terms (Commercial vs Community) --- */}
      <section id="drivers" className="py-24 md:py-32 relative z-10">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <motion.div 
            initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            className="text-center max-w-2xl mx-auto mb-16 md:mb-24"
          >
            <motion.h2 variants={fadeUp} className="text-indigo-600 font-bold tracking-widest uppercase text-xs mb-4">Driver Ecosystem</motion.h2>
            <motion.h3 variants={fadeUp} className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter mb-6">Drive on your terms.</motion.h3>
            <motion.p variants={fadeUp} className="text-lg text-slate-500 font-medium">Whether you're looking for a full-time hustle or just want to cover your daily fuel costs, Ówà has a place for you.</motion.p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-8 lg:gap-12 items-stretch max-w-5xl mx-auto">
            {/* Commercial Driver */}
            <motion.div
              initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="bg-slate-900 text-white p-10 md:p-12 rounded-[2.5rem] relative overflow-hidden group shadow-2xl"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-[80px]" />
              <Briefcase className="w-12 h-12 text-blue-400 mb-8" />
              <h4 className="text-2xl md:text-3xl font-black mb-4 tracking-tight">Commercial Drivers</h4>
              <p className="text-slate-400 text-lg mb-8 font-medium leading-relaxed">
                Make Ówà your full-time hustle. Accept instant on-demand rides, enjoy zero hidden fees, and get your earnings delivered via instant escrow payouts.
              </p>
              <ul className="space-y-4 mb-10">
                {['Earn full-time income', 'Accept instant ride requests', 'Instant bank withdrawals'].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-slate-300 font-medium">
                    <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0" /> {feature}
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Community Driver */}
            <motion.div
              initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white border border-slate-200 p-10 md:p-12 rounded-[2.5rem] relative overflow-hidden group shadow-lg"
            >
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-[80px]" />
              <GraduationCap className="w-12 h-12 text-indigo-600 mb-8" />
              <h4 className="text-2xl md:text-3xl font-black text-slate-900 mb-4 tracking-tight">Community Drivers</h4>
              <p className="text-slate-500 text-lg mb-8 font-medium leading-relaxed">
                Just going to work or campus? Publish your empty seats, pick up verified peers along your route, and let them pay for your fuel.
              </p>
              <ul className="space-y-4 mb-10">
                {['Cover fuel & maintenance', 'Pre-schedule your route', 'Drive only when you want'].map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-slate-700 font-medium">
                    <CheckCircle2 className="w-5 h-5 text-indigo-500 shrink-0" /> {feature}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </div>
      </section>

      {/* --- Trust & Wallet Engine --- */}
      <section id="safety" className="py-24 md:py-32 relative z-10 overflow-hidden bg-[#050505]">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
            
            {/* Left: Content */}
            <motion.div
              initial="hidden" whileInView="visible" viewport={{ once: true, margin: "-100px" }} variants={staggerContainer}
            >
              <motion.h2 variants={fadeUp} className="text-blue-500 font-bold tracking-widest uppercase text-xs mb-4">The Trust Engine</motion.h2>
              <motion.h3 variants={fadeUp} className="text-4xl md:text-5xl font-black text-white tracking-tighter mb-6">Safe rides. Zero disputes.</motion.h3>
              <motion.p variants={fadeUp} className="text-lg text-slate-400 mb-10 font-medium leading-relaxed">
                The reason you can trust strangers in your car? Our powerful Trust Engine and automated Escrow Wallet system.
              </motion.p>

              <div className="space-y-8">
                {[
                  { title: "Strict Identity Verification", desc: "Every user goes through a comprehensive identity check before they can book or offer a ride. Safety is our foundation." },
                  { title: "Escrow Wallet System", desc: "Passengers pay upfront. Funds are securely held by Ówà and only released to the driver when the trip ends. No cash, no arguments." }
                ].map((feature, i) => (
                  <motion.div variants={fadeUp} key={i} className="flex gap-5 group items-start">
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-white/10 border border-white/20 text-blue-400 flex items-center justify-center mt-1 group-hover:bg-blue-600 group-hover:text-white transition-all duration-500">
                      <Shield className="w-6 h-6" />
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-slate-200 mb-1">{feature.title}</h4>
                      <p className="text-slate-400 font-medium leading-relaxed">{feature.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Right: Premium Wallet Glass Dashboard */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="relative rounded-[2.5rem] bg-white/5 p-8 md:p-12 text-white overflow-hidden border border-white/10"
            >
              <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.3)_0%,_transparent_70%)] pointer-events-none" />
              <div className="absolute bottom-0 right-0 w-[300px] h-[300px] bg-[radial-gradient(ellipse_at_bottom_right,_rgba(99,102,241,0.2)_0%,_transparent_70%)] pointer-events-none" />
              
              <div className="relative z-10">
                <div className="flex justify-between items-center mb-12">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center backdrop-blur-md">
                    <CreditCard className="w-6 h-6 text-blue-400" />
                  </div>
                  <span className="px-3 py-1 bg-green-500/10 text-green-400 text-xs font-bold uppercase tracking-wider rounded-full border border-green-500/20">Escrow Active</span>
                </div>
                
                <h3 className="text-2xl font-semibold mb-2 text-slate-200">Ówà Wallet</h3>
                <p className="text-sm text-slate-400 mb-10 font-medium max-w-xs">
                  Your funds are secure. Fares are automatically split and transferred the moment you reach your destination.
                </p>
                
                <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-xl relative overflow-hidden group hover:border-white/20 transition-colors">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-blue-500/10 to-blue-500/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                  <p className="text-slate-400 font-semibold text-xs uppercase tracking-widest mb-3">Current Balance</p>
                  <p className="text-4xl md:text-5xl font-black tracking-tighter mb-8 text-white">
                    <WalletCounter />
                  </p>
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold text-sm flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors"
                  >
                    Fund Wallet <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </div>
            </motion.div>
            
          </div>
        </div>
      </section>

      {/* --- Minimal Footer --- */}
      <footer className="bg-white text-slate-500 py-16 px-4 md:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="md:col-span-2">
            <div className="relative w-48 h-16 mb-6">
              <Image src="/owa-logo-real.png" alt="Ówà Logo" fill className="object-contain" />
            </div>
            <p className="max-w-xs text-sm font-medium leading-relaxed mb-6">
              The all-in-one mobility network. Ride, split, or drive—all on your terms.
            </p>
            <p className="text-xs font-semibold text-slate-400">© 2026 Ówà Technologies.</p>
          </div>
          
          <div>
            <h4 className="text-slate-900 font-bold mb-4 uppercase text-xs tracking-widest">Ecosystem</h4>
            <ul className="space-y-3 text-sm font-medium">
              <li><a href="#" className="hover:text-slate-900 transition-colors">Instant Ride</a></li>
              <li><a href="#" className="hover:text-slate-900 transition-colors">Smart Carpool</a></li>
              <li><a href="#" className="hover:text-slate-900 transition-colors">Ride Split</a></li>
              <li><a href="#" className="hover:text-slate-900 transition-colors">Scheduled Shuttle</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-slate-900 font-bold mb-4 uppercase text-xs tracking-widest">Legal</h4>
            <ul className="space-y-3 text-sm font-medium">
              <li><a href="#" className="hover:text-slate-900 transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-slate-900 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-slate-900 transition-colors">Driver Agreement</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-slate-900 font-bold mb-4 uppercase text-xs tracking-widest">Contact & Support</h4>
            <ul className="space-y-3 text-sm font-medium">
              <li className="flex items-center gap-2 text-slate-700">
                <span>📧</span> <a href="mailto:owa.ryde@gmail.com" className="hover:text-blue-600 font-semibold transition-colors">owa.ryde@gmail.com</a>
              </li>
              <li className="flex items-center gap-2 text-slate-700">
                <span>📞</span> <a href="tel:+2349039725859" className="hover:text-blue-600 font-semibold transition-colors">+234 903 972 5859</a>
              </li>
              <li className="flex items-center gap-2 text-slate-500 text-xs">
                <span>📍</span> Lagos, Nigeria (24/7 Live Support)
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
