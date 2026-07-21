import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';

// Styles
import './styles/theme.css';

// Context
import { ThemeProvider } from './context/ThemeContext';

// Layout
import SidebarLayout from './components/SidebarLayout';

// Pages
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import OfferRide from './pages/OfferRide';
import SearchRides from './pages/SearchRides';
import Onboarding from './pages/Onboarding';
import PlaceholderPage from './pages/PlaceholderPage';

// A wrapper to protect routes and enforce onboarding
const AuthGuard = ({ children, requireOnboarding }) => {
  const [session, setSession] = useState(undefined);
  const [isVerified, setIsVerified] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);

      if (session) {
        const { data } = await supabase
          .from('profiles')
          .select('onboarding_completed')
          .eq('id', session.user.id)
          .single();
        
        setIsVerified(data?.onboarding_completed);
      }
    };
    checkAuth();
  }, []);

  if (session === undefined || (session && isVerified === null)) {
    return <div style={{height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>Loading...</div>;
  }

  if (!session) return <Navigate to="/auth" />;

  if (requireOnboarding && !isVerified) {
    return <Navigate to="/onboarding" />;
  }

  if (!requireOnboarding && isVerified) {
    return <Navigate to="/dashboard" />;
  }

  return children;
};

function App() {
  return (
    <ThemeProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />

          {/* Onboarding Route (Authenticated, but NO sidebar) */}
          <Route path="/onboarding" element={
            <AuthGuard requireOnboarding={false}>
              <Onboarding />
            </AuthGuard>
          } />

          {/* Authenticated Routes wrapped in SidebarLayout */}
          <Route element={
            <AuthGuard requireOnboarding={true}>
              <SidebarLayout />
            </AuthGuard>
          }>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/planner" element={<div style={{display: 'flex', gap: '20px', flexDirection: 'column'}}><SearchRides /></div>} />
            <Route path="/search-rides" element={<SearchRides />} />
            <Route path="/offer-ride" element={<OfferRide />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/history" element={<PlaceholderPage title="Ride History" icon="fas fa-history" />} />
            <Route path="/payments" element={<PlaceholderPage title="Payments & Wallet" icon="far fa-credit-card" />} />
            <Route path="/community" element={<PlaceholderPage title="Community & Messages" icon="fas fa-users" />} />
            <Route path="/safety" element={<PlaceholderPage title="Safety Center" icon="fas fa-shield-alt" />} />
            <Route path="/settings" element={<PlaceholderPage title="Profile Settings" icon="fas fa-cog" />} />
          </Route>
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
