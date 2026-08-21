'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { Sidebar } from '../../components/Sidebar';
import { TopHeader } from '../../components/TopHeader';
import SecurityOnboardingModal from '../../components/SecurityOnboardingModal';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<'PASSENGER' | 'DRIVER'>('PASSENGER');
  
  const [userProfile, setUserProfile] = useState<any>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const fetchProfile = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const meta = session?.user?.user_metadata || {};
      const userId = session?.user?.id || '';
      const userCacheKey = userId ? `owa_user_profile_${userId}` : 'owa_user_profile';
      const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(userCacheKey) || localStorage.getItem('owa_user_profile') || '{}') : {};

      const approvedList: any[] = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('owa_approved_drivers_list') || '[]') : [];
      const isApprovedInAdminList = approvedList.some((d: any) => (d.email && d.email === session?.user?.email) || (d.id && d.id === userId));

      const isVerified = meta.isDriverVerified || 
        meta.driverVerificationStatus === 'VERIFIED' || 
        localCache.isDriverVerified || 
        localCache.driverVerificationStatus === 'VERIFIED' || 
        isApprovedInAdminList ||
        session?.user?.email === 'owa.ryde@gmail.com';

      const status = isVerified ? 'VERIFIED' : (meta.driverVerificationStatus || localCache.driverVerificationStatus || 'NONE');

      try {
        const data = await apiFetch('/users/me');
        if (data) {
          const mergedProfile = {
            ...data,
            driverVerificationStatus: status,
            isDriverVerified: isVerified,
            profilePictureUrl: data.profilePictureUrl || meta.avatar_url || meta.profilePictureUrl || localCache.profilePictureUrl || null,
          };
          setUserProfile(mergedProfile);
          if (data.activeMode) setActiveMode(data.activeMode);
          return;
        }
      } catch (err) {
        console.warn('Backend failed, using Supabase session fallback:', err);
      }

      if (session?.user) {
        setUserProfile({
          fullName: meta.full_name || meta.fullName || localCache.fullName || session.user.email || null,
          email: session.user.email,
          profilePictureUrl: meta.avatar_url || meta.profilePictureUrl || localCache.profilePictureUrl || null,
          driverVerificationStatus: status,
          isDriverVerified: isVerified,
        });
      }
    } catch (sessionErr) {
      console.error('Session fetch failed:', sessionErr);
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
