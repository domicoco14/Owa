'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { 
  LayoutDashboard, 
  Car, 
  Wallet, 
  Settings, 
  X, 
  ShieldCheck,
  LogOut,
  Navigation,
  User
} from 'lucide-react';

import Image from 'next/image';

export const navigation = [
  { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Book a Ride', href: '/dashboard/book', icon: Navigation },
  { name: 'Start Driving', href: '/dashboard/drive', icon: Car },
  { name: 'My Rides', href: '/dashboard/rides', icon: Car },
  { name: 'Wallet', href: '/dashboard/wallet', icon: Wallet },
  { name: 'My Profile', href: '/dashboard/profile', icon: User },
  { name: 'Become a Driver', href: '/dashboard/driver-portal', icon: ShieldCheck },
  { name: 'Settings', href: '/dashboard/settings', icon: Settings },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/auth');
  };

  return (
    <>
      {/* --- SIDEBAR (Desktop) --- */}
      <aside className="hidden md:flex flex-col w-72 bg-white/40 backdrop-blur-[40px] border-r border-white/60 shadow-[10px_0_40px_rgba(8,112,184,0.05)] z-20 transition-all">
        <div className="h-32 flex items-center px-6 border-b border-slate-100/50 pt-2">
          <Link href="/dashboard" className="block relative w-64 h-28 -ml-6 hover:opacity-90 transition-opacity">
            <Image 
              src="/owa-logo-real.png" 
              alt="Ówà Logo" 
              fill 
              sizes="256px"
              className="object-contain object-left" 
              priority
            />
          </Link>
        </div>
        
        <nav className="px-4 pt-6 pb-2 space-y-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link key={item.name} href={item.href} className="relative block">
                {isActive && (
                  <motion.div 
                    layoutId="activeTab"
                    className="absolute inset-0 bg-white shadow-[0_4px_14px_rgba(59,130,246,0.08)] rounded-2xl border border-blue-100/50"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <div className={`relative flex items-center px-4 py-3.5 rounded-2xl transition-all duration-300 ${isActive ? 'text-blue-600 font-bold' : 'text-slate-500 font-semibold hover:text-slate-800 hover:bg-white/50'}`}>
                  <item.icon className={`w-5 h-5 mr-4 transition-colors duration-300 ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                  {item.name}
                </div>
              </Link>
            );
          })}
          
          <div className="pt-2">
            <button 
              onClick={handleSignOut}
              className="flex items-center w-full px-4 py-3.5 text-slate-500 font-semibold rounded-2xl hover:bg-red-50 hover:text-red-600 transition-colors group"
            >
              <LogOut className="w-5 h-5 mr-4 text-slate-400 group-hover:text-red-500 transition-colors" />
              Sign out
            </button>
          </div>
        </nav>
      </aside>

      {/* --- MOBILE OVERLAY --- */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-40 md:hidden"
            />
            <motion.aside 
              initial={{ x: '-100%', opacity: 0.5 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '-100%', opacity: 0.5 }}
              transition={{ type: "spring", stiffness: 400, damping: 40 }}
              className="fixed inset-y-0 left-0 w-72 bg-white/70 backdrop-blur-[40px] shadow-2xl z-50 flex flex-col md:hidden border-r border-white/60"
            >
              <div className="h-32 flex items-center justify-between px-4 border-b border-slate-100">
                <Link href="/dashboard" className="block relative w-56 h-24 -ml-4" onClick={onClose}>
                  <Image 
                    src="/owa-logo-real.png" 
                    alt="Ówà Logo" 
                    fill 
                    sizes="224px"
                    className="object-contain object-left" 
                  />
                </Link>
                <button onClick={onClose} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 px-4 py-6 space-y-2">
                {navigation.map((item) => (
                  <Link 
                    key={item.name} 
                    href={item.href} 
                    onClick={onClose}
                    className={`flex items-center px-4 py-3.5 rounded-2xl font-semibold transition-all ${pathname === item.href ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
                  >
                    <item.icon className="w-5 h-5 mr-4" />
                    {item.name}
                  </Link>
                ))}
                
                <div className="pt-4 mt-4 border-t border-slate-100">
                  <button 
                    onClick={() => {
                      onClose();
                      handleSignOut();
                    }}
                    className="flex items-center w-full px-4 py-3.5 text-slate-500 font-semibold rounded-2xl hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <LogOut className="w-5 h-5 mr-4" />
                    Sign out
                  </button>
                </div>
              </nav>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
