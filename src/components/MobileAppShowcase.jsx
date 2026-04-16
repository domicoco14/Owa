import React from 'react';
import './MobileAppShowcase.css';

const MobileAppShowcase = () => {
  return (
    <section className="app-showcase-section">
      <div className="container app-container-flex">
        
        <div className="app-content animate-fade-in-up">
          <div className="badge-small outline-badge-blue">MOBILE APP</div>
          <h2 className="section-title text-dark">
            DESIGNED FOR YOUR <br/>DAILY ROUTINE
          </h2>
          <p className="app-subtitle">
            Book rides, track routes, and manage your trips — all in one simple, powerful application.
          </p>
          
          <ul className="app-features-list">
            <li><span className="check-icon">✓</span> Real-time ride tracking</li>
            <li><span className="check-icon">✓</span> Instant booking confirmations</li>
            <li><span className="check-icon">✓</span> Secure in-app payments</li>
            <li><span className="check-icon">✓</span> Driver & passenger ratings</li>
          </ul>

          <div className="app-download-buttons">
            <button className="download-btn apple-btn">
              <span className="icon">🍎</span> Download on the App Store
            </button>
            <button className="download-btn google-btn">
              <span className="icon">▶️</span> Get it on Google Play
            </button>
          </div>
        </div>

        <div className="app-visual animate-fade-in-up delay-200">
          {/* We use our generated mock up image here */}
          <div className="phone-mockup">
            <img src="/app-mockup.png" alt="Shride App Mockup" className="mockup-img" />
            <div className="mockup-glow"></div>
          </div>
        </div>

      </div>
    </section>
  );
};

export default MobileAppShowcase;
