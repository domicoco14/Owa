'use client';

import React, { useState, useEffect, useRef } from 'react';
import { User, Phone, MapPin, Calendar, CheckCircle2, Camera, UploadCloud, Save, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../../../lib/api';
import { supabase } from '../../../lib/supabase';
import Image from 'next/image';

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string>('');

  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
    dateOfBirth: '',
    gender: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    city: '',
    profilePictureUrl: '',
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchProfile = async () => {
    try {
      // Get current Supabase session
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id || '';
      setCurrentUserId(userId);

      const meta = session?.user?.user_metadata || {};
      const userCacheKey = userId ? `owa_user_profile_${userId}` : 'owa_user_profile';
      const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(userCacheKey) || localStorage.getItem('owa_user_profile') || '{}') : {};

      // 1. Try Backend API
      try {
        const data = await apiFetch('/users/me');
        if (data && (data.fullName || data.email)) {
          const profile = {
            fullName: data.fullName || meta.full_name || meta.fullName || meta.name || localCache.fullName || session?.user?.email?.split('@')[0] || '',
            phoneNumber: data.phoneNumber || meta.phoneNumber || meta.phone || meta.phone_number || localCache.phoneNumber || '',
            dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth).toISOString().split('T')[0] : (meta.dateOfBirth || meta.date_of_birth || localCache.dateOfBirth || ''),
            gender: data.gender || meta.gender || localCache.gender || '',
            emergencyContactName: data.emergencyContactName || meta.emergencyContactName || meta.emergency_contact_name || localCache.emergencyContactName || '',
            emergencyContactPhone: data.emergencyContactPhone || meta.emergencyContactPhone || meta.emergency_contact_phone || localCache.emergencyContactPhone || '',
            city: data.city || meta.city || meta.homeCity || localCache.city || '',
            profilePictureUrl: data.profilePictureUrl || meta.avatar_url || meta.profilePictureUrl || localCache.profilePictureUrl || '',
          };
          setFormData(profile);
          if (typeof window !== 'undefined' && userId) {
            localStorage.setItem(userCacheKey, JSON.stringify(profile));
          }
          setLoading(false);
          return;
        }
      } catch (err) {
        console.warn('Backend profile fetch notice, fallback to Supabase session metadata:', err);
      }

      // 2. Supabase Auth Session Metadata (Isolated per User ID with multi-key fallback)
      if (session?.user) {
        setFormData({
          fullName: meta.full_name || meta.fullName || meta.name || localCache.fullName || session.user.email || '',
          phoneNumber: meta.phoneNumber || meta.phone || meta.phone_number || localCache.phoneNumber || '',
          dateOfBirth: meta.dateOfBirth || meta.date_of_birth || localCache.dateOfBirth || '',
          gender: meta.gender || localCache.gender || '',
          emergencyContactName: meta.emergencyContactName || meta.emergency_contact_name || localCache.emergencyContactName || '',
          emergencyContactPhone: meta.emergencyContactPhone || meta.emergency_contact_phone || localCache.emergencyContactPhone || '',
          city: meta.city || meta.homeCity || localCache.city || '',
          profilePictureUrl: meta.avatar_url || meta.profilePictureUrl || localCache.profilePictureUrl || '',
        });
      }
    } catch (err) {
      console.error('Supabase profile fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Convert image and compress via Canvas to a lightweight 200x200 Data URL (~10KB)
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Image file size must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 200;
        canvas.height = 200;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minSize = Math.min(img.width, img.height);
          const startX = (img.width - minSize) / 2;
          const startY = (img.height - minSize) / 2;
          ctx.drawImage(img, startX, startY, minSize, minSize, 0, 0, 200, 200);

          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          setFormData(prev => ({ ...prev, profilePictureUrl: compressedDataUrl }));
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      // 1. Save to User-Specific Local Storage
      if (typeof window !== 'undefined' && currentUserId) {
        localStorage.setItem(`owa_user_profile_${currentUserId}`, JSON.stringify(formData));
        localStorage.setItem('owa_user_profile', JSON.stringify(formData));
      }

      // 2. Save metadata to Supabase Cloud User Metadata (User ID isolated)
      const cleanMetadata: any = {
        full_name: formData.fullName,
        fullName: formData.fullName,
        phone: formData.phoneNumber,
        phoneNumber: formData.phoneNumber,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        emergencyContactName: formData.emergencyContactName,
        emergency_contact_name: formData.emergencyContactName,
        emergencyContactPhone: formData.emergencyContactPhone,
        emergency_contact_phone: formData.emergencyContactPhone,
        city: formData.city,
        avatar_url: formData.profilePictureUrl,
        profilePictureUrl: formData.profilePictureUrl,
      };

      await supabase.auth.updateUser({ data: cleanMetadata });

      // 3. Notify Backend API
      try {
        await apiFetch('/users/onboard', {
          method: 'PATCH',
          body: JSON.stringify(formData)
        });
      } catch (err) {
        console.warn('Backend onboard notice:', err);
      }

      setSuccessMsg('Profile details & emergency contact saved successfully!');
      setTimeout(() => {
        setSuccessMsg('');
      }, 3000);

    } catch (err: any) {
      console.error('Profile update error:', err);
      setErrorMsg(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!currentUserId) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-6 font-sans">
        <div className="bg-white rounded-3xl p-10 border border-slate-100 shadow-xl shadow-slate-200/50 space-y-4">
          <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
            <User className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Session Expired</h2>
          <p className="text-slate-500 text-sm font-medium">Please log in to view and manage your profile details.</p>
          <a href="/auth" className="inline-block px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-blue-600/20 transition-all">
            Log In to Ówà
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10 font-sans">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">My Profile</h1>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
        
        {/* Profile Header Background */}
        <div className="h-48 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
          <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]" />
        </div>

        <form onSubmit={handleSubmit} className="px-8 pb-10">
          
          {/* Avatar Section */}
          <div className="relative -mt-24 mb-8 flex justify-center md:justify-start">
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              <div className="w-40 h-40 rounded-full border-8 border-white bg-slate-100 overflow-hidden shadow-xl relative">
                {formData.profilePictureUrl ? (
                  <Image 
                    src={formData.profilePictureUrl} 
                    alt="Profile" 
                    fill 
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                    <User className="w-16 h-16" />
                  </div>
                )}
                
                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-slate-900/40 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="w-8 h-8 text-white mb-1" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Change Photo</span>
                </div>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                accept="image/*" 
                className="hidden" 
              />
            </div>
          </div>

          {/* Form Alerts */}
          {successMsg && (
            <div className="mb-6 p-4 bg-emerald-50 text-emerald-700 rounded-2xl flex items-center gap-3 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" /> {successMsg}
            </div>
          )}
          {errorMsg && (
            <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-2xl font-bold text-sm">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Personal Details */}
            <div className="space-y-6">
              <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-2">Personal Details</h3>
              
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="text"
                    name="fullName"
                    required
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:bg-white outline-none transition-all font-bold text-slate-900 text-sm placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="tel"
                    name="phoneNumber"
                    required
                    placeholder="e.g. 09039725859"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:bg-white outline-none transition-all font-bold text-slate-900 text-sm placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Home City / Area</label>
                <div className="relative">
                  <MapPin className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="text"
                    name="city"
                    placeholder="e.g. Yaba, Lagos"
                    value={formData.city}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:bg-white outline-none transition-all font-bold text-slate-900 text-sm placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full px-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:bg-white outline-none transition-all font-bold text-slate-900 text-sm"
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Date of Birth</label>
                <div className="relative">
                  <Calendar className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="date"
                    name="dateOfBirth"
                    value={formData.dateOfBirth}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:bg-white outline-none transition-all font-bold text-slate-900 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="space-y-6">
              <h3 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-2">Emergency Contact</h3>
              
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Contact Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="text"
                    name="emergencyContactName"
                    placeholder="e.g. Olajire Akinsola"
                    value={formData.emergencyContactName}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:bg-white outline-none transition-all font-bold text-slate-900 text-sm placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Contact Phone</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
                  <input
                    type="tel"
                    name="emergencyContactPhone"
                    placeholder="e.g. 08054882508"
                    value={formData.emergencyContactPhone}
                    onChange={handleChange}
                    className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-600 focus:bg-white outline-none transition-all font-bold text-slate-900 text-sm placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>
              </div>
              
              <div className="mt-8 p-6 bg-blue-50 rounded-2xl border border-blue-100/50">
                <ShieldCheck className="w-8 h-8 text-blue-600 mb-3" />
                <h4 className="font-bold text-slate-900 mb-1 text-sm">Why do we need this?</h4>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Your safety is our top priority. We only contact your emergency contact in the highly unlikely event of a critical issue during a ride.
                </p>
              </div>
            </div>
            
          </div>

          <div className="mt-10 pt-6 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-[0_10px_30px_rgba(37,99,235,0.2)] hover:shadow-[0_15px_40px_rgba(37,99,235,0.3)] transition-all flex items-center gap-2"
            >
              {saving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" /> Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
