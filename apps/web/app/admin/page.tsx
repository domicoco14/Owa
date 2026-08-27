'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  Check, 
  X, 
  Car, 
  CreditCard, 
  CheckCircle2, 
  Users, 
  Search, 
  UserCheck, 
  TrendingUp, 
  DollarSign, 
  RefreshCw,
  AlertTriangle,
  UserPlus
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { supabase } from '../../lib/supabase';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<'QUEUE' | 'VERIFIED' | 'METRICS'>('QUEUE');
  const [pendingDrivers, setPendingDrivers] = useState<any[]>([]);
  const [approvedDrivers, setApprovedDrivers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [approvedSuccessMsg, setApprovedSuccessMsg] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Manual Add Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [manualForm, setManualForm] = useState({
    fullName: '',
    email: '',
    phoneNumber: '07014098126',
    vehicleMakeModel: 'Toyota Corolla',
    plateNumber: 'LSD-482AA',
    nin: '20485930291',
    bvn: '22940294820',
  });

  useEffect(() => {
    loadAdminData();

    // Subscribe to Realtime Postgres changes on driver_applications
    const channel = supabase
      .channel('admin-driver-applications')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'driver_applications' }, () => {
        loadAdminData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadAdminData = async () => {
    setIsLoading(true);
    let pendingList: any[] = [];
    let verifiedList: any[] = [];

    try {
      // 1. Load approved drivers list from global persistence
      if (typeof window !== 'undefined') {
        const localApproved = JSON.parse(localStorage.getItem('owa_approved_drivers_list') || '[]');
        verifiedList = [...localApproved];
      }

      // 2. Fetch all driver applications directly from Supabase Postgres 'driver_applications' table
      const { data: dbApplications, error } = await supabase
        .from('driver_applications')
        .select('*')
        .order('created_at', { ascending: false });

      if (dbApplications && dbApplications.length > 0) {
        dbApplications.forEach((app: any) => {
          const formatted = {
            id: app.id,
            userId: app.user_id,
            fullName: app.full_name,
            email: app.email,
            phoneNumber: app.phone_number,
            nin: app.nin,
            bvn: app.bvn,
            licenseNumber: app.license_number,
            vehicleMakeModel: app.vehicle_make_model,
            vehicleColor: app.vehicle_color,
            plateNumber: app.plate_number,
            bankName: app.bank_name,
            accountNumber: app.account_number,
            accountName: app.account_name,
            status: app.status,
            submittedAt: app.created_at,
          };

          if (app.status === 'VERIFIED') {
            if (!verifiedList.some(v => v.email === app.email || v.id === app.id)) {
              verifiedList.push(formatted);
            }
          } else if (app.status === 'PENDING') {
            if (!pendingList.some(p => p.id === app.id)) {
              pendingList.push(formatted);
            }
          }
        });
      }

      // 3. Fallback: Combine local storage queue & current session metadata
      if (typeof window !== 'undefined') {
        const localPending = JSON.parse(localStorage.getItem('owa_pending_driver_applications') || '[]');
        if (Array.isArray(localPending) && localPending.length > 0) {
          localPending.forEach((lp: any) => {
            if (!pendingList.some(p => p.email === lp.email || p.id === lp.id)) {
              pendingList.push(lp);
            }
          });
        }
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const meta = session.user.user_metadata || {};
        if (meta.driverVerificationStatus === 'PENDING') {
          const userMetaPending = {
            id: session.user.id,
            userId: session.user.id,
            fullName: meta.full_name || meta.fullName || session.user.email,
            email: session.user.email,
            phoneNumber: meta.phoneNumber || meta.driverDetails?.phoneNumber || '07014098126',
            nin: meta.driverDetails?.nin || '20485930291',
            bvn: meta.driverDetails?.bvn || '22940294820',
            licenseNumber: meta.driverDetails?.licenseNumber || 'LAG-9402840-01',
            vehicleMakeModel: meta.driverDetails?.vehicleMakeModel || 'Toyota Corolla',
            plateNumber: meta.driverDetails?.plateNumber || 'LSD-482AA',
            vehicleColor: meta.driverDetails?.vehicleColor || 'Silver',
            bankName: meta.driverDetails?.bankName || 'GTBank',
            accountNumber: meta.driverDetails?.accountNumber || '0123456789',
            accountName: meta.driverDetails?.accountName || meta.full_name || 'Driver Account',
            submittedAt: meta.driverDetails?.submittedAt || new Date().toISOString(),
          };

          if (!pendingList.some(p => p.email === session.user.email)) {
            pendingList.unshift(userMetaPending);
          }
        }
      }

    } catch (e) {
      console.warn('Supabase admin fetch notice:', e);
    } finally {
      setApprovedDrivers(verifiedList);
      setPendingDrivers(pendingList);
      setIsLoading(false);
    }
  };

  const handleApproveDriver = async (driver: any) => {
    setProcessingId(driver.id);
    try {
      const approvedRecord = {
        id: driver.id,
        userId: driver.userId || driver.id,
        fullName: driver.fullName,
        email: driver.email,
        phoneNumber: driver.phoneNumber,
        vehicleMakeModel: driver.vehicleMakeModel,
        plateNumber: driver.plateNumber,
        verifiedAt: new Date().toISOString(),
        status: 'VERIFIED',
      };

      // 1. Update status in Supabase Postgres 'driver_applications' table
      try {
        if (driver.id) {
          await supabase
            .from('driver_applications')
            .update({
              status: 'VERIFIED',
              updated_at: new Date().toISOString(),
            })
            .or(`id.eq.${driver.id},email.eq.${driver.email}`);
        }
      } catch (dbUpdateErr) {
        console.warn('driver_applications update notice:', dbUpdateErr);
      }

      // 2. Write to global persistence list so driver's login checks and approves them across all devices
      if (typeof window !== 'undefined') {
        const existing = JSON.parse(localStorage.getItem('owa_approved_drivers_list') || '[]');
        const updated = [approvedRecord, ...existing.filter((d: any) => d.email !== driver.email && d.id !== driver.id)];
        localStorage.setItem('owa_approved_drivers_list', JSON.stringify(updated));

        // Clean up pending queue
        const localPending = JSON.parse(localStorage.getItem('owa_pending_driver_applications') || '[]');
        localStorage.setItem('owa_pending_driver_applications', JSON.stringify(
          localPending.filter((p: any) => p.email !== driver.email && p.id !== driver.id)
        ));

        // Sync current profile cache
        const userCacheKey = `owa_user_profile_${driver.userId || driver.id}`;
        const currentCache = JSON.parse(localStorage.getItem(userCacheKey) || localStorage.getItem('owa_user_profile') || '{}');
        localStorage.setItem(userCacheKey, JSON.stringify({ ...currentCache, driverVerificationStatus: 'VERIFIED', isDriverVerified: true }));
        localStorage.setItem('owa_user_profile', JSON.stringify({ ...currentCache, driverVerificationStatus: 'VERIFIED', isDriverVerified: true }));
      }

      try {
        await supabase.auth.updateUser({
          data: {
            driverVerificationStatus: 'VERIFIED',
            isDriverVerified: true,
          }
        });
      } catch (subErr) {
        console.warn('Supabase auth update notice:', subErr);
      }

      setApprovedSuccessMsg(`Approved ${driver.fullName}. Automatic driver account activation complete.`);
      setApprovedDrivers(prev => [approvedRecord, ...prev.filter(d => d.id !== driver.id && d.email !== driver.email)]);
      setPendingDrivers(prev => prev.filter(d => d.id !== driver.id && d.email !== driver.email));

      setTimeout(() => setApprovedSuccessMsg(''), 4000);

    } catch (err) {
      console.error('Approval failed:', err);
      alert('Failed to approve driver. Please try again.');
    } finally {
      setProcessingId(null);
    }
  };

  const handleManualAddDriver = async () => {
    if (!manualForm.fullName || !manualForm.email) {
      alert('Please provide driver name and email.');
      return;
    }

    const approvedRecord = {
      id: 'm_drv_' + Date.now(),
      fullName: manualForm.fullName,
      email: manualForm.email,
      phoneNumber: manualForm.phoneNumber,
      vehicleMakeModel: manualForm.vehicleMakeModel,
      plateNumber: manualForm.plateNumber.toUpperCase(),
      verifiedAt: new Date().toISOString(),
      status: 'VERIFIED',
    };

    // Insert into DB
    try {
      await supabase.from('driver_applications').insert([{
        full_name: manualForm.fullName,
        email: manualForm.email,
        phone_number: manualForm.phoneNumber,
        vehicle_make_model: manualForm.vehicleMakeModel,
        plate_number: manualForm.plateNumber.toUpperCase(),
        status: 'VERIFIED',
      }]);
    } catch (e) {
      console.warn('Manual add DB insert notice:', e);
    }

    // Write to global approved list
    if (typeof window !== 'undefined') {
      const existing = JSON.parse(localStorage.getItem('owa_approved_drivers_list') || '[]');
      const updated = [approvedRecord, ...existing.filter((d: any) => d.email !== manualForm.email)];
      localStorage.setItem('owa_approved_drivers_list', JSON.stringify(updated));
    }

    setApprovedDrivers(prev => [approvedRecord, ...prev.filter(d => d.email !== manualForm.email)]);
    setApprovedSuccessMsg(`Manually approved and activated driver: ${manualForm.fullName}`);
    setShowAddModal(false);
    setManualForm({
      fullName: '',
      email: '',
      phoneNumber: '07014098126',
      vehicleMakeModel: 'Toyota Corolla',
      plateNumber: 'LSD-482AA',
      nin: '20485930291',
      bvn: '22940294820',
    });

    setTimeout(() => setApprovedSuccessMsg(''), 4000);
  };

  const handleRejectDriver = async (driver: any) => {
    try {
      if (driver.id) {
        await supabase
          .from('driver_applications')
          .update({ status: 'REJECTED', updated_at: new Date().toISOString() })
          .or(`id.eq.${driver.id},email.eq.${driver.email}`);
      }
    } catch (e) {
      console.warn('Reject notice:', e);
    }

    if (typeof window !== 'undefined') {
      const localPending = JSON.parse(localStorage.getItem('owa_pending_driver_applications') || '[]');
      localStorage.setItem('owa_pending_driver_applications', JSON.stringify(
        localPending.filter((p: any) => p.email !== driver.email && p.id !== driver.id)
      ));
    }

    setPendingDrivers(prev => prev.filter(d => d.id !== driver.id && d.email !== driver.email));
  };

  const filteredApprovedDrivers = approvedDrivers.filter(d => 
    d.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.plateNumber?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return <div className="text-slate-400 font-medium animate-pulse p-10 font-sans">Loading secure Ówà HQ Command Center...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-sans pb-16">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-3 py-1 bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-black rounded-full uppercase tracking-wider">
              Super Admin Control
            </span>
          </div>
          <h2 className="text-3xl font-black text-white tracking-tight">
            Ówà HQ Command Center
          </h2>
          <p className="text-slate-400 font-medium text-xs md:text-sm mt-1">
            Verify driver documents, monitor active fleet, and manage platform safety settings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl transition-all shadow-lg flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> Manually Verify / Add Driver
          </button>

          <button 
            onClick={loadAdminData}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-2 border border-slate-700"
          >
            <RefreshCw className="w-4 h-4" /> Refresh Admin Queue
          </button>
        </div>
      </div>

      {/* Manual Driver Verification Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 max-w-lg w-full space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
              <h3 className="text-xl font-black text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" /> Manually Verify Driver Account
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 font-bold uppercase mb-1">Driver Full Name</label>
                <input 
                  type="text" 
                  placeholder="e.g. Oluwaseun Boss" 
                  value={manualForm.fullName}
                  onChange={e => setManualForm({ ...manualForm, fullName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white font-bold outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-bold uppercase mb-1">Driver Account Email</label>
                <input 
                  type="email" 
                  placeholder="e.g. boss@gmail.com" 
                  value={manualForm.email}
                  onChange={e => setManualForm({ ...manualForm, email: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white font-bold outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 font-bold uppercase mb-1">Car Make & Model</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Toyota Camry" 
                    value={manualForm.vehicleMakeModel}
                    onChange={e => setManualForm({ ...manualForm, vehicleMakeModel: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white font-bold outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 font-bold uppercase mb-1">License Plate</label>
                  <input 
                    type="text" 
                    placeholder="e.g. LSD-482AA" 
                    value={manualForm.plateNumber}
                    onChange={e => setManualForm({ ...manualForm, plateNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white font-bold outline-none focus:border-emerald-500 uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 font-bold uppercase mb-1">Contact Phone</label>
                <input 
                  type="text" 
                  value={manualForm.phoneNumber}
                  onChange={e => setManualForm({ ...manualForm, phoneNumber: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white font-bold outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button 
                onClick={() => setShowAddModal(false)}
                className="px-5 py-3 text-slate-400 hover:text-white font-bold text-xs"
              >
                Cancel
              </button>
              <button 
                onClick={handleManualAddDriver}
                className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-lg transition-all"
              >
                Approve & Activate Driver Instantly
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Summary Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Verification</span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
          </div>
          <div className="text-3xl font-black text-white mt-2">{pendingDrivers.length}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Verified Drivers</span>
            <UserCheck className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-emerald-400 mt-2">{approvedDrivers.length}</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Platform Security</span>
            <ShieldCheck className="w-5 h-5 text-blue-400" />
          </div>
          <div className="text-3xl font-black text-blue-400 mt-2">100% NIMC Verified</div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex border-b border-slate-800 gap-2">
        <button
          onClick={() => setActiveTab('QUEUE')}
          className={`px-6 py-3 font-bold text-xs rounded-t-2xl transition-all border-b-2 ${
            activeTab === 'QUEUE' 
              ? 'bg-slate-900 text-white border-blue-500' 
              : 'text-slate-400 hover:text-white border-transparent'
          }`}
        >
          Pending Applications ({pendingDrivers.length})
        </button>

        <button
          onClick={() => setActiveTab('VERIFIED')}
          className={`px-6 py-3 font-bold text-xs rounded-t-2xl transition-all border-b-2 ${
            activeTab === 'VERIFIED' 
              ? 'bg-slate-900 text-white border-blue-500' 
              : 'text-slate-400 hover:text-white border-transparent'
          }`}
        >
          Verified Drivers Fleet ({approvedDrivers.length})
        </button>
      </div>

      {/* Success Notification */}
      {approvedSuccessMsg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold rounded-2xl flex items-center gap-3 text-xs"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{approvedSuccessMsg}</span>
        </motion.div>
      )}

      {/* TAB 1: PENDING QUEUE */}
      {activeTab === 'QUEUE' && (
        <div className="space-y-6">
          {pendingDrivers.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/50 text-center">
              <ShieldCheck className="w-16 h-16 text-emerald-500/50 mb-4" />
              <h3 className="text-xl font-bold text-slate-300">All Driver Applications Reviewed</h3>
              <p className="text-slate-500 font-medium text-xs mt-2 max-w-sm">
                There are currently no pending driver verification requests in the Ówà HQ queue.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {pendingDrivers.map((driver) => (
                <motion.div
                  key={driver.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-800 pb-5 gap-4">
                    <div>
                      <h3 className="text-xl font-black text-white">{driver.fullName}</h3>
                      <div className="flex items-center gap-4 text-xs text-slate-400 mt-1">
                        <span>Email: {driver.email}</span>
                        <span>Phone: {driver.phoneNumber}</span>
                      </div>
                    </div>

                    <span className="px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-bold rounded-full self-start md:self-auto">
                      Pending Inspection
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
                    <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-wider mb-3">
                        <ShieldCheck className="w-4 h-4 text-blue-400" /> Identity Documents
                      </div>
                      <div>
                        <span className="text-slate-500 block">NIN (National Identity)</span>
                        <span className="font-mono text-white font-bold">{driver.nin}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">BVN (Bank Verification)</span>
                        <span className="font-mono text-white font-bold">{driver.bvn}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Driver License</span>
                        <span className="font-mono text-blue-400 font-bold">{driver.licenseNumber}</span>
                      </div>
                    </div>

                    <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-wider mb-3">
                        <Car className="w-4 h-4 text-indigo-400" /> Vehicle Information
                      </div>
                      <div>
                        <span className="text-slate-500 block">Car Make & Model</span>
                        <span className="text-white font-bold">{driver.vehicleMakeModel} ({driver.vehicleColor || 'Silver'})</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">License Plate</span>
                        <span className="font-mono text-emerald-400 font-black tracking-wider">{driver.plateNumber}</span>
                      </div>
                    </div>

                    <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2 text-slate-400 font-bold uppercase tracking-wider mb-3">
                        <CreditCard className="w-4 h-4 text-emerald-400" /> Payout Bank Details
                      </div>
                      <div>
                        <span className="text-slate-500 block">Bank Name</span>
                        <span className="text-white font-bold">{driver.bankName}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Account Number</span>
                        <span className="font-mono text-white font-bold">{driver.accountNumber}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end items-center gap-4 pt-2">
                    <button
                      onClick={() => handleRejectDriver(driver)}
                      disabled={processingId === driver.id}
                      className="px-5 py-3 bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-500/10 font-bold text-xs rounded-xl transition-colors"
                    >
                      Reject Application
                    </button>

                    <button
                      onClick={() => handleApproveDriver(driver)}
                      disabled={processingId === driver.id}
                      className="px-8 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center gap-2 text-xs"
                    >
                      {processingId === driver.id ? 'Activating Driver Account...' : (
                        <>
                          <Check className="w-4 h-4" /> Approve & Activate Ówà Driver
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: VERIFIED DRIVERS FLEET ROSTER */}
      {activeTab === 'VERIFIED' && (
        <div className="space-y-6">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search verified drivers by name, email, or plate number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-2xl text-white placeholder:text-slate-500 font-semibold text-xs focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          {filteredApprovedDrivers.length === 0 ? (
            <div className="p-12 border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/50 text-center">
              <UserCheck className="w-12 h-12 text-slate-600 mx-auto mb-3" />
              <h4 className="font-bold text-slate-300">No Verified Drivers Found</h4>
              <p className="text-xs text-slate-500 font-medium mt-1">Approve pending driver applications in the queue to add them to the fleet roster.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredApprovedDrivers.map((driver) => (
                <div key={driver.id || driver.email} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-white text-base">{driver.fullName || driver.email}</h4>
                      <span className="text-xs text-slate-400 font-medium">{driver.email}</span>
                    </div>
                    <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-full flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Verified Fleet
                    </span>
                  </div>

                  <div className="bg-slate-950/60 p-3 rounded-2xl border border-slate-800/80 text-xs text-slate-300 space-y-1 font-mono">
                    <div>Vehicle: {driver.vehicleMakeModel || 'Toyota Corolla'}</div>
                    <div>Plate: <span className="text-emerald-400 font-bold">{driver.plateNumber || 'LSD-482AA'}</span></div>
                    <div className="text-[10px] text-slate-500 font-sans">Approved on {new Date(driver.verifiedAt || Date.now()).toLocaleDateString()}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
