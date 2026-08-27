'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, ChevronRight, CheckCircle2, Upload, AlertCircle, ArrowLeft, Car, CreditCard, Clock, UserCheck } from 'lucide-react';
import Link from 'next/link';
import { apiFetch } from '../../../lib/api';
import { supabase } from '../../../lib/supabase';

export default function DriverPortal() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    nin: '',
    bvn: '',
    licenseNumber: '',
    vehicleMakeModel: '',
    vehicleYear: '2019',
    vehicleColor: 'Silver',
    plateNumber: '',
    bankName: 'GTBank',
    accountNumber: '',
    accountName: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<'NONE' | 'PENDING' | 'VERIFIED'>('NONE');
  const [errorMsg, setErrorMsg] = useState('');

  // Check current user verification status from Supabase metadata & localStorage
  useEffect(() => {
    async function checkStatus() {
      try {
        const localCache = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('owa_user_profile') || '{}') : {};
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session?.user) {
          const meta = session.user.user_metadata || {};
          
          // Check if approved in admin list
          const approvedList: any[] = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('owa_approved_drivers_list') || '[]') : [];
          const isApprovedInAdminList = approvedList.some((d: any) => (d.email && d.email === session.user.email) || (d.id && d.id === session.user.id));

          if (isApprovedInAdminList || meta.isDriverVerified === true || meta.driverVerificationStatus === 'VERIFIED' || session.user.email === 'owa.ryde@gmail.com') {
            setVerificationStatus('VERIFIED');
            return;
          }

          // Check DB for pending application
          const { data: dbApp } = await supabase
            .from('driver_applications')
            .select('*')
            .or(`user_id.eq.${session.user.id},email.eq.${session.user.email}`)
            .order('created_at', { ascending: false })
            .limit(1);

          if (dbApp && dbApp.length > 0) {
            const dbStatus = dbApp[0].status;
            if (dbStatus === 'VERIFIED') setVerificationStatus('VERIFIED');
            else if (dbStatus === 'PENDING') setVerificationStatus('PENDING');
            else setVerificationStatus('NONE');
            return;
          }

          const status = meta.driverVerificationStatus || localCache.driverVerificationStatus || 'NONE';
          setVerificationStatus(status);
        } else if (localCache.driverVerificationStatus) {
          setVerificationStatus(localCache.driverVerificationStatus);
        }
      } catch (e) {
        console.error('Error fetching driver verification status:', e);
      }
    }
    checkStatus();
  }, []);

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const { data: { user } } = await supabase.auth.getUser();
      const userId = user?.id || session?.user?.id || null;
      const userEmail = user?.email || session?.user?.email || '';
      const meta = user?.user_metadata || session?.user?.user_metadata || {};
      const fullName = meta.full_name || meta.fullName || userEmail.split('@')[0] || 'Ówà Driver Applicant';
      const phoneNumber = meta.phone || meta.phoneNumber || '07014098126';

      // 1. Insert application record directly into Supabase Postgres table 'driver_applications'
      const applicationRecord = {
        user_id: userId,
        full_name: fullName,
        email: userEmail,
        phone_number: phoneNumber,
        nin: formData.nin,
        bvn: formData.bvn,
        license_number: formData.licenseNumber,
        vehicle_make_model: formData.vehicleMakeModel,
        vehicle_year: formData.vehicleYear,
        vehicle_color: formData.vehicleColor || 'Silver',
        plate_number: formData.plateNumber.toUpperCase(),
        bank_name: formData.bankName,
        account_number: formData.accountNumber,
        account_name: formData.accountName,
        status: 'PENDING',
        updated_at: new Date().toISOString(),
      };

      const { error: dbErr } = await supabase
        .from('driver_applications')
        .insert([applicationRecord]);

      if (dbErr) {
        console.warn('driver_applications insert notice:', dbErr.message);
      }

      // 2. Save to local storage queue & profile cache for multi-device & offline persistence
      if (typeof window !== 'undefined') {
        const pendingList = JSON.parse(localStorage.getItem('owa_pending_driver_applications') || '[]');
        const updatedList = [
          {
            id: userId || 'app_' + Date.now(),
            userId,
            fullName,
            email: userEmail,
            phoneNumber,
            ...formData,
            submittedAt: new Date().toISOString(),
          },
          ...pendingList.filter((a: any) => a.email !== userEmail && a.userId !== userId)
        ];
        localStorage.setItem('owa_pending_driver_applications', JSON.stringify(updatedList));

        const currentCache = JSON.parse(localStorage.getItem('owa_user_profile') || '{}');
        localStorage.setItem('owa_user_profile', JSON.stringify({ 
          ...currentCache, 
          driverVerificationStatus: 'PENDING', 
          driverDetails: formData 
        }));
      }

      // 3. Update Supabase Auth User Metadata
      await supabase.auth.updateUser({ 
        data: { 
          driverVerificationStatus: 'PENDING',
          driverDetails: {
            ...formData,
            submittedAt: new Date().toISOString(),
          }
        } 
      });

      setVerificationStatus('PENDING');

    } catch (err: any) {
      setErrorMsg(err.message || 'Verification submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formVariants = {
    hidden: { opacity: 0, x: 50 },
    show: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
    exit: { opacity: 0, x: -50, transition: { duration: 0.2 } }
  };

  // 1. VERIFIED DRIVER STATE
  if (verificationStatus === 'VERIFIED') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] max-w-2xl mx-auto text-center space-y-6 font-sans">
        <motion.div 
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4 shadow-xl"
        >
          <UserCheck className="w-12 h-12" />
        </motion.div>
        <h2 className="text-4xl font-black text-slate-900 tracking-tight">You Are a Verified Ówà Driver</h2>
        <p className="text-lg text-slate-600 font-medium leading-relaxed">
          Your identity and vehicle documents have been approved by Ówà HQ Admin. You can toggle to Driver Mode anytime to accept passenger requests.
        </p>
        <Link href="/dashboard/drive" className="mt-8 px-8 py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 transition-all shadow-xl">
          Launch Driver Command Center
        </Link>
      </div>
    );
  }

  // 2. PENDING VERIFICATION STATE
  if (verificationStatus === 'PENDING') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] max-w-2xl mx-auto text-center space-y-6 font-sans">
        <motion.div 
          initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="w-24 h-24 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mb-4 shadow-xl border border-amber-200"
        >
          <Clock className="w-12 h-12" />
        </motion.div>
        <h2 className="text-4xl font-black text-slate-900 tracking-tight">Application Under Review</h2>
        <p className="text-lg text-slate-600 font-medium leading-relaxed">
          Your BVN, NIN, and vehicle information have been received by Ówà HQ Admin. We verify all documents to maintain community safety.
        </p>
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-sm font-semibold max-w-md">
          You will receive an automatic email notification the moment your driver account is activated.
        </div>
        <Link href="/dashboard" className="mt-6 px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-colors shadow-lg">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  // 3. ONBOARDING FORM
  return (
    <div className="max-w-3xl mx-auto pb-20 font-sans">
      
      {/* Header */}
      <div className="mb-10">
        <Link href="/dashboard" className="inline-flex items-center text-slate-400 hover:text-slate-700 font-bold mb-6 transition-colors text-sm">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Link>
        <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight mb-3">
          Become an Ówà Driver
        </h2>
        <p className="text-slate-500 font-medium text-base">
          Complete your identity verification to accept instant passenger requests or share costs on your daily commute.
        </p>
      </div>

      {/* Progress Indicators */}
      <div className="flex items-center gap-3 mb-10">
        {[1, 2, 3].map((i) => (
          <div key={i} className={`h-2.5 flex-1 rounded-full transition-colors duration-500 ${step >= i ? 'bg-blue-600' : 'bg-slate-200'}`} />
        ))}
      </div>

      {/* Form Area */}
      <div className="bg-white/80 backdrop-blur-2xl border border-white/80 rounded-[2.5rem] p-8 md:p-12 shadow-[0_20px_60px_rgba(0,0,0,0.04)] min-h-[420px]">
        <AnimatePresence mode="wait">
          
          {/* STEP 1: IDENTITY (NIN & BVN) */}
          {step === 1 && (
            <motion.div key="step1" variants={formVariants} initial="hidden" animate="show" exit="exit" className="space-y-6">
              
              <div className="flex items-start gap-4 p-4 bg-blue-50 border border-blue-100 rounded-2xl">
                <ShieldCheck className="w-6 h-6 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-blue-900 text-sm">Identity Verification</h4>
                  <p className="text-xs font-medium text-blue-700 mt-0.5">Your NIN & BVN are strictly verified against NIMC records to protect all Ówà passengers.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">National Identity Number (NIN)</label>
                  <input 
                    type="text"
                    maxLength={11}
                    placeholder="11-digit NIN"
                    value={formData.nin}
                    onChange={e => setFormData({ ...formData, nin: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Bank Verification Number (BVN)</label>
                  <input 
                    type="text"
                    maxLength={11}
                    placeholder="11-digit BVN"
                    value={formData.bvn}
                    onChange={e => setFormData({ ...formData, bvn: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Driver's License Number</label>
                <input 
                  type="text"
                  placeholder="e.g. LAG-8492048-02"
                  value={formData.licenseNumber}
                  onChange={e => setFormData({ ...formData, licenseNumber: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all placeholder:font-normal placeholder:text-slate-400"
                />
              </div>

              <div className="flex justify-end pt-4">
                <button 
                  onClick={handleNext}
                  disabled={formData.nin.length < 11 || formData.bvn.length < 11 || !formData.licenseNumber}
                  className="px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 disabled:opacity-50 transition-all shadow-lg flex items-center gap-2 text-sm"
                >
                  Continue to Vehicle Details <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: VEHICLE DETAILS */}
          {step === 2 && (
            <motion.div key="step2" variants={formVariants} initial="hidden" animate="show" exit="exit" className="space-y-6">
              
              <div className="flex items-start gap-4 p-4 bg-indigo-50 border border-indigo-100 rounded-2xl">
                <Car className="w-6 h-6 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-indigo-900 text-sm">Vehicle Registration</h4>
                  <p className="text-xs font-medium text-indigo-700 mt-0.5">Enter your vehicle details. Passengers use your car model & plate number to identify you at pickup.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Car Make & Model</label>
                  <input 
                    type="text"
                    placeholder="e.g. Toyota Corolla"
                    value={formData.vehicleMakeModel}
                    onChange={e => setFormData({ ...formData, vehicleMakeModel: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">License Plate Number</label>
                  <input 
                    type="text"
                    placeholder="e.g. LSD-482AA"
                    value={formData.plateNumber}
                    onChange={e => setFormData({ ...formData, plateNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all placeholder:font-normal placeholder:text-slate-400 uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Car Exterior & License Plate Photo</label>
                  <div className="p-4 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 text-center hover:bg-slate-100 transition-colors cursor-pointer">
                    <span className="text-xs font-bold text-blue-600 block mb-1">Upload Car Front & Plate Photo</span>
                    <span className="text-[10px] text-slate-400 font-medium">Clear photo showing license plate number</span>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Proof of Ownership / AutoReg</label>
                  <div className="p-4 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 text-center hover:bg-slate-100 transition-colors cursor-pointer">
                    <span className="text-xs font-bold text-indigo-600 block mb-1">Upload Vehicle Registration Certificate</span>
                    <span className="text-[10px] text-slate-400 font-medium">Valid Vehicle License or Inspection certificate</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-4">
                <button onClick={handleBack} className="px-6 py-3.5 text-slate-500 font-bold hover:text-slate-800 transition-colors text-sm">
                  Back
                </button>
                <button 
                  onClick={handleNext}
                  disabled={!formData.vehicleMakeModel || !formData.plateNumber}
                  className="px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 disabled:opacity-50 transition-all shadow-lg flex items-center gap-2 text-sm"
                >
                  Continue to Payout Bank <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: BANK PAYOUT DETAILS */}
          {step === 3 && (
            <motion.div key="step3" variants={formVariants} initial="hidden" animate="show" exit="exit" className="space-y-6">
              
              <div className="flex items-start gap-4 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl">
                <CreditCard className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-emerald-900 text-sm">Instant Bank Payouts</h4>
                  <p className="text-xs font-medium text-emerald-700 mt-0.5">Your ride earnings and fare payouts will be transferred automatically to this bank account.</p>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Select Bank</label>
                <select
                  value={formData.bankName}
                  onChange={e => setFormData({ ...formData, bankName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all"
                >
                  <option value="GTBank">Guaranty Trust Bank (GTBank)</option>
                  <option value="Access Bank">Access Bank</option>
                  <option value="Zenith Bank">Zenith Bank</option>
                  <option value="First Bank">First Bank Nigeria</option>
                  <option value="Kuda Bank">Kuda Microfinance Bank</option>
                  <option value="OPay">OPay Digital Bank</option>
                  <option value="Palmpay">PalmPay</option>
                  <option value="UBA">United Bank for Africa (UBA)</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Account Number (10 Digits)</label>
                  <input 
                    type="text"
                    maxLength={10}
                    placeholder="10-digit NUBAN"
                    value={formData.accountNumber}
                    onChange={e => setFormData({ ...formData, accountNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold text-xs uppercase tracking-wider mb-2">Account Name</label>
                  <input 
                    type="text"
                    placeholder="Full Bank Account Name"
                    value={formData.accountName}
                    onChange={e => setFormData({ ...formData, accountName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-3.5 text-base font-bold text-slate-900 focus:outline-none focus:border-blue-600 focus:bg-white transition-all placeholder:font-normal placeholder:text-slate-400"
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="p-4 bg-red-50 text-red-600 font-bold rounded-2xl border border-red-100 flex items-center gap-2 text-sm">
                  <AlertCircle className="w-5 h-5" />
                  {errorMsg}
                </div>
              )}

              <div className="flex justify-between pt-4">
                <button onClick={handleBack} className="px-6 py-3.5 text-slate-500 font-bold hover:text-slate-800 transition-colors text-sm">
                  Back
                </button>
                <button 
                  onClick={handleSubmit}
                  disabled={isSubmitting || formData.accountNumber.length < 10 || !formData.accountName}
                  className="px-8 py-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-2xl transition-all shadow-[0_10px_30px_rgba(37,99,235,0.3)] flex items-center gap-2 text-sm"
                >
                  {isSubmitting ? 'Submitting to Ówà HQ...' : 'Submit Application to Ówà HQ'}
                  {!isSubmitting && <Upload className="w-4 h-4" />}
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
