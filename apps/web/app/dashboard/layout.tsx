'use client';

import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import { Sidebar } from '../../components/Sidebar';
import { TopHeader } from '../../components/TopHeader';
import SecurityOnboardingModal from '../../components/SecurityOnboardingModal';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<'PASSENGER' | 'DRIVER'>('PASSENGER');
  
  const [userProfile, setUserProfile] = useState<any>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const fetchProfile = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id || '';

      // GUARD: If no user session exists, default strictly to PASSENGER mode
      if (!userId || !session?.user) {
        setActiveMode('PASSENGER');
        setUserProfile(null);
        setNeedsOnboarding(false);
        return;
      }

      const meta = session.user.user_metadata || {};
      const userCacheKey = `owa_user_profile_${userId}`;
      const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(userCacheKey) || '{}') : {};

      const approvedList: any[] = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('owa_approved_drivers_list') || '[]') : [];
      const isApprovedInAdminList = approvedList.some((d: any) => (d.email && d.email === session.user.email) || (d.id && d.id === userId));

      // Strict driver verification check tied to user ID
      const isVerified = (
        meta.isDriverVerified === true || 
        meta.driverVerificationStatus === 'VERIFIED' || 
        localCache.isDriverVerified === true || 
        localCache.driverVerificationStatus === 'VERIFIED' || 
        isApprovedInAdminList === true ||
        session.user.email === 'owa.ryde@gmail.com'
      );

      const status = isVerified ? 'VERIFIED' : (meta.driverVerificationStatus || localCache.driverVerificationStatus || 'NONE');

      const emergencyName = meta.emergencyContactName || localCache.emergencyContactName || '';
      const emergencyPhone = meta.emergencyContactPhone || localCache.emergencyContactPhone || '';

      const currentProfile = {
        id: userId,
        email: session.user.email,
        fullName: meta.full_name || meta.fullName || localCache.fullName || session.user.email || 'Ówà User',
        phoneNumber: meta.phone || meta.phoneNumber || localCache.phoneNumber || '',
        profilePictureUrl: meta.avatar_url || meta.profilePictureUrl || localCache.profilePictureUrl || null,
        driverVerificationStatus: status,
        isDriverVerified: isVerified,
        emergencyContactName: emergencyName,
        emergencyContactPhone: emergencyPhone,
      };

      setUserProfile(currentProfile);

      // Determine active mode from user-scoped localStorage & current pathname (Single Source of Truth)
      const userModeKey = `owa_active_mode_${userId}`;
      const savedMode = typeof window !== 'undefined' ? localStorage.getItem(userModeKey) : null;
      const isDriverRoute = pathname.startsWith('/dashboard/drive') || pathname.startsWith('/dashboard/vehicle');

      if (isVerified && (savedMode === 'DRIVER' || isDriverRoute)) {
        setActiveMode('DRIVER');
      } else {
        setActiveMode('PASSENGER');
      }

      // Check emergency contact popup requirement (~2 second delay)
      const isEmergencyMissing = !emergencyName.trim() || !emergencyPhone.trim();
      const isDismissedThisSession = typeof window !== 'undefined' && sessionStorage.getItem('owa_emergency_dismissed') === 'true';

      if (isEmergencyMissing && !isDismissedThisSession) {
        setTimeout(() => {
          setNeedsOnboarding(true);
        }, 2000);
      } else {
        setNeedsOnboarding(false);
      }

    } catch (sessionErr) {
      console.error('Session fetch failed:', sessionErr);
      setActiveMode('PASSENGER');
      setUserProfile(null);
      setNeedsOnboarding(false);
    }
  };

  useEffect(() => {
    fetchProfile();

    // Listen to Supabase auth state changes for seamless mobile session restoration
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        fetchProfile();
      } else {
        setActiveMode('PASSENGER');
        setUserProfile(null);
        setNeedsOnboarding(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [pathname]);

  const handleToggleMode = async (mode: 'PASSENGER' | 'DRIVER') => {
    const userId = userProfile?.id || '';

    if (mode === 'DRIVER') {
      const isVerified = userProfile?.isDriverVerified || userProfile?.driverVerificationStatus === 'VERIFIED' || userProfile?.email === 'owa.ryde@gmail.com';
      if (isVerified) {
        setActiveMode('DRIVER');
        if (userId && typeof window !== 'undefined') {
          localStorage.setItem(`owa_active_mode_${userId}`, 'DRIVER');
          window.dispatchEvent(new Event('owa_mode_change'));
        }
        router.push('/dashboard/drive');
      } else {
        setActiveMode('PASSENGER');
        if (userId && typeof window !== 'undefined') {
          localStorage.setItem(`owa_active_mode_${userId}`, 'PASSENGER');
          window.dispatchEvent(new Event('owa_mode_change'));
        }
        router.push('/dashboard/driver-portal');
      }
    } else {
      setActiveMode('PASSENGER');
      if (userId && typeof window !== 'undefined') {
        localStorage.setItem(`owa_active_mode_${userId}`, 'PASSENGER');
        window.dispatchEvent(new Event('owa_mode_change'));
      }
      router.push('/dashboard');
    }

    try {
      await supabase.auth.updateUser({
        data: { activeMode: mode }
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
          onComplete={() => {
            setNeedsOnboarding(false);
            fetchProfile();
          }}
          onClose={() => setNeedsOnboarding(false)}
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
