import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import './Dashboard.css';

const Dashboard = () => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ totalTrips: 0, activeRides: 0, savings: 0 });
  const [recentRides, setRecentRides] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUser(user);

      // 1. Fetch Profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      if (profileData) setProfile(profileData);

      // 2. Fetch User Stats (Rides Offered)
      const { data: userRides, error: ridesError } = await supabase
        .from('rides')
        .select('*')
        .eq('driver_id', user.id);
      
      if (!ridesError && userRides) {
        const total = userRides.length;
        const active = userRides.filter(r => r.status === 'open').length;
        // Simple mock calculation for savings/earnings: $20 per ride roughly
        const savings = total * 20; 
        setStats({ totalTrips: total, activeRides: active, savings });
      }

      // 3. Fetch Recent Activity Feed (Global Open Rides)
      const { data: recent, error: recentError } = await supabase
        .from('rides')
        .select('*, profiles:driver_id(full_name, avatar_url)')
        .eq('status', 'open')
        .order('created_at', { ascending: false })
        .limit(3);
      
      if (!recentError && recent) {
        setRecentRides(recent);
      }

      setLoading(false);
    };

    fetchData();
  }, []);

  if (loading) {
    return <div className="loading-screen"><div className="loader"></div></div>;
  }

  return (
    <div className="bento-dashboard">
      <div className="bento-grid">
        
        {/* Top Left: Commute Planner Shortcut */}
        <div className="bento-card col-span-2 row-span-2 planner-card">
          <div className="card-header">
            <h3>Commute Planner</h3>
            <button className="icon-btn-small">Options <i className="fas fa-chevron-down"></i></button>
          </div>
          <div className="planner-content">
             <div className="planner-map-placeholder">
               <div className="map-route-line"></div>
               <div className="map-point origin"></div>
               <div className="map-point dest"></div>
               <span className="map-label">San Francisco</span>
             </div>
             <div className="planner-form-mini">
               <h4>Schedule New Ride</h4>
               <div className="mini-input"><i className="fas fa-home"></i> Home (Oakwood Ave)</div>
               <div className="mini-input"><i className="fas fa-map-marker-alt"></i> Tech Park (Marina Blvd)</div>
               <div className="mini-input"><i className="far fa-clock"></i> Today, 5:15 PM</div>
               <Link to="/search-rides" className="btn-primary-full">Find Matches & Schedule</Link>
             </div>
          </div>
        </div>

        {/* Top Middle: Savings Chart */}
        <div className="bento-card col-span-1 row-span-2 savings-card">
           <div className="card-header">
            <h3>Fare Split Savings</h3>
          </div>
          <div className="savings-content">
            <h1 className="savings-amount">${stats.savings}.00</h1>
            <p className="savings-subtitle">Saved This Month</p>
            <div className="bar-chart">
               <div className="bar"><div className="bar-fill" style={{height: '40%'}}></div></div>
               <div className="bar"><div className="bar-fill" style={{height: '30%'}}></div></div>
               <div className="bar"><div className="bar-fill" style={{height: '70%'}}></div></div>
               <div className="bar"><div className="bar-fill" style={{height: '50%'}}></div></div>
               <div className="bar"><div className="bar-fill" style={{height: '90%'}}></div></div>
               <div className="bar"><div className="bar-fill" style={{height: '60%'}}></div></div>
            </div>
            <div className="savings-footer">
              <span>Total Trips: {stats.totalTrips}</span>
              <span>Active: {stats.activeRides}</span>
            </div>
          </div>
        </div>

        {/* Top Right: Trust & Safety */}
        <div className="bento-card col-span-1 row-span-2 trust-card">
          <div className="card-header">
            <h3>Trust & Safety</h3>
          </div>
          <div className="trust-content">
             <div className="shield-icon"><i className="fas fa-shield-check"></i></div>
             <div className="trust-profile">
               {profile?.avatar_url ? (
                 <img src={profile.avatar_url} alt="Profile" className="trust-avatar" onError={(e) => { e.target.onerror = null; e.target.src = 'https://ui-avatars.com/api/?name=' + (profile?.full_name || 'User') + '&background=d4af37&color=050b14'; }} />
               ) : (
                 <div className="trust-avatar" style={{display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'var(--accent-gold)', color: '#050b14', fontSize: '1.5rem'}}>
                   <i className="fas fa-user"></i>
                 </div>
               )}
               <div className="trust-badge"><i className="fas fa-check-circle"></i></div>
             </div>
             
             <ul className="trust-list">
               <li className={profile?.id_verified ? 'verified' : ''}>
                 <i className="fas fa-id-card"></i> {profile?.id_verified ? 'ID Verified' : 'ID Not Verified'}
               </li>
               <li className={profile?.background_check_clear ? 'verified' : ''}>
                 <i className="fas fa-search"></i> {profile?.background_check_clear ? 'Background Check: Clear' : 'Background Check: Pending'}
               </li>
               <li className="rating"><i className="fas fa-star"></i> Community Rating: 4.9 Stars</li>
             </ul>

             <div className="trust-buttons">
               <button className="trust-btn"><i className="fas fa-headset"></i> 24/7 Support <i className="fas fa-chevron-right right-icon"></i></button>
               <button className="trust-btn danger"><i className="fas fa-phone-alt"></i> SOS Button <i className="fas fa-chevron-right right-icon"></i></button>
             </div>
          </div>
        </div>

        {/* Bottom Left: Current Ride */}
        <div className="bento-card col-span-1 current-ride-card">
           <div className="card-header">
            <h3>Current Ride</h3>
            <i className="fas fa-chevron-right"></i>
          </div>
          <div className="current-ride-content">
            <h4 className="vehicle-name">Sarah's Toyota Prius</h4>
            <span className="badge-active">Active</span>
            
            <div className="ride-route-mini">
              <div className="point"><div className="dot"></div> Home</div>
              <div className="point"><div className="dot dest"></div> Office</div>
            </div>
            
            <div className="ride-etas">
              <div><span className="eta-label">Route</span><span className="eta-value">10 mins</span></div>
              <div><span className="eta-label">ETA</span><span className="eta-value">12 mins</span></div>
            </div>
          </div>
        </div>

        {/* Bottom Middle: Active Carpool Routes */}
        <div className="bento-card col-span-2 active-routes-card">
           <div className="card-header">
            <h3>Active Carpool Routes</h3>
          </div>
          <div className="active-routes-content">
             {/* Abstract Map Background via CSS */}
             <div className="routes-overlay">
               <span className="routes-count">{stats.activeRides} Active Carpools</span>
             </div>
          </div>
        </div>

        {/* Bottom Right: Activity Feed */}
        <div className="bento-card col-span-1 activity-card">
          <div className="card-header">
            <h3>Ride Activity Feed</h3>
            <i className="fas fa-ellipsis-h"></i>
          </div>
          <div className="activity-list">
            {recentRides.length === 0 ? (
              <p className="no-activity-text">No rides posted yet.</p>
            ) : (
              recentRides.map(ride => (
                <div key={ride.id} className="activity-item">
                  <div className="activity-icon"><i className="fas fa-car"></i></div>
                  <div className="activity-text">
                    <h4>{ride.profiles?.full_name || 'Driver'} posted a ride</h4>
                    <p>{ride.origin.split(',')[0]} to {ride.destination.split(',')[0]}</p>
                  </div>
                  <div className="activity-time">Just now</div>
                </div>
              ))
            )}
            
            <div className="activity-item message-item">
              <div className="activity-icon msg"><i className="fas fa-comment"></i></div>
              <div className="activity-text">
                <h4>System Message</h4>
                <p>Welcome to your new dashboard!</p>
              </div>
              <div className="activity-time">2m ago</div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
