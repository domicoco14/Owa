import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import LocationAutocomplete from '../components/LocationAutocomplete';
import './OfferRide.css';

const OfferRide = () => {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departureTime, setDepartureTime] = useState('');
  const [availableSeats, setAvailableSeats] = useState(3);
  const [pricePerSeat, setPricePerSeat] = useState(50);
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!origin || !destination || !departureTime) {
      alert('Please fill out all required fields.');
      return;
    }

    setLoading(true);
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error('You must be logged in to offer a ride.');

      const newRide = {
        driver_id: user.id,
        origin,
        destination,
        departure_time: new Date(departureTime).toISOString(),
        available_seats: availableSeats,
        price_per_seat: pricePerSeat,
        status: 'open',
      };

      const { error } = await supabase.from('rides').insert([newRide]);
      if (error) throw error;

      alert('Ride posted successfully!');
      navigate('/dashboard');
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="offer-ride-wrapper">
      <nav className="dashboard-nav">
        <Link to="/dashboard" className="logo" style={{ textDecoration: 'none' }}>ShareRide</Link>
        <div className="nav-right">
          <Link to="/dashboard" className="back-btn-simple">Cancel</Link>
        </div>
      </nav>

      <main className="offer-ride-content">
        <div className="offer-card">
          <h2>Offer a Ride</h2>
          <p className="subtitle">Share your commute, reduce emissions, and earn money.</p>

          <form onSubmit={handleSubmit} className="offer-form">
            <div className="form-group">
              <label>Origin (Leaving from)</label>
              <LocationAutocomplete 
                placeholder="Enter pickup location"
                value={origin}
                onChange={setOrigin}
              />
            </div>

            <div className="form-group">
              <label>Destination (Going to)</label>
              <LocationAutocomplete 
                placeholder="Enter drop-off location"
                value={destination}
                onChange={setDestination}
              />
            </div>

            <div className="form-row">
              <div className="form-group half-width">
                <label>Date & Time</label>
                <input
                  type="datetime-local"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group half-width">
                <label>Available Seats</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={availableSeats}
                  onChange={(e) => setAvailableSeats(Number(e.target.value))}
                  required
                />
              </div>

              <div className="form-group half-width">
                <label>Price per Seat ($)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={pricePerSeat}
                  onChange={(e) => setPricePerSeat(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-gold submit-btn" disabled={loading}>
              {loading ? 'Posting...' : 'Post Ride'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default OfferRide;
