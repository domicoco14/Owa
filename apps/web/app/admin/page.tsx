'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, Check, X, Eye, ShieldCheck, AlertCircle } from 'lucide-react';
import { apiFetch } from '../../lib/api';

export default function AdminVerificationQueue() {
  const [pendingDrivers, setPendingDrivers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchPendingDrivers();
  }, []);

  const fetchPendingDrivers = async () => {
    try {
      // Fetch directly from the new NestJS admin endpoint
      const data = await apiFetch('/users/admin/pending-drivers');
      setPendingDrivers(data);
    } catch (err) {
      console.error('Failed to load pending drivers', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    try {
      await apiFetch(`/users/admin/${id}/verify`, { method: 'PATCH' });
      // Remove from list automatically
      setPendingDrivers(prev => prev.filter(driver => driver.id !== id));
    } catch (err) {
      alert('Failed to approve driver');
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = (id: string) => {
    // In a real app, this would ping a reject API endpoint and delete the KYC request
    alert('Driver rejected. They will be notified to re-apply.');
    setPendingDrivers(prev => prev.filter(driver => driver.id !== id));
  };

  if (isLoading) {
    return <div className="text-slate-400 font-medium animate-pulse">Loading secure queue...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tight mb-2 flex items-center gap-3">
            Verification Queue
            <span className="bg-red-500/20 text-red-400 text-sm px-3 py-1 rounded-full font-bold border border-red-500/30">
              {pendingDrivers.length} Pending
            </span>
          </h2>
          <p className="text-slate-400 font-medium">
            Review and manually approve Driver KYC applications.
          </p>
        </div>
      </div>

      {pendingDrivers.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-20 border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/50">
          <ShieldCheck className="w-16 h-16 text-emerald-500/50 mb-4" />
          <h3 className="text-xl font-bold text-slate-300">Queue is empty</h3>
          <p className="text-slate-500 font-medium mt-2">All drivers have been verified!</p>
        </div>
      ) : (
        <div className="bg-slate-900 rounded-[2rem] border border-slate-800 overflow-hidden shadow-2xl">
          <table className="w-full text-left">
            <thead className="bg-slate-950/50 border-b border-slate-800">
              <tr>
                <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">NIN</th>
                <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">BVN</th>
                <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-wider">Documents</th>
                <th className="px-6 py-4 text-right text-xs font-black text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              <AnimatePresence>
                {pendingDrivers.map((driver) => (
                  <motion.tr 
                    key={driver.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -50 }}
                    className="hover:bg-slate-800/20 transition-colors"
                  >
                    <td className="px-6 py-5">
                      <div className="font-bold text-white">{driver.fullName}</div>
                      <div className="text-sm font-medium text-slate-500">{driver.email}</div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-mono text-slate-300 bg-slate-800 px-3 py-1 rounded-lg inline-block text-sm border border-slate-700">
                        {driver.nin}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-mono text-slate-300 bg-slate-800 px-3 py-1 rounded-lg inline-block text-sm border border-slate-700">
                        {driver.bvn}
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <button className="flex items-center gap-2 text-blue-400 hover:text-blue-300 font-bold text-sm bg-blue-500/10 px-4 py-2 rounded-lg transition-colors">
                        <Eye className="w-4 h-4" /> View License
                      </button>
                    </td>
                    <td className="px-6 py-5 text-right space-x-3">
                      <button 
                        onClick={() => handleReject(driver.id)}
                        disabled={processingId === driver.id}
                        className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-slate-800 text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => handleApprove(driver.id)}
                        disabled={processingId === driver.id}
                        className="inline-flex items-center gap-2 px-6 py-2 bg-emerald-500 text-slate-950 font-bold rounded-xl hover:bg-emerald-400 transition-colors shadow-[0_0_15px_rgba(16,185,129,0.3)] disabled:opacity-50"
                      >
                        {processingId === driver.id ? 'Approving...' : <><Check className="w-4 h-4" /> Approve</>}
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
