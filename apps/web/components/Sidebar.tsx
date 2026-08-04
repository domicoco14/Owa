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
    router.push('/login');
  };

  return (
    <>
      {/* --- SIDEBAR (Desktop) --- */}
      <aside className="hidden md:flex flex-col w-72 bg-white/60 backdrop-blur-3xl border-r border-white/80 shadow-[10px_0_30px_rgba(8,_112,_184,_0.03)] z-20">
        <div className="h-32 flex items-center px-6 border-b border-slate-100/50 pt-2">
          <Link href="/dashboard" className="block relative w-56 h-24 -ml-4 hover:opacity-90 transition-opacity">
            <Image 
              src="/Shride_logo.png" 
              alt="Shride Logo" 
              fill 
              sizes="224px"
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
                    className="absolute inset-0 bg-blue-50/80 rounded-2xl border border-blue-100/50"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
                <div className={`relative flex items-center px-4 py-3.5 rounded-2xl transition-all duration-200 ${isActive ? 'text-blue-600 font-bold' : 'text-slate-500 font-semibold hover:text-slate-700 hover:bg-slate-50/50'}`}>
                  <item.icon className={`w-5 h-5 mr-4 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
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
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: "spring", bounce: 0, duration: 0.4 }}
              className="fixed inset-y-0 left-0 w-72 bg-white/90 backdrop-blur-3xl shadow-2xl z-50 flex flex-col md:hidden border-r border-white"
            >
              <div className="h-28 flex items-center justify-between px-4 border-b border-slate-100">
                <Link href="/dashboard" className="block relative w-48 h-20 -ml-2" onClick={onClose}>
                  <Image 
                    src="/Shride_logo.png" 
                    alt="Shride Logo" 
                    fill 
                    sizes="192px"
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
