'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import { Eye, EyeOff, Mail, Lock, User, Facebook, ArrowLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isRightPanelActive, setIsRightPanelActive] = useState(false);

  useEffect(() => {
    if (searchParams.get('mode') === 'signup') {
      setIsRightPanelActive(true);
    }
  }, [searchParams]);

  // Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleAuth = async (e: React.FormEvent, type: 'signin' | 'signup') => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');
    try {
      if (type === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } }
        });
        if (error) throw error;
        setSuccessMsg('Success! Check your email for the confirmation link.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.push('/dashboard');
      }
    } catch (error: any) {
      setErrorMsg(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/dashboard` },
      });
      if (error) throw error;
    } catch (error: any) {
      setErrorMsg(error.message);
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-4 relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] rounded-full bg-blue-300/30 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-300/20 blur-[100px] pointer-events-none" />

      <Link href="/" className="absolute top-6 left-6 md:top-10 md:left-10 flex items-center text-sm font-semibold text-slate-500 hover:text-blue-600 transition z-50">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
      </Link>

      {/* Main Container */}
      <div className="relative w-full max-w-[1000px] min-h-[600px] bg-white rounded-[2.5rem] shadow-[0_20px_50px_rgba(8,_112,_184,_0.07)] border border-white/50 overflow-hidden flex flex-col md:block">
        
        {/* Mobile View: Stacked Forms with simple toggle */}
        <div className="md:hidden flex flex-col p-8 w-full min-h-full">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900">{isRightPanelActive ? 'Create Account' : 'Sign In'}</h1>
            <p className="mt-2 text-sm text-slate-500">
              {isRightPanelActive ? 'Join Shride today.' : 'Welcome back commuter.'}
            </p>
          </div>

          {errorMsg && <div className="mb-4 text-xs text-red-600 bg-red-50 p-3 rounded-lg">{errorMsg}</div>}
          {successMsg && <div className="mb-4 text-xs text-green-700 bg-green-50 p-3 rounded-lg">{successMsg}</div>}

          <form onSubmit={(e) => handleAuth(e, isRightPanelActive ? 'signup' : 'signin')} className="space-y-4">
            {isRightPanelActive && (
              <div className="relative">
                <User className="absolute inset-y-0 left-4 h-full w-5 text-slate-400 pointer-events-none" />
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl bg-slate-100 py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Full Name" required />
              </div>
            )}
            <div className="relative">
              <Mail className="absolute inset-y-0 left-4 h-full w-5 text-slate-400 pointer-events-none" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-slate-100 py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Email Address" required />
            </div>
            <div className="relative">
              <Lock className="absolute inset-y-0 left-4 h-full w-5 text-slate-400 pointer-events-none" />
              <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-slate-100 py-3 pl-12 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Password" required />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-4 h-full text-slate-400">
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            
            <button type="submit" disabled={loading} className="w-full py-3.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 mt-2">
              {loading ? 'Processing...' : (isRightPanelActive ? 'Sign Up' : 'Sign In')}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button onClick={() => setIsRightPanelActive(!isRightPanelActive)} className="text-sm text-blue-600 font-semibold">
              {isRightPanelActive ? 'Already have an account? Sign In' : 'Need an account? Sign Up'}
            </button>
          </div>
        </div>


        {/* Desktop View: Animated Sliding Overlay */}
        <div className="hidden md:block w-full h-full relative min-h-[600px]">
          
          {/* Sign In Form (Left behind Overlay) */}
          <div className={`absolute top-0 left-0 w-1/2 h-full p-12 transition-all duration-700 ease-in-out flex flex-col justify-center ${isRightPanelActive ? 'translate-x-[100%] opacity-0 z-10' : 'translate-x-0 opacity-100 z-20'}`}>
            <div className="max-w-sm mx-auto w-full">
              <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-slate-900 mb-2">Sign in</h1>
                <p className="text-slate-500">Log in to your Shride account</p>
              </div>
              
              {errorMsg && !isRightPanelActive && <div className="mb-4 text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">{errorMsg}</div>}

              <form onSubmit={(e) => handleAuth(e, 'signin')} className="space-y-4">
                <div className="relative">
                  <Mail className="absolute inset-y-0 left-4 h-full w-5 text-slate-400 pointer-events-none" />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-slate-100 py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="Email Address" required />
                </div>
                <div className="relative">
                  <Lock className="absolute inset-y-0 left-4 h-full w-5 text-slate-400 pointer-events-none" />
                  <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-slate-100 py-3.5 pl-12 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="Password" required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-4 flex items-center text-slate-400 hover:text-slate-600">
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <div className="flex justify-end">
                  <a href="#" className="text-xs font-semibold text-blue-600 hover:text-blue-500">Forgot password?</a>
                </div>
                <button type="submit" disabled={loading} className="w-full py-3.5 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 shadow-lg shadow-slate-900/20 transition-all mt-4">
                  {loading ? 'Authenticating...' : 'Sign In'}
                </button>
              </form>
            </div>
          </div>

          {/* Sign Up Form (Right behind Overlay) */}
          <div className={`absolute top-0 left-0 w-1/2 h-full p-12 transition-all duration-700 ease-in-out flex flex-col justify-center ${isRightPanelActive ? 'translate-x-[100%] opacity-100 z-50' : 'opacity-0 z-10'}`}>
             <div className="max-w-sm mx-auto w-full">
              <div className="text-center mb-8">
                <h1 className="text-4xl font-bold text-slate-900 mb-2">Create Account</h1>
                <p className="text-slate-500">Join the smart commute club</p>
              </div>

              {errorMsg && isRightPanelActive && <div className="mb-4 text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">{errorMsg}</div>}
              {successMsg && isRightPanelActive && <div className="mb-4 text-xs text-green-700 bg-green-50 p-3 rounded-lg border border-green-100">{successMsg}</div>}

              <form onSubmit={(e) => handleAuth(e, 'signup')} className="space-y-4">
                <div className="relative">
                  <User className="absolute inset-y-0 left-4 h-full w-5 text-slate-400 pointer-events-none" />
                  <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-xl bg-slate-100 py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="Full Name" required />
                </div>
                <div className="relative">
                  <Mail className="absolute inset-y-0 left-4 h-full w-5 text-slate-400 pointer-events-none" />
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl bg-slate-100 py-3.5 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="Email Address" required />
                </div>
                <div className="relative">
                  <Lock className="absolute inset-y-0 left-4 h-full w-5 text-slate-400 pointer-events-none" />
                  <input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl bg-slate-100 py-3.5 pl-12 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="Password" required />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-4 flex items-center text-slate-400 hover:text-slate-600">
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                <button type="submit" disabled={loading} className="w-full py-3.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-600/30 transition-all mt-4">
                  {loading ? 'Creating...' : 'Sign Up'}
                </button>
              </form>
            </div>
          </div>

          {/* The Sliding Overlay */}
          <div className={`absolute top-0 left-1/2 w-1/2 h-full overflow-hidden transition-transform duration-700 ease-in-out z-100 ${isRightPanelActive ? '-translate-x-[100%]' : 'translate-x-0'}`}>
            <div className={`bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-800 text-white relative left-[-100%] h-full w-[200%] transition-transform duration-700 ease-in-out ${isRightPanelActive ? 'translate-x-1/2' : 'translate-x-0'}`}>
              
              {/* Overlay Background Image */}
              <div className="absolute inset-0 opacity-20 mix-blend-overlay">
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-repeat opacity-50" />
              </div>

              {/* Overlay Left (Sign In text) */}
              <div className={`absolute top-0 flex flex-col items-center justify-center w-1/2 h-full px-16 text-center transition-transform duration-700 ease-in-out ${isRightPanelActive ? 'translate-x-0' : '-translate-x-[20%]'}`}>
                <h2 className="text-4xl font-black mb-4">Welcome Back!</h2>
                <p className="text-blue-100 text-lg mb-8 leading-relaxed">
                  To keep connecting with premium rides, please log in with your personal info.
                </p>
                <button onClick={() => setIsRightPanelActive(false)} className="px-10 py-3 rounded-full border-2 border-white/50 text-white font-bold hover:bg-white hover:text-blue-600 transition-all backdrop-blur-sm">
                  Sign In
                </button>
              </div>

              {/* Overlay Right (Sign Up text) */}
              <div className={`absolute top-0 right-0 flex flex-col items-center justify-center w-1/2 h-full px-16 text-center transition-transform duration-700 ease-in-out ${isRightPanelActive ? 'translate-x-[20%]' : 'translate-x-0'}`}>
                <h2 className="text-4xl font-black mb-4">Hello, Commuter!</h2>
                <p className="text-blue-100 text-lg mb-8 leading-relaxed">
                  Enter your personal details and start your premium ride-sharing journey with us.
                </p>
                <button onClick={() => setIsRightPanelActive(true)} className="px-10 py-3 rounded-full border-2 border-white/50 text-white font-bold hover:bg-white hover:text-blue-600 transition-all backdrop-blur-sm">
                  Sign Up
                </button>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 flex items-center justify-center">Loading...</div>}>
      <AuthContent />
    </Suspense>
  );
}
