'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Settings, Shield, Bell, Key, Globe, LogOut, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '../../../lib/supabase';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [savingPassword, setSavingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [notifications, setNotifications] = useState({
    rideRequests: true,
    counterBids: true,
    walletPayouts: true,
    emailReceipts: true,
  });

  const [userEmail, setUserEmail] = useState('');

  useEffect(() => {
    async function loadSettings() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUserEmail(session.user.email || '');
        }
      } catch (e) {
        console.error('Error loading settings:', e);
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('Password must be at least 6 characters long');
      return;
    }

    setSavingPassword(true);
    setPasswordMsg('');
    setPasswordError('');

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      setPasswordMsg('Password updated successfully!');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPasswordMsg(''), 4000);
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleToggleNotif = (key: keyof typeof notifications) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }));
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
      <div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Account & App Settings</h1>
        <p className="text-slate-500 font-medium text-xs md:text-sm mt-1">
          Manage your security preferences, notification alerts, and account access.
        </p>
      </div>

      <div className="space-y-8">
        
        {/* SECTION 1: SECURITY & PASSWORD */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-xl space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Security & Password</h3>
              <p className="text-xs text-slate-400 font-medium">Account Email: {userEmail}</p>
            </div>
          </div>

          <form onSubmit={handlePasswordUpdate} className="space-y-4 max-w-md">
            
            {passwordMsg && (
              <div className="p-3 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" /> {passwordMsg}
              </div>
            )}

            {passwordError && (
              <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" /> {passwordError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">New Password</label>
              <input
                type="password"
                required
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-xs font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase">Confirm New Password</label>
              <input
                type="password"
                required
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-xs font-semibold"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition-all shadow-md flex items-center gap-2"
            >
              {savingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* SECTION 2: NOTIFICATIONS PREFERENCES */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-xl space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Notification Alerts</h3>
              <p className="text-xs text-slate-400 font-medium">Choose how you want to be notified about ride events and payouts.</p>
            </div>
          </div>

          <div className="space-y-4 max-w-xl">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <div>
                <h4 className="font-bold text-slate-800 text-xs">Live Passenger Ride Requests</h4>
                <p className="text-[11px] text-slate-400">Push notifications when new passenger requests land on the radar.</p>
              </div>
              <input
                type="checkbox"
                checked={notifications.rideRequests}
                onChange={() => handleToggleNotif('rideRequests')}
                className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <div>
                <h4 className="font-bold text-slate-800 text-xs">Counter-Offer Bids</h4>
                <p className="text-[11px] text-slate-400">Alerts when drivers send counter-offers or accept ride prices.</p>
              </div>
              <input
                type="checkbox"
                checked={notifications.counterBids}
                onChange={() => handleToggleNotif('counterBids')}
                className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <div>
                <h4 className="font-bold text-slate-800 text-xs">Wallet & Escrow Payouts</h4>
                <p className="text-[11px] text-slate-400">Instant notifications when escrow funds are released to your wallet.</p>
              </div>
              <input
                type="checkbox"
                checked={notifications.walletPayouts}
                onChange={() => handleToggleNotif('walletPayouts')}
                className="w-5 h-5 accent-blue-600 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: REGION & CURRENCY */}
        <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-100 shadow-xl space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Region & Currency</h3>
              <p className="text-xs text-slate-400 font-medium">Default location and payment currency settings.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl text-xs font-semibold">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold">Country & Region</span>
              <span className="block text-slate-800 font-bold">Nigeria (Lagos, Abuja, Port Harcourt)</span>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold">Platform Currency</span>
              <span className="block text-emerald-700 font-bold">Nigerian Naira (NGN ₦)</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
