"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import { Shield, Clock, Wallet, MapPin, ChevronRight, CheckCircle2, UserCheck, CreditCard, ArrowRight, Menu, X } from "lucide-react";

export default function Page() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const y1 = useTransform(scrollYProgress, [0, 1], [0, 200]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -100]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.2 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.8, ease: "easeOut" }
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-blue-200 overflow-hidden relative">
      
      {/* Decorative Background Gradients */}
      <motion.div style={{ y: y1 }} className="absolute top-[-10%] left-[-10%] w-[300px] md:w-[600px] h-[300px] md:h-[600px] rounded-full bg-blue-400/20 blur-[80px] md:blur-[120px] pointer-events-none" />
      <motion.div style={{ y: y2 }} className="absolute top-[30%] right-[-10%] w-[400px] md:w-[700px] h-[400px] md:h-[700px] rounded-full bg-indigo-300/20 blur-[100px] md:blur-[150px] pointer-events-none" />
      
      {/* Navigation */}
      <nav className="fixed w-full top-0 z-50 bg-white/40 backdrop-blur-2xl border-b border-white/50 shadow-[0_4px_30px_rgba(0,0,0,0.02)]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 md:h-20 flex items-center justify-between">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 md:gap-3"
          >
            <div className="relative w-20 md:w-28 h-8 md:h-10 flex items-center justify-center">
              <Image 
                src="/Shride_logo.jpeg" 
                alt="Shride Logo" 
                fill 
                className="object-contain mix-blend-multiply"
              />
            </div>
            <span className="text-xl md:text-2xl font-black tracking-tighter text-slate-900 hidden sm:block">Shride</span>
          </motion.div>
          
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 md:gap-6"
          >
            <div className="hidden lg:flex items-center gap-6 mr-4">
              <a href="#" className="text-slate-600 hover:text-blue-600 font-semibold transition-colors">Our Services</a>
              <a href="#" className="text-slate-600 hover:text-blue-600 font-semibold transition-colors">Safety</a>
            </div>
            
            <Link href="/auth" className="hidden sm:block px-5 py-2 md:py-2.5 rounded-full text-xs md:text-sm font-bold text-slate-800 bg-white/60 border border-white/80 hover:bg-white backdrop-blur-md shadow-sm transition-all hover:shadow-md">
              Log in
            </Link>
            <Link href="/auth?mode=signup" className="hidden sm:block">
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-5 py-2 md:px-6 md:py-2.5 rounded-full text-xs md:text-sm font-bold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-[0_10px_25px_rgba(37,99,235,0.4)] transition-all"
              >
                Get Started
              </motion.button>
            </Link>
            
            {/* Mobile Menu Icon */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="sm:hidden p-2 text-slate-700 bg-white/50 rounded-full backdrop-blur-md z-50"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </motion.div>
        </div>

        {/* Mobile Dropdown Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-16 left-0 w-full bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-xl p-6 sm:hidden flex flex-col gap-4"
            >
              <a href="#" className="text-slate-600 font-semibold py-2">Our Services</a>
              <a href="#" className="text-slate-600 font-semibold py-2 mb-4 border-b border-slate-100">Safety</a>
              
              <Link href="/auth" className="w-full text-center px-5 py-3 rounded-xl text-sm font-bold text-slate-800 bg-slate-100 border border-slate-200">
                Log in
              </Link>
              <Link href="/auth?mode=signup" className="w-full text-center px-5 py-3 rounded-xl text-sm font-bold bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
                Get Started
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <main className="relative pt-28 md:pt-40 pb-16 md:pb-24 px-4 md:px-6 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          
          {/* Left Text */}
          <motion.div 
            initial="hidden"
            animate="visible"
            variants={containerVariants}
            className="relative z-10 text-center lg:text-left flex flex-col items-center lg:items-start"
          >
            <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-4 py-2 md:px-5 md:py-2.5 rounded-full bg-white/60 backdrop-blur-md border border-white/80 text-blue-700 mb-6 md:mb-8 font-semibold shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
              <span className="relative flex h-2 w-2 md:h-2.5 md:w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 md:h-2.5 md:w-2.5 bg-blue-600"></span>
              </span>
              <span className="text-xs md:text-sm tracking-wide">Corporate carpooling reimagined</span>
            </motion.div>

            <motion.h1 variants={itemVariants} className="text-[2.75rem] sm:text-5xl md:text-6xl lg:text-[5rem] font-black leading-[1.1] md:leading-[1.05] mb-4 md:mb-6 tracking-tighter text-slate-900 drop-shadow-sm">
              The smart way <br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-400">
                to commute.
              </span>
            </motion.h1>
            
            <motion.p variants={itemVariants} className="text-base sm:text-lg md:text-xl text-slate-600 mb-8 md:mb-10 max-w-lg leading-relaxed font-medium">
              Experience the executive standard of ride-sharing. Book premium rides, split costs seamlessly via your in-app wallet, and travel with verified professionals.
            </motion.p>

            <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <motion.button 
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.98 }}
                className="w-full sm:w-auto group flex items-center justify-center gap-3 px-6 md:px-8 py-3.5 md:py-4 rounded-full bg-slate-900 text-white font-bold text-base md:text-lg transition-all shadow-[0_15px_40px_rgba(15,23,42,0.3)] hover:shadow-[0_20px_50px_rgba(15,23,42,0.4)]"
              >
                Book a Ride 
                <motion.div
                  className="bg-white/20 rounded-full p-1 group-hover:bg-white group-hover:text-slate-900 transition-colors"
                >
                  <ChevronRight size={18} />
                </motion.div>
              </motion.button>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.98 }}
                className="w-full sm:w-auto px-6 md:px-8 py-3.5 md:py-4 rounded-full bg-white/50 backdrop-blur-xl border border-white/80 text-slate-800 font-bold text-base md:text-lg shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:bg-white transition-all"
              >
                Offer a Ride
              </motion.button>
            </motion.div>
            
          </motion.div>

          {/* Right Interactive Glass Graphic */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
            className="relative h-[400px] sm:h-[500px] lg:h-[650px] flex items-center justify-center mt-10 lg:mt-0"
          >
            {/* Ultra-Premium Glass Container */}
            <motion.div 
              whileHover={{ y: -5, rotateY: -2, rotateX: 2 }}
              transition={{ type: "spring", stiffness: 100, damping: 20 }}
              style={{ perspective: 1000 }}
              className="relative w-full max-w-[320px] sm:max-w-md aspect-[4/5] rounded-[2rem] md:rounded-[2.5rem] bg-white/40 backdrop-blur-3xl border border-white/60 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] p-3 md:p-4 overflow-visible"
            >
               {/* Internal Image Mask */}
               <div className="relative w-full h-full rounded-[1.5rem] md:rounded-[2rem] overflow-hidden bg-slate-200 shadow-inner">
                  <div className="absolute inset-0 bg-gradient-to-t from-blue-900/40 to-transparent z-10" />
                  <Image 
                    src="/commuter.png" 
                    alt="Commuter using phone" 
                    fill 
                    className="object-cover scale-105 object-[center_20%]"
                  />
               </div>

               {/* Floating Glass Widget 1 */}
               <motion.div 
                 animate={{ y: [0, -10, 0] }}
                 transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                 className="absolute -bottom-4 -left-2 sm:-bottom-8 sm:-left-8 p-3 sm:p-5 rounded-[1.5rem] md:rounded-[2rem] bg-white/80 backdrop-blur-2xl border border-white shadow-[0_20px_40px_-10px_rgba(0,0,0,0.15)] flex items-center gap-3 md:gap-4 z-20 w-[90%] sm:w-64 max-w-xs"
               >
                 <div className="w-10 h-10 md:w-12 md:h-12 flex-shrink-0 rounded-xl md:rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg">
                   <UserCheck size={20} className="md:w-6 md:h-6" />
                 </div>
                 <div className="truncate">
                   <p className="text-slate-900 font-extrabold text-xs sm:text-sm truncate">Driver Matched!</p>
                   <p className="text-slate-500 text-[10px] sm:text-xs font-semibold">Sarah • 4.9 ★</p>
                 </div>
               </motion.div>

               {/* Floating Glass Widget 2 (Hidden on very small screens to avoid clutter) */}
               <motion.div 
                 animate={{ y: [0, 10, 0] }}
                 transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                 className="hidden sm:flex absolute top-6 -right-6 md:top-12 md:-right-10 p-3 md:p-4 rounded-xl md:rounded-2xl bg-white/90 backdrop-blur-2xl border border-white shadow-[0_20px_40px_-10px_rgba(0,0,0,0.15)] flex-col gap-1 z-20"
               >
                 <p className="text-slate-500 text-[10px] md:text-xs font-bold uppercase tracking-wider">Fare Split</p>
                 <p className="text-blue-600 font-black text-lg md:text-xl">₦1,200</p>
               </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </main>

      {/* How it Works Section */}
      <section className="py-20 md:py-32 relative z-10 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div 
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            variants={containerVariants}
            className="text-center max-w-2xl mx-auto mb-12 md:mb-20"
          >
            <motion.h2 variants={itemVariants} className="text-blue-600 font-black tracking-widest uppercase text-xs mb-3 md:mb-4">Simple Process</motion.h2>
            <motion.h3 variants={itemVariants} className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 mb-4 md:mb-6 tracking-tighter leading-tight">Commuting has never been this seamless</motion.h3>
            <motion.p variants={itemVariants} className="text-base md:text-xl text-slate-600 font-medium">Three easy steps to start sharing rides and saving money on your daily commute.</motion.p>
          </motion.div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6 md:gap-8 relative">
            <div className="hidden md:block absolute top-1/2 left-0 w-full h-1 bg-gradient-to-r from-blue-100 via-blue-200 to-blue-100 -translate-y-1/2 z-0 rounded-full opacity-50"></div>
            
            {[
              { step: 1, title: "Enter Destination", desc: "Type your work or home address. Our algorithm finds the best routes instantly.", icon: MapPin },
              { step: 2, title: "Match with Peers", desc: "Get paired with verified corporate professionals traveling your exact route.", icon: UserCheck },
              { step: 3, title: "Split via Wallet", desc: "Fares are automatically calculated and deducted from your Shride wallet.", icon: Wallet }
            ].map((item, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                whileHover={{ y: -5 }}
                className="relative z-10 bg-white/70 backdrop-blur-xl p-8 md:p-10 rounded-[2rem] md:rounded-[2.5rem] border border-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] flex flex-col items-center text-center transition-all"
              >
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl md:rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center shadow-xl shadow-blue-500/30 mb-6 md:mb-8 ring-8 ring-white/50 backdrop-blur-sm">
                  <item.icon className="w-7 h-7 md:w-8 md:h-8" strokeWidth={2.5} />
                </div>
                <h4 className="text-xl md:text-2xl font-black text-slate-900 mb-3 md:mb-4">{item.title}</h4>
                <p className="text-sm md:text-base text-slate-600 font-medium leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Safety & Features Section */}
      <section className="py-20 md:py-32 relative overflow-hidden px-4">
        <div className="absolute top-0 right-0 w-full h-full bg-slate-100/50 -z-10" />
        <div className="absolute -left-20 md:-left-40 top-20 md:top-40 w-64 md:w-96 h-64 md:h-96 bg-blue-300/20 rounded-full blur-[80px] md:blur-[100px] -z-10" />
        
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 md:gap-20 items-center">
            
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={containerVariants}
              className="text-center lg:text-left"
            >
              <motion.h2 variants={itemVariants} className="text-indigo-600 font-black tracking-widest uppercase text-xs mb-3 md:mb-4">Enterprise Grade</motion.h2>
              <motion.h3 variants={itemVariants} className="text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 mb-4 md:mb-6 tracking-tighter leading-tight">Your safety is our absolute priority</motion.h3>
              <motion.p variants={itemVariants} className="text-base md:text-xl text-slate-600 mb-8 md:mb-10 font-medium leading-relaxed">
                Unlike public transport, Shride is a closed network. Every single user is verified via their corporate email and valid ID before they can offer or book a ride.
              </motion.p>

              <div className="space-y-6 md:space-y-8 text-left">
                {[
                  { title: "Corporate Verification", desc: "Work email and official ID verification required for all accounts." },
                  { title: "In-App Wallet System", desc: "100% cashless transactions. Load your wallet and fares split automatically." },
                  { title: "Live GPS Tracking", desc: "Share your live trip status with friends and family instantly." }
                ].map((feature, i) => (
                  <motion.div variants={itemVariants} key={i} className="flex gap-4 md:gap-5 group items-start">
                    <div className="flex-shrink-0 w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-white shadow-sm border border-slate-100 text-blue-600 flex items-center justify-center mt-1 group-hover:scale-110 transition-transform">
                      <CheckCircle2 className="w-5 h-5 md:w-6 md:h-6" />
                    </div>
                    <div>
                      <h4 className="text-lg md:text-xl font-bold text-slate-900 mb-1">{feature.title}</h4>
                      <p className="text-sm md:text-base text-slate-600 font-medium">{feature.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Premium Wallet Glass Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, rotateY: 5 }}
              whileInView={{ opacity: 1, scale: 1, rotateY: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.6 }}
              className="relative rounded-[2rem] md:rounded-[3rem] bg-gradient-to-br from-slate-900 to-slate-800 p-8 md:p-14 text-white overflow-hidden shadow-2xl shadow-slate-900/20 perspective-1000 mt-8 lg:mt-0"
            >
              <div className="absolute -top-20 -right-20 md:-top-32 md:-right-32 w-64 md:w-96 h-64 md:h-96 bg-blue-500/30 rounded-full blur-[60px] md:blur-[80px]"></div>
              <div className="absolute -bottom-20 -left-20 md:-bottom-32 md:-left-32 w-64 md:w-96 h-64 md:h-96 bg-indigo-500/20 rounded-full blur-[60px] md:blur-[80px]"></div>
              
              <div className="relative z-10 text-center sm:text-left">
                <CreditCard className="w-10 h-10 md:w-12 md:h-12 text-blue-400 mb-6 md:mb-10 mx-auto sm:mx-0" />
                <h3 className="text-3xl md:text-4xl font-black mb-3 md:mb-4 tracking-tight">Shride Wallet</h3>
                <p className="text-sm md:text-lg text-slate-400 mb-8 md:mb-10 font-medium">
                  Stop worrying about exact change. Fund your Shride Wallet once and watch it automatically split fares to the exact Naira.
                </p>
                <div className="bg-white/5 border border-white/10 rounded-[1.5rem] md:rounded-[2rem] p-6 md:p-8 backdrop-blur-xl shadow-inner">
                  <p className="text-slate-400 font-semibold text-xs md:text-sm uppercase tracking-wider mb-2">Current Balance</p>
                  <p className="text-4xl md:text-5xl font-black tracking-tighter mb-6 md:mb-8 bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">₦45,000.00</p>
                  <motion.button 
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full py-3.5 md:py-4 bg-white text-slate-900 rounded-xl md:rounded-2xl font-black text-base md:text-lg flex items-center justify-center gap-2 hover:bg-slate-100 transition-colors shadow-lg"
                  >
                    Fund Wallet <ArrowRight size={18} />
                  </motion.button>
                </div>
              </div>
            </motion.div>
            
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white text-slate-500 py-12 md:py-20 border-t border-slate-200 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-10 md:gap-16 text-center sm:text-left">
          <div className="sm:col-span-2 flex flex-col items-center sm:items-start">
            <div className="flex items-center gap-3 mb-4 md:mb-6">
              <div className="relative w-20 md:w-28 h-8 md:h-10 flex items-center justify-center">
                <Image src="/Shride_logo.jpeg" alt="Shride Logo" fill className="object-contain mix-blend-multiply" />
              </div>
            </div>
            <p className="max-w-md mb-6 md:mb-8 font-medium text-sm md:text-lg leading-relaxed">The premier corporate carpooling network. Connecting professionals for safer, smarter, and cheaper commutes.</p>
            <p className="text-xs md:text-sm font-semibold">© 2026 Shride Technologies. All rights reserved.</p>
          </div>
          
          <div>
            <h4 className="text-slate-900 font-black mb-4 md:mb-6 uppercase text-xs md:text-sm tracking-widest">Company</h4>
            <ul className="space-y-3 md:space-y-4 font-medium text-sm md:text-base">
              <li><a href="#" className="hover:text-blue-600 transition-colors">About Us</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Careers</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Press</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-slate-900 font-black mb-4 md:mb-6 uppercase text-xs md:text-sm tracking-widest">Legal</h4>
            <ul className="space-y-3 md:space-y-4 font-medium text-sm md:text-base">
              <li><a href="#" className="hover:text-blue-600 transition-colors">Terms of Service</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-blue-600 transition-colors">Cookie Policy</a></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
