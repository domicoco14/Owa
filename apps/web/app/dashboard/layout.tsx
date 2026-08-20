'use client';

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { Sidebar } from '../../components/Sidebar';
import { TopHeader } from '../../components/TopHeader';
import SecurityOnboardingModal from '../../components/SecurityOnboardingModal';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<'PASSENGER' | 'DRIVER'>('PASSENGER');
  
  const [userProfile, setUserProfile] = useState<any>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const fetchProfile = async () => {
    try {
      const data = await apiFetch('/users/me');
      if (data) {
        setUserProfile(data);
        if (data.activeMode) setActiveMode(data.activeMode);
        if (!data.phoneNumber || !data.dateOfBirth || !data.emergencyContactName || !data.city) {
          setTimeout(() => setNeedsOnboarding(true), 2000);
        } else {
          setNeedsOnboarding(false);
        }
      }
    } catch (err) {
      console.error('Backend failed, using Supabase session fallback:', err);
      // Fallback: get name from Supabase session so header always shows name
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const meta = session.user.user_metadata || {};
          const userCacheKey = `owa_user_profile_${session.user.id}`;
          const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(userCacheKey) || localStorage.getItem('owa_user_profile') || '{}') : {};
          setUserProfile({
            fullName: meta.full_name || meta.fullName || localCache.fullName || null,
            email: session.user.email,
            profilePictureUrl: meta.avatar_url || meta.profilePictureUrl || localCache.profilePictureUrl || null,
            driverVerificationStatus: meta.driverVerificationStatus || localCache.driverVerificationStatus || (session.user.email === 'owa.ryde@gmail.com' ? 'VERIFIED' : 'NONE'),
            isDriverVerified: meta.isDriverVerified || meta.driverVerificationStatus === 'VERIFIED' || session.user.email === 'owa.ryde@gmail.com',
          });
          setTimeout(() => setNeedsOnboarding(false), 0);
        }
      } catch (sessionErr) {
        console.error('Session fallback failed too:', sessionErr);
      }
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleToggleMode = async (mode: 'PASSENGER' | 'DRIVER') => {
    if (mode === 'DRIVER') {
      const isVerified = userProfile?.isDriverVerified || userProfile?.driverVerificationStatus === 'VERIFIED' || userProfile?.email === 'owa.ryde@gmail.com';
      if (isVerified) {
        setActiveMode('DRIVER');
        router.push('/dashboard/drive');
      } else {
        setActiveMode('PASSENGER');
        router.push('/dashboard/driver-portal');
      }
    } else {
      setActiveMode('PASSENGER');
      router.push('/dashboard');
    }

    try {
      await apiFetch('/users/mode', {
        method: 'PATCH',
        body: JSON.stringify({ mode })
      });
    } catch (err: any) {
      console.warn('Mode switch notice:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex overflow-hidden font-sans relative">
      
      {needsOnboarding && (
        <SecurityOnboardingModal 
          user={userProfile} 
          onComplete={fetchProfile} 
        />
      )}

      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        activeMode={activeMode}
      />

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        
        <TopHeader 
          onOpenSidebar={() => setIsSidebarOpen(true)}
          activeMode={activeMode}
          onToggleMode={handleToggleMode}
          userProfile={userProfile}
        />

        {/* PAGE CONTENT */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 relative">
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-400/10 blur-[120px] rounded-full pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-400/10 blur-[120px] rounded-full pointer-events-none" />
          
          <div className="relative z-10 max-w-6xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
