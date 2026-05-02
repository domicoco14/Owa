import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import './Dashboard.css';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/auth');
        return;
      }
      setUser(user);

      // Fetch profile data
      const { data: profileData, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      
      if (profileData) setProfile(profileData);
      setLoading(false);
    };

    getUser();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  if (loading) {
    return <div className="loading-screen">Loading your ride...</div>;
  }

  return (
    <div className="dashboard-wrapper">
      <nav className="dashboard-nav">
        <div className="logo" style={{ display: 'flex', alignItems: 'center' }}>
          <img src="/Shride_logo.jpeg" alt="Shride Logo" style={{ height: '54px', width: 'auto', borderRadius: '8px' }} />
        </div>
        <div className="nav-right">
          <span>Welcome, {profile?.full_name || user?.email}</span>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </nav>

      <main className="dashboard-content">
        <header className="dashboard-header">
          <h1>My Ride Dashboard</h1>
          <p>Ready for your next journey?</p>
        </header>

        <div className="stats-grid">
          <div className="stat-card">
            <h3>5</h3>
            <p>Rides Completed</p>
          </div>
          <div className="stat-card">
            <h3>$120</h3>
            <p>Money Saved</p>
          </div>
          <div className="stat-card">
            <h3>14kg</h3>
            <p>CO2 Reduced</p>
          </div>
        </div>

        <div className="action-sections">
          <div className="action-card find-ride">
            <div className="card-icon">🚗</div>
            <h2>Find a Ride</h2>
            <p>Join a commute and split the cost.</p>
            <button className="btn btn-primary">Browse Rides</button>
          </div>

          <div className="action-card offer-ride">
            <div className="card-icon">🔑</div>
            <h2>Offer a Ride</h2>
            <p>Have an extra seat? Earn while you drive.</p>
            <button className="btn btn-gold">Post a Ride</button>
          </div>
        </div>

        <section className="recent-activity">
          <h2>Recent Activity</h2>
          <div className="activity-list">
            <p className="no-activity">No recent rides found. Start your first journey today!</p>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
