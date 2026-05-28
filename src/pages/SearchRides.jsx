import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import LocationAutocomplete from '../components/LocationAutocomplete';
import './SearchRides.css';

const SearchRides = () => {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState('');
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSearched(true);
    
    try {
      let query = supabase
        .from('rides')
        .select(`
          *,
          profiles:driver_id (full_name, avatar_url)
        `)
        .eq('status', 'open');

      if (origin) query = query.ilike('origin', `%${origin.split(',')[0]}%`);
      if (destination) query = query.ilike('destination', `%${destination.split(',')[0]}%`);
      
      // Filter by date if provided
      if (date) {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);
        
        query = query.gte('departure_time', startOfDay.toISOString())
                     .lte('departure_time', endOfDay.toISOString());
      }

      const { data, error } = await query;
      
      if (error) throw error;
      setRides(data || []);
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (timestamp) => {
    const d = new Date(timestamp);
    return d.toLocaleDateString() + ' at ' + d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
  };

  return (
    <div className="search-ride-wrapper">
      <nav className="dashboard-nav">
        <Link to="/dashboard" className="logo" style={{ textDecoration: 'none' }}>ShareRide</Link>
        <div className="nav-right">
          <Link to="/dashboard" className="back-btn-simple">Back to Dashboard</Link>
        </div>
      </nav>

      <main className="search-ride-content">
        <div className="search-header">
          <h2>Where do you want to go?</h2>
          
          <form onSubmit={handleSearch} className="search-bar-form">
            <div className="search-inputs">
              <div className="input-container custom-autocomplete-container">
                <LocationAutocomplete
                  icon={<i className="fas fa-map-marker-alt"></i>}
                  placeholder="Leaving from..."
                  value={origin}
                  onChange={setOrigin}
                />
              </div>
              
              <div className="divider"></div>

              <div className="input-container custom-autocomplete-container">
                <LocationAutocomplete
                  icon={<i className="fas fa-location-arrow"></i>}
                  placeholder="Going to..."
                  value={destination}
                  onChange={setDestination}
                />
              </div>
              
              <div className="divider"></div>

              <div className="input-container date-container">
                <i className="far fa-calendar-alt"></i>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
            </div>
            
            <button type="submit" className="btn btn-primary search-btn" disabled={loading}>
              {loading ? 'Searching...' : 'Search'}
            </button>
          </form>
        </div>

        <div className="results-section">
          {loading && <p className="status-text">Finding the best rides for you...</p>}
          
          {!loading && searched && rides.length === 0 && (
            <div className="empty-state">
              <span className="empty-icon">🚙</span>
              <h3>No rides found</h3>
              <p>We couldn't find any rides matching your search. Try different dates or broader locations.</p>
            </div>
          )}

          {!loading && rides.length > 0 && (
            <div className="rides-list">
              <h3 className="results-title">{rides.length} Rides Available</h3>
              {rides.map(ride => (
                <div key={ride.id} className="ride-result-card">
                  <div className="ride-header">
                    <div className="driver-info">
                      <img 
                        src={ride.profiles?.avatar_url || 'https://via.placeholder.com/40'} 
                        alt="Driver" 
                        className="driver-avatar"
                      />
                      <span className="driver-name">{ride.profiles?.full_name || 'Anonymous Driver'}</span>
                    </div>
                    <div className="ride-price">${ride.price_per_seat}</div>
                  </div>
                  
                  <div className="ride-route">
                    <div className="route-point origin">
                      <div className="dot"></div>
                      <p>{ride.origin}</p>
                    </div>
                    <div className="route-line"></div>
                    <div className="route-point destination">
                      <div className="dot destination-dot"></div>
                      <p>{ride.destination}</p>
                    </div>
                  </div>
                  
                  <div className="ride-footer">
                    <div className="ride-details">
                      <span><i className="far fa-calendar"></i> {formatDateTime(ride.departure_time)}</span>
                      <span><i className="fas fa-users"></i> {ride.available_seats} seats left</span>
                    </div>
                    <button className="btn btn-gold book-btn">Book Seat</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SearchRides;
