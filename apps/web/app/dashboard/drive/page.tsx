'use client';

import React, { useState, useEffect } from 'react';
import { DriverRadarDashboard } from '../../../components/DriverRadarDashboard';
import { supabase } from '../../../lib/supabase';
import { apiFetch } from '../../../lib/api';

export default function DrivePage() {
  const [userProfile, setUserProfile] = useState<any>(null);

  useEffect(() => {
    async function loadUser() {
      try {
        const data = await apiFetch('/users/me');
        if (data) {
          setUserProfile(data);
          return;
        }
      } catch (e) {
        console.warn('Backend load error in drive page:', e);
      }

      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const meta = session.user.user_metadata || {};
          const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('owa_user_profile') || '{}') : {};
          setUserProfile({
            fullName: meta.full_name || meta.fullName || localCache.fullName || null,
            email: session.user.email,
            driverDetails: meta.driverDetails || localCache.driverDetails,
          });
        }
      } catch (err) {
        console.error('Session load error in drive page:', err);
      }
    }
    loadUser();
  }, []);

  return <DriverRadarDashboard userProfile={userProfile} />;
}
