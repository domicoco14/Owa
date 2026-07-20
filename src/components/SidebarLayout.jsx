import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { useTheme } from '../context/ThemeContext';
import './SidebarLayout.css';

const SidebarLayout = () => {
  const [profile, setProfile] = useState(null);
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
        if (data) setProfile(data);
      }
    };
    fetchProfile();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-container">
            <img src="/Shride_logo.jpeg" alt="Shride" style={{ height: '40px', objectFit: 'contain' }} />
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <i className="fas fa-th-large"></i>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/planner" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <i className="far fa-calendar-alt"></i>
            <span>Commute Planner</span>
            <span className="badge">Active</span>
          </NavLink>
          <NavLink to="/history" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <i className="fas fa-history"></i>
            <span>Ride History</span>
          </NavLink>
          <NavLink to="/payments" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <i className="far fa-credit-card"></i>
            <span>Payments</span>
          </NavLink>
          <NavLink to="/community" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <i className="fas fa-users"></i>
            <span>Community</span>
          </NavLink>
          <NavLink to="/safety" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <i className="fas fa-shield-alt"></i>
            <span>Safety Center</span>
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            <i className="fas fa-cog"></i>
            <span>Settings</span>
          </NavLink>
        </nav>

        {/* Bottom Theme Toggle & Logout */}
        <div className="sidebar-footer">
          <button onClick={toggleTheme} className="theme-toggle-btn">
            {theme === 'dark' ? <i className="fas fa-sun"></i> : <i className="fas fa-moon"></i>}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
          
          <button onClick={handleLogout} className="logout-btn-sidebar">
            <i className="fas fa-sign-out-alt"></i>
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        {/* Top bar for mobile or user profile summary */}
        <header className="top-header">
          <div className="page-title">
            {/* Can be dynamically set based on route later */}
          </div>
          <div className="header-right">
            <button className="icon-btn"><i className="far fa-bell"></i></button>
            <button className="icon-btn"><i className="far fa-comment-dots"></i></button>
            <div className="user-profile-header">
              <div className="user-details">
                <span className="user-name">{profile?.full_name || 'Rider'}</span>
                <span className="user-rating"><i className="fas fa-star" style={{color: '#d4af37'}}></i> 4.9 Stars <span className="verified-text">Verified</span></span>
              </div>
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="Profile" className="header-avatar" />
              ) : (
                <div className="header-avatar-placeholder"><i className="fas fa-user"></i></div>
              )}
            </div>
          </div>
        </header>

        {/* Renders the active route component (Dashboard, Planner, etc.) */}
        <div className="page-content">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? 'mobile-nav-item active' : 'mobile-nav-item'}>
          <i className="fas fa-th-large"></i>
          <span>Home</span>
        </NavLink>
        <NavLink to="/planner" className={({ isActive }) => isActive ? 'mobile-nav-item active' : 'mobile-nav-item'}>
          <i className="far fa-calendar-alt"></i>
          <span>Planner</span>
        </NavLink>
        <NavLink to="/history" className={({ isActive }) => isActive ? 'mobile-nav-item active' : 'mobile-nav-item'}>
          <i className="fas fa-history"></i>
          <span>History</span>
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => isActive ? 'mobile-nav-item active' : 'mobile-nav-item'}>
          <i className="fas fa-user"></i>
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
};

export default SidebarLayout;
