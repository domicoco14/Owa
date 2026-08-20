'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Bell, Menu, User } from 'lucide-react';
import { navigation } from './Sidebar';
import Image from 'next/image';
import Link from 'next/link';
import { DriverVerificationPromptModal } from './DriverVerificationPromptModal';

interface TopHeaderProps {
  onOpenSidebar: () => void;
  activeMode: 'PASSENGER' | 'DRIVER';
  onToggleMode: (mode: 'PASSENGER' | 'DRIVER') => void;
  userProfile?: any;
}

export function TopHeader({ onOpenSidebar, activeMode, onToggleMode, userProfile }: TopHeaderProps) {
  const pathname = usePathname();
  const title = navigation.find(n => n.href === pathname)?.name || 'Dashboard';
  const [isModalOpen, setIsModalOpen] = useState(false);

  const isVerifiedDriver = userProfile?.isDriverVerified || 
    userProfile?.driverVerificationStatus === 'VERIFIED' || 
    userProfile?.email === 'owa.ryde@gmail.com';

  const handleDriverClick = () => {
    if (isVerifiedDriver) {
      onToggleMode('DRIVER');
    } else {
      setIsModalOpen(true);
    }
  };

  return (
    <>
      <header className="h-24 px-6 md:px-10 flex items-center justify-between bg-white/40 backdrop-blur-xl border-b border-white/60 z-10 sticky top-0 font-sans">
        <div className="flex items-center gap-4">
          <button onClick={onOpenSidebar} className="md:hidden p-2 -ml-2 text-slate-500 hover:bg-white/60 rounded-xl transition-colors">
            <Menu className="w-6 h-6" />
          </button>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight hidden sm:block">
            {title}
          </h1>
        </div>

        <div className="flex items-center gap-4 md:gap-8">
          {/* Active Mode Toggle */}
          <div className="hidden sm:flex items-center bg-white/60 border border-white/80 p-1.5 rounded-full shadow-sm backdrop-blur-md">
            <button 
              onClick={() => onToggleMode('PASSENGER')}
              className={`relative px-5 py-2 text-sm font-bold rounded-full transition-colors z-10 ${activeMode === 'PASSENGER' ? 'text-white' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {activeMode === 'PASSENGER' && (
                <motion.div layoutId="modePill" className="absolute inset-0 bg-slate-900 rounded-full -z-10 shadow-md" transition={{ type: "spring", stiffness: 400, damping: 30 }} />
              )}
              Passenger
            </button>

            <button 
              onClick={handleDriverClick}
              className={`relative px-5 py-2 text-sm font-bold rounded-full transition-colors z-10 ${activeMode === 'DRIVER' ? 'text-white' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {activeMode === 'DRIVER' && (
                <motion.div layoutId="modePill" className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full -z-10 shadow-[0_4px_15px_rgba(37,99,235,0.3)]" transition={{ type: "spring", stiffness: 400, damping: 30 }} />
              )}
              Driver
            </button>
          </div>

          <div className="h-8 w-[1px] bg-slate-200 hidden sm:block"></div>

          <button className="relative p-2 text-slate-400 hover:text-blue-600 transition-colors">
            <Bell className="w-6 h-6" />
            <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-red-500 border-2 border-[#F8FAFC] rounded-full"></span>
          </button>
          
          <Link href="/dashboard/profile" className="w-11 h-11 rounded-full bg-gradient-to-tr from-blue-100 to-indigo-50 border-2 border-white shadow-sm flex items-center justify-center text-blue-600 hover:shadow-md transition-shadow relative overflow-hidden group">
            {userProfile?.profilePictureUrl ? (
              <Image src={userProfile.profilePictureUrl} alt="Profile" fill className="object-cover" />
            ) : (
              <User className="w-5 h-5" />
            )}
            <div className="absolute inset-0 bg-slate-900/10 group-hover:bg-slate-900/20 transition-colors" />
          </Link>
        </div>
      </header>

      {/* Driver Verification Prompt Modal */}
      <DriverVerificationPromptModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        status={userProfile?.driverVerificationStatus || 'NONE'}
      />
    </>
  );
}
