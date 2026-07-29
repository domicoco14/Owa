'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, ChevronRight, CheckCircle2, Upload, AlertCircle, ArrowLeft, Camera } from 'lucide-react';
import Link from 'next/link';

import { apiFetch } from '../../../lib/api';

export default function DriverPortal() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ nin: '', bvn: '', licenseUrl: 'https://example.com/mock-license.jpg' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await apiFetch('/users/upgrade-to-driver', {
        method: 'POST',
        body: JSON.stringify(formData)
      });
      setIsSuccess(true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formVariants = {
    hidden: { opacity: 0, x: 50 },
    show: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } },
    exit: { opacity: 0, x: -50, transition: { duration: 0.2 } }
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] max-w-2xl mx-auto text-center space-y-6">
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-4"
        >
          <CheckCircle2 className="w-12 h-12" />
        </motion.div>
        <h2 className="text-4xl font-black text-slate-800 tracking-tight">Application Submitted!</h2>
        <p className="text-lg text-slate-500 font-medium">
          Your KYC documents have been securely transmitted to our verification partners. We will notify you once your Driver Mode is activated!
        </p>
        <Link href="/dashboard" className="mt-8 px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 transition-colors shadow-lg">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-20">
      
      {/* Header */}
      <div className="mb-12">
        <Link href="/dashboard" className="inline-flex items-center text-slate-400 hover:text-slate-700 font-bold mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Link>
        <h2 className="text-3xl md:text-4xl font-black text-slate-800 tracking-tight mb-4">
          Become a Driver.
        </h2>
        <p className="text-slate-500 font-medium text-lg">
          We strictly verify all drivers to keep the Shride community safe.
        </p>
      </div>

      {/* Progress Indicators */}
      <div className="flex items-center gap-3 mb-10">
        {[1, 2, 3].map((i) => (
          <div key={i} className={`h-2 flex-1 rounded-full transition-colors duration-500 ${step >= i ? 'bg-blue-600' : 'bg-slate-200'}`} />
        ))}
      </div>

      {/* Form Area */}
      <div className="bg-white/60 backdrop-blur-xl border border-white/80 rounded-[2rem] p-8 md:p-12 shadow-[0_10px_40px_rgba(0,0,0,0.03)] min-h-[400px]">
        <AnimatePresence mode="wait">
          
          {/* STEP 1: NIN */}
          {step === 1 && (
            <motion.div key="step1" variants={formVariants} initial="hidden" animate="show" exit="exit" className="space-y-8">
              <div className="flex items-start gap-4 p-4 bg-blue-50/50 border border-blue-100 rounded-2xl">
                <ShieldCheck className="w-6 h-6 text-blue-600 shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-blue-900">Bank-Level Security</h4>
                  <p className="text-sm font-medium text-blue-700/80 mt-1">Your National Identity Number (NIN) is encrypted and sent directly to NIMC. We do not store this number on our servers.</p>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-3">National Identity Number (NIN)</label>
                <input 
                  type="text"
                  placeholder="Enter your 11-digit NIN"
                  value={formData.nin}
                  onChange={e => setFormData({ ...formData, nin: e.target.value })}
                  className="w-full bg-white border-2 border-slate-200 rounded-2xl px-6 py-4 text-lg font-bold text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:font-medium placeholder:text-slate-400"
                />
              </div>

              <div className="flex justify-end pt-4">
                <button 
                  onClick={handleNext}
                  disabled={formData.nin.length < 11}
                  className="px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg flex items-center gap-2"
                >
                  Continue <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: BVN */}
          {step === 2 && (
            <motion.div key="step2" variants={formVariants} initial="hidden" animate="show" exit="exit" className="space-y-8">
              <div className="flex items-start gap-4 p-4 bg-amber-50/50 border border-amber-100 rounded-2xl">
                <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-amber-900">Why do we need your BVN?</h4>
                  <p className="text-sm font-medium text-amber-800/80 mt-1">To ensure you can receive payouts from passengers securely, we must verify that your driver profile matches your bank account.</p>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-3">Bank Verification Number (BVN)</label>
                <input 
                  type="text"
                  placeholder="Enter your 11-digit BVN"
                  value={formData.bvn}
                  onChange={e => setFormData({ ...formData, bvn: e.target.value })}
                  className="w-full bg-white border-2 border-slate-200 rounded-2xl px-6 py-4 text-lg font-bold text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all placeholder:font-medium placeholder:text-slate-400"
                />
              </div>

              <div className="flex justify-between pt-4">
                <button onClick={handleBack} className="px-8 py-4 text-slate-500 font-bold hover:text-slate-800 transition-colors">
                  Back
                </button>
                <button 
                  onClick={handleNext}
                  disabled={formData.bvn.length < 11}
                  className="px-8 py-4 bg-slate-900 text-white font-bold rounded-2xl hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg flex items-center gap-2"
                >
                  Continue <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: License */}
          {step === 3 && (
            <motion.div key="step3" variants={formVariants} initial="hidden" animate="show" exit="exit" className="space-y-8">
              
              <div>
                <label className="block text-slate-700 font-bold mb-3">Upload Driver's License</label>
                
                <div className="border-3 border-dashed border-slate-200 rounded-[2rem] p-10 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 hover:border-blue-400 transition-colors cursor-pointer group">
                  <div className="w-16 h-16 bg-white border border-slate-200 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 group-hover:border-blue-200 group-hover:text-blue-600 transition-all shadow-sm">
                    <Camera className="w-6 h-6 text-slate-400 group-hover:text-blue-500 transition-colors" />
                  </div>
                  <h4 className="font-bold text-slate-800 text-lg mb-1">Take a clear photo</h4>
                  <p className="text-slate-500 font-medium text-sm text-center max-w-xs">
                    Ensure all text is readable and the four corners of the card are visible.
                  </p>
                </div>
              </div>

              {errorMsg && (
                <div className="p-4 bg-red-50 text-red-600 font-bold rounded-2xl border border-red-100 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  {errorMsg}
                </div>
              )}

              <div className="flex justify-between pt-4">
                <button onClick={handleBack} className="px-8 py-4 text-slate-500 font-bold hover:text-slate-800 transition-colors">
                  Back
                </button>
                <button 
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-2xl hover:opacity-90 disabled:opacity-50 transition-all shadow-[0_8px_20px_rgba(37,99,235,0.2)] flex items-center gap-2"
                >
                  {isSubmitting ? 'Verifying...' : 'Submit Application'}
                  {!isSubmitting && <Upload className="w-5 h-5" />}
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
