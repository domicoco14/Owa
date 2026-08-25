'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Calendar, MapPin, Phone, UploadCloud, ShieldCheck, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { supabase } from '../lib/supabase';

interface OnboardingProps {
  user: any;
  onComplete: () => void;
  onClose?: () => void;
}

export default function SecurityOnboardingModal({ user, onComplete, onClose }: OnboardingProps) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [formData, setFormData] = useState({
    fullName: user?.fullName || user?.full_name || '',
    phoneNumber: user?.phoneNumber || user?.phone || '',
    dateOfBirth: user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '',
    gender: user?.gender || '',
    emergencyContactName: user?.emergencyContactName || '',
    emergencyContactPhone: user?.emergencyContactPhone || '',
    city: user?.city || '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      // 1. Try legacy API endpoint if backend exists
      await apiFetch('/users/onboard', {
        method: 'PATCH',
        body: JSON.stringify(formData)
      }).catch(() => null);

      // 2. Direct Supabase user_metadata & localStorage persistence
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (currentUser) {
        const userCacheKey = `owa_user_profile_${currentUser.id}`;
        const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(userCacheKey) || '{}') : {};
        const updatedCache = { ...localCache, ...formData };
        if (typeof window !== 'undefined') {
          localStorage.setItem(userCacheKey, JSON.stringify(updatedCache));
        }

        await supabase.auth.updateUser({
          data: {
            fullName: formData.fullName,
            full_name: formData.fullName,
            phoneNumber: formData.phoneNumber,
            phone: formData.phoneNumber,
            dateOfBirth: formData.dateOfBirth,
            gender: formData.gender,
            city: formData.city,
            emergencyContactName: formData.emergencyContactName,
            emergencyContactPhone: formData.emergencyContactPhone,
          }
        });
      }

      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('owa_emergency_dismissed');
      }

      onComplete();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to save safety profile');
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('owa_emergency_dismissed', 'true');
    }
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, type: 'spring' }}
        className="w-full max-w-2xl bg-white rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] relative"
      >
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-8 text-white relative">
          {onClose && (
            <button 
              type="button"
              onClick={handleDismiss}
              className="absolute top-6 right-6 p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors z-10"
              title="Remind Me Later"
            >
              <X className="w-6 h-6" />
            </button>
          )}
          <ShieldCheck className="absolute top-8 right-16 h-16 w-16 opacity-20" />
          <h2 className="text-3xl font-black mb-2">Emergency Contact Needed</h2>
          <p className="text-blue-100 font-medium max-w-md">
            At Ówà, your safety is our top priority. Please provide your emergency contact details so we can reach your trusted contact if needed.
          </p>
        </div>

        <div className="p-8 overflow-y-auto custom-scrollbar">
          {errorMsg && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl border border-red-100 text-sm font-semibold">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Emergency Contact Name */}
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Emergency Contact Name *</label>
                <div className="relative">
                  <User className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="text"
                    name="emergencyContactName"
                    required
                    value={formData.emergencyContactName}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                    placeholder="e.g. Olajire Akinsola (Father / Spouse / Kin)"
                  />
                </div>
              </div>

              {/* Emergency Contact Phone */}
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Emergency Contact Phone Number *</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="tel"
                    name="emergencyContactPhone"
                    required
                    value={formData.emergencyContactPhone}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                    placeholder="e.g. +234 805 488 2508"
                  />
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Your Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="text"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                    placeholder="John Doe"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Your Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="tel"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all"
                    placeholder="+234 800 000 0000"
                  />
                </div>
              </div>

            </div>

            <div className="pt-4 flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-600/20 transition-all text-sm"
              >
                {loading ? 'Saving Contact...' : 'Save Emergency Contact'}
              </button>
              {onClose && (
                <button
                  type="button"
                  onClick={handleDismiss}
                  className="px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all text-sm"
                >
                  Remind Me Later
                </button>
              )}
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
