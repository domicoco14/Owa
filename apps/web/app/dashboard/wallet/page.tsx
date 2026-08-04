'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wallet, ArrowUpRight, ArrowDownLeft, Send, CreditCard, Clock, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { apiFetch } from '../../../../lib/api';

export default function WalletDashboard() {
  const [walletData, setWalletData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showTopUpModal, setShowTopUpModal] = useState(false);
  
  // Top Up form state
  const [amount, setAmount] = useState('10000');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingSuccess, setProcessingSuccess] = useState(false);

  const fetchWallet = async () => {
    try {
      const data = await apiFetch('/wallets/me');
      setWalletData(data);
    } catch (err) {
      console.error('Failed to fetch wallet:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  const handleTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    // Simulate network delay for realistic card processing
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      await apiFetch('/wallets/fund', {
        method: 'POST',
        body: JSON.stringify({
          amount: parseFloat(amount),
          reference: 'TX_' + Date.now(),
        })
      });
      setProcessingSuccess(true);
      await fetchWallet(); // Refresh balance
      
      // Auto close after success
      setTimeout(() => {
        setShowTopUpModal(false);
        setProcessingSuccess(false);
        setAmount('10000');
        setCardNumber('');
        setExpiry('');
        setCvv('');
      }, 2000);
    } catch (err) {
      console.error('Funding failed', err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="w-10 h-10 border-4 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-10">
      <h1 className="text-3xl font-black text-slate-900 tracking-tight">My Wallet</h1>

      {/* Main Balance Card - Premium Design */}
      <div className="relative rounded-[2.5rem] bg-slate-900 text-white overflow-hidden shadow-2xl shadow-blue-900/20">
        <div className="absolute top-0 right-0 p-12 opacity-10">
          <Wallet className="w-64 h-64 rotate-12" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/40 via-transparent to-indigo-600/40 mix-blend-overlay" />
        
        <div className="relative z-10 p-10 md:p-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div>
            <div className="text-slate-400 font-bold uppercase tracking-wider mb-2 flex items-center gap-2">
              Available Balance <ShieldCheck className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-5xl md:text-6xl font-black tracking-tight flex items-start">
              <span className="text-3xl mt-2 mr-1 text-slate-300">₦</span>
              {parseFloat(walletData?.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
            
            <div className="mt-6 flex items-center gap-3">
              <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl flex items-center gap-2">
                <div className="text-sm font-semibold text-slate-300">In Escrow:</div>
                <div className="font-bold">₦{parseFloat(walletData?.escrowBalance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>

          <div className="flex flex-row md:flex-col gap-3">
            <button 
              onClick={() => setShowTopUpModal(true)}
              className="flex-1 md:flex-none px-8 py-4 bg-white text-slate-900 rounded-2xl font-black hover:bg-slate-100 transition-colors shadow-xl flex items-center justify-center gap-2"
            >
              <ArrowDownLeft className="w-5 h-5" /> Top Up
            </button>
            <button className="flex-1 md:flex-none px-8 py-4 bg-slate-800 text-white rounded-2xl font-bold hover:bg-slate-700 transition-colors flex items-center justify-center gap-2 border border-slate-700">
              <ArrowUpRight className="w-5 h-5" /> Withdraw
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Send Money', icon: Send, color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Bank Transfer', icon: ArrowUpRight, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Cards', icon: CreditCard, color: 'text-blue-600', bg: 'bg-blue-50' },
        ].map((action, i) => (
          <button key={i} className="bg-white p-6 rounded-3xl border border-slate-100 hover:border-slate-200 hover:shadow-lg transition-all group flex flex-col items-center text-center">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110 ${action.bg} ${action.color}`}>
              <action.icon className="w-6 h-6" />
            </div>
            <div className="font-bold text-slate-800">{action.label}</div>
          </button>
        ))}
      </div>

      {/* Recent Transactions */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-black text-slate-800">Recent Transactions</h2>
          <button className="text-blue-600 font-bold hover:underline">View All</button>
        </div>
        
        <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
          {walletData?.transactions?.length > 0 ? (
            <div className="divide-y divide-slate-50">
              {walletData.transactions.map((tx: any) => (
                <div key={tx.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                      tx.type === 'DEPOSIT' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                    }`}>
                      {tx.type === 'DEPOSIT' ? <ArrowDownLeft className="w-6 h-6" /> : <ArrowUpRight className="w-6 h-6" />}
                    </div>
                    <div>
                      <div className="font-bold text-slate-900">{tx.description || tx.type}</div>
                      <div className="text-sm font-medium text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> 
                        {new Date(tx.createdAt).toLocaleDateString()} at {new Date(tx.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </div>
                    </div>
                  </div>
                  <div className={`font-black text-lg ${tx.type === 'DEPOSIT' ? 'text-emerald-600' : 'text-slate-900'}`}>
                    {tx.type === 'DEPOSIT' ? '+' : '-'}₦{parseFloat(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-slate-500">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-6 h-6 text-slate-400" />
              </div>
              <p className="font-medium">No recent transactions</p>
            </div>
          )}
        </div>
      </div>

      {/* Top Up Modal Overlay */}
      <AnimatePresence>
        {showTopUpModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => !isProcessing && setShowTopUpModal(false)}
            />
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-[2rem] shadow-2xl overflow-hidden"
            >
              {processingSuccess ? (
                <div className="p-12 text-center space-y-4 bg-emerald-500 text-white">
                  <motion.div 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', bounce: 0.5 }}
                    className="w-24 h-24 bg-white text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl"
                  >
                    <CheckCircle2 className="w-12 h-12" />
                  </motion.div>
                  <h3 className="text-3xl font-black tracking-tight">Top Up Successful!</h3>
                  <p className="font-medium text-emerald-100">Your wallet has been funded.</p>
                </div>
              ) : (
                <div className="p-8">
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-2xl font-black text-slate-900">Fund Wallet</h3>
                    <button onClick={() => setShowTopUpModal(false)} className="w-10 h-10 bg-slate-100 text-slate-500 hover:bg-slate-200 rounded-full flex items-center justify-center transition-colors">
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleTopUp} className="space-y-6">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2">Amount to Add (₦)</label>
                      <input 
                        type="number"
                        required
                        min="100"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full text-3xl font-black text-slate-900 bg-slate-50 border-2 border-slate-200 rounded-2xl px-6 py-4 focus:border-blue-500 focus:bg-white outline-none transition-colors"
                      />
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Card Number</label>
                        <div className="relative">
                          <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                          <input 
                            type="text"
                            required
                            placeholder="0000 0000 0000 0000"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            className="w-full font-bold text-slate-900 bg-slate-50 border-2 border-slate-200 rounded-xl pl-12 pr-4 py-3 focus:border-blue-500 focus:bg-white outline-none transition-colors tracking-widest"
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">Expiry</label>
                          <input 
                            type="text"
                            required
                            placeholder="MM/YY"
                            value={expiry}
                            onChange={(e) => setExpiry(e.target.value)}
                            className="w-full font-bold text-slate-900 bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 focus:border-blue-500 focus:bg-white outline-none transition-colors"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-slate-700 mb-2">CVV</label>
                          <input 
                            type="password"
                            required
                            placeholder="123"
                            maxLength={3}
                            value={cvv}
                            onChange={(e) => setCvv(e.target.value)}
                            className="w-full font-bold text-slate-900 bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 focus:border-blue-500 focus:bg-white outline-none transition-colors tracking-widest"
                          />
                        </div>
                      </div>
                    </div>

                    <button 
                      type="submit"
                      disabled={isProcessing}
                      className="w-full py-4 mt-4 bg-slate-900 text-white font-bold text-lg rounded-2xl hover:bg-slate-800 transition-all shadow-[0_10px_30px_rgba(15,23,42,0.2)] hover:shadow-[0_15px_40px_rgba(15,23,42,0.3)] flex items-center justify-center disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {isProcessing ? (
                        <div className="flex items-center gap-3">
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Processing...
                        </div>
                      ) : (
                        `Pay ₦${parseFloat(amount || '0').toLocaleString()}`
                      )}
                    </button>
                  </form>
                  <p className="text-center text-xs font-bold text-slate-400 mt-6 flex items-center justify-center gap-1">
                    <ShieldCheck className="w-4 h-4" /> Secured by Paystack Sandbox
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
