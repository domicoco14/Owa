import React from 'react';
import './DualCTA.css';

const DualCTA = () => {
  return (
    <section className="dual-cta-section">
      <div className="dual-cta-container">
        
        {/* Driver Side */}
        <div className="cta-pane cta-driver animate-fade-in-up">
          <div className="cta-pane-bg driver-bg"></div>
          <div className="cta-pane-overlay"></div>
          <div className="cta-content">
            <div className="cta-icon">🚗</div>
            <h2>EARN WHILE YOU DRIVE</h2>
            <p>
              Turn your daily commute into extra income. Set your route, schedule your ride, and let passengers join.
            </p>
            <button className="btn btn-gold btn-large">START DRIVING</button>
          </div>
        </div>

        {/* Rider Side */}
        <div className="cta-pane cta-rider animate-fade-in-up delay-200">
          <div className="cta-pane-bg rider-bg"></div>
          <div className="cta-pane-overlay rider-overlay"></div>
          <div className="cta-content">
            <div className="cta-icon">👥</div>
            <h2>RIDE SMARTER FOR LESS</h2>
            <p>
              Skip expensive fares. Book affordable rides and always have a seat waiting.
            </p>
            <button className="btn btn-primary btn-large">FIND RIDES</button>
          </div>
        </div>

      </div>
    </section>
  );
};

export default DualCTA;
