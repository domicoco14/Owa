'use client';

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../lib/api';
import { Sidebar } from '../../components/Sidebar';
import { TopHeader } from '../../components/TopHeader';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeMode, setActiveMode] = useState<'PASSENGER' | 'DRIVER'>('PASSENGER');

  // Load the user's real active mode from the backend
  useEffect(() => {
    async function fetchMode() {
      try {
        const data = await apiFetch('/users/me');
        if (data?.activeMode) {
          setActiveMode(data.activeMode);
        }
      } catch (err) {
        console.error('Failed to load user mode', err);
      }
    }
    fetchMode();
  }, []);

  const handleToggleMode = async (mode: 'PASSENGER' | 'DRIVER') => {
    try {
      // Optimistically update UI
      setActiveMode(mode);
      
      await apiFetch('/users/mode', {
        method: 'PATCH',
        body: JSON.stringify({ mode })
      });
    } catch (err: any) {
      alert(err.message || 'Failed to switch mode. Ensure you are verified.');
      setActiveMode('PASSENGER'); // Revert on failure
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex overflow-hidden font-sans">
      
      <Sidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
      />

      {/* --- MAIN CONTENT AREA --- */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        
        <TopHeader 
          onOpenSidebar={() => setIsSidebarOpen(true)}
          activeMode={activeMode}
          onToggleMode={handleToggleMode}
        />

        {/* PAGE CONTENT */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 relative">
          {/* Decorative background blur inside the main content area */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-blue-400/10 blur-[120px] rounded-full pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-400/10 blur-[120px] rounded-full pointer-events-none" />
          
          <div className="relative z-10 max-w-6xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
