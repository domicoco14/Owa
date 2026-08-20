'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Car, ArrowRight, X, Clock, AlertCircle } from 'lucide-react';
import Link from 'next/link';

interface DriverVerificationPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  status?: 'NONE' | 'PENDING' | 'VERIFIED';
}

export function DriverVerificationPromptModal({ isOpen, onClose, status = 'NONE' }: DriverVerificationPromptModalProps) {
  if (!isOpen) return null;

  const isPending = status === 'PENDING';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 font-sans">
        
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-md"
        />

        {/* Modal Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-lg bg-white rounded-3xl p-6 md:p-8 shadow-2xl border border-slate-100 z-10 space-y-6 text-center"
        >
          {/* Close X */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Icon Badge */}
          <div className="mx-auto w-20 h-20 rounded-3xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 shadow-sm">
            {isPending ? (
              <Clock className="w-10 h-10 text-amber-500 animate-pulse" />
            ) : (
              <Car className="w-10 h-10 text-blue-600" />
            )}
          </div>

          {/* Modal Header Text */}
          <div className="space-y-2">
            <h3 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
              {isPending ? 'Application Under Review' : 'Turn Empty Seats Into Cash'}
            </h3>
            <p className="text-sm text-slate-500 font-medium leading-relaxed max-w-sm mx-auto">
              {isPending
                ? 'Your BVN, NIN, and vehicle documents are under inspection by Ówà HQ Admin. We will activate your Driver Mode upon approval.'
                : 'To switch to Driver Mode and accept passenger requests, verify your identity with your NIN, BVN, and vehicle specs.'}
            </p>
          </div>

          {/* Value Highlights */}
          {!isPending && (
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-left space-y-2 text-xs font-semibold text-slate-700">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>NIMC & BVN verified against official records for security</span>
              </div>
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-blue-500 shrink-0" />
                <span>Set your custom fare offers & keep 100% of your earnings</span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3 pt-2">
            {isPending ? (
              <Link
                href="/dashboard/driver-portal"
                onClick={onClose}
                className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl text-sm transition-all shadow-lg flex items-center justify-center gap-2"
              >
                View Verification Application Status <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/dashboard/driver-portal"
                onClick={onClose}
                className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-2xl text-sm transition-all shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
              >
                Complete Driver Verification <ArrowRight className="w-4 h-4" />
              </Link>
            )}

            <button
              onClick={onClose}
              className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-2xl text-xs transition-colors"
            >
              Stay as Passenger
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
