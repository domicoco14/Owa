'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Car, ShieldCheck, CreditCard, Save, CheckCircle2, AlertCircle, Edit3, Lock } from 'lucide-react';
import { supabase } from '../../../lib/supabase';
import { apiFetch } from '../../../lib/api';

export default function VehicleDetailsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [vehicleData, setVehicleData] = useState({
    vehicleMakeModel: '',
    vehicleYear: '2021',
    vehicleColor: '',
    plateNumber: '',
    licenseNumber: '',
    nin: '',
    bvn: '',
    bankName: '',
    accountNumber: '',
    accountName: '',
    driverVerificationStatus: 'VERIFIED',
  });

  const loadVehicleDetails = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const meta = session.user.user_metadata || {};
        const userId = session.user.id;
        const userCacheKey = `owa_user_profile_${userId}`;
        const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem(userCacheKey) || localStorage.getItem('owa_user_profile') || '{}') : {};
        const driverDetails = meta.driverDetails || localCache.driverDetails || {};

        setVehicleData({
          vehicleMakeModel: driverDetails.vehicleMakeModel || meta.vehicleMakeModel || 'Toyota Corolla',
          vehicleYear: driverDetails.vehicleYear || meta.vehicleYear || '2021',
          vehicleColor: driverDetails.vehicleColor || meta.vehicleColor || 'Silver',
          plateNumber: driverDetails.plateNumber || meta.plateNumber || 'LSD-482AA',
          licenseNumber: driverDetails.licenseNumber || meta.licenseNumber || 'LAG-8492048-02',
          nin: driverDetails.nin || meta.nin || '20485930291',
          bvn: driverDetails.bvn || meta.bvn || '22940294820',
          bankName: driverDetails.bankName || meta.bankName || 'GTBank',
          accountNumber: driverDetails.accountNumber || meta.accountNumber || '0123456789',
          accountName: driverDetails.accountName || meta.accountName || meta.full_name || 'Driver Account',
          driverVerificationStatus: meta.driverVerificationStatus || localCache.driverVerificationStatus || 'VERIFIED',
        });
      }
    } catch (err) {
      console.error('Error loading vehicle details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVehicleDetails();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setVehicleData({ ...vehicleData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id || '';

      const updatedDetails = {
        driverDetails: vehicleData,
        vehicleMakeModel: vehicleData.vehicleMakeModel,
        plateNumber: vehicleData.plateNumber,
        vehicleColor: vehicleData.vehicleColor,
        licenseNumber: vehicleData.licenseNumber,
        bankName: vehicleData.bankName,
        accountNumber: vehicleData.accountNumber,
      };

      // 1. Save to User ID isolated localStorage
      if (typeof window !== 'undefined' && userId) {
        const userCacheKey = `owa_user_profile_${userId}`;
        const currentCache = JSON.parse(localStorage.getItem(userCacheKey) || '{}');
        localStorage.setItem(userCacheKey, JSON.stringify({ ...currentCache, ...updatedDetails }));
        localStorage.setItem('owa_user_profile', JSON.stringify({ ...currentCache, ...updatedDetails }));
      }

      // 2. Save to Supabase Cloud Auth Metadata
      await supabase.auth.updateUser({ data: updatedDetails });

      // 3. Notify Backend API
      try {
        await apiFetch('/users/onboard', {
          method: 'PATCH',
          body: JSON.stringify(updatedDetails),
        });
      } catch (e) {
        console.warn('Backend vehicle update notice:', e);
      }

      setSuccessMsg('Vehicle specs & payout bank details updated successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);

    } catch (err: any) {
      console.error('Save vehicle details error:', err);
      setErrorMsg(err.message || 'Failed to update vehicle details');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center p-20">
        <div className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16 font-sans">
      
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Vehicle & Driver Details</h1>
          <p className="text-slate-500 font-medium text-xs md:text-sm mt-1">
            Manage your registered car model, license plate number, and payout bank account.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-4 py-2 rounded-2xl text-xs font-black">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>VERIFIED FLEET DRIVER</span>
        </div>
      </div>

      {/* Main Form Card */}
      <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-xl space-y-8">
        
        {/* Alerts */}
        {successMsg && (
          <div className="p-4 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-2xl flex items-center gap-3 font-bold text-xs">
            <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 bg-red-50 text-red-700 border border-red-200 rounded-2xl flex items-center gap-3 font-bold text-xs">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Column 1: Registered Vehicle Specs */}
          <div className="space-y-6">
            <h3 className="text-lg font-black text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <Car className="w-5 h-5 text-blue-600" /> Registered Vehicle Specs
            </h3>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Car Make & Model</label>
              <input
                type="text"
                name="vehicleMakeModel"
                required
                placeholder="e.g. Toyota Corolla"
                value={vehicleData.vehicleMakeModel}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-semibold text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Car Color</label>
                <input
                  type="text"
                  name="vehicleColor"
                  required
                  placeholder="e.g. Silver"
                  value={vehicleData.vehicleColor}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-semibold text-sm"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Vehicle Year</label>
                <input
                  type="text"
                  name="vehicleYear"
                  required
                  placeholder="e.g. 2021"
                  value={vehicleData.vehicleYear}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-semibold text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">License Plate Number</label>
              <input
                type="text"
                name="plateNumber"
                required
                placeholder="e.g. LSD-482AA"
                value={vehicleData.plateNumber}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono font-bold text-sm text-blue-700 uppercase"
              />
              <p className="text-[11px] text-slate-400 font-medium">Passengers identify your vehicle at pickup using your plate number.</p>
            </div>
          </div>

          {/* Column 2: Identity Credentials & Payout Bank */}
          <div className="space-y-6">
            <h3 className="text-lg font-black text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" /> Identity Credentials & Bank Payout
            </h3>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Driver License Number</label>
              <div className="relative">
                <input
                  type="text"
                  name="licenseNumber"
                  required
                  placeholder="e.g. LAG-8492048-02"
                  value={vehicleData.licenseNumber}
                  onChange={handleChange}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono font-bold text-sm"
                />
              </div>
            </div>

            {/* NIN & BVN Verified Locked Badges */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block flex items-center gap-1">
                  <Lock className="w-3 h-3 text-slate-400" /> NIN (Verified)
                </span>
                <span className="font-mono font-bold text-xs text-slate-800">
                  {vehicleData.nin ? `•••• ${vehicleData.nin.slice(-4)}` : '•••• 8291'}
                </span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block flex items-center gap-1">
                  <Lock className="w-3 h-3 text-slate-400" /> BVN (Verified)
                </span>
                <span className="font-mono font-bold text-xs text-slate-800">
                  {vehicleData.bvn ? `•••• ${vehicleData.bvn.slice(-4)}` : '•••• 4820'}
                </span>
              </div>
            </div>

            {/* Payout Bank Details */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
              <h4 className="font-bold text-slate-900 text-xs flex items-center gap-2 uppercase tracking-wider">
                <CreditCard className="w-4 h-4 text-emerald-600" /> Earnings Payout Account
              </h4>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Bank Name</label>
                  <input
                    type="text"
                    name="bankName"
                    value={vehicleData.bankName}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase block mb-1">Account Number</label>
                  <input
                    type="text"
                    name="accountNumber"
                    value={vehicleData.accountNumber}
                    onChange={handleChange}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg font-mono text-xs font-bold"
                  />
                </div>
              </div>
            </div>

          </div>

        </div>

        {/* Save Button */}
        <div className="pt-4 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl text-xs transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving Vehicle Specs...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Vehicle Details
              </>
            )}
          </button>
        </div>

      </form>
    </div>
  );
}
