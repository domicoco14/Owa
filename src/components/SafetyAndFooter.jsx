import React from 'react';
import { Link } from 'react-router-dom';
import './SafetyAndFooter.css';

const SafetyAndFooter = () => {
  const safetyFeatures = [
    {
      title: 'Verified users for safer rides',
      icon: '🛡️'
    },
    {
      title: 'Predictable schedules you can rely on',
      icon: '🕒'
    },
    {
      title: 'Transparent pricing—no surprises',
      icon: '⭐'
    }
  ];

  return (
    <>
      <section id="safety" className="safety-section">
        <div className="container">
          
          <div className="safety-top-row">
            <div className="safety-header-content animate-fade-in-up">
              <div className="badge-small outline-badge-gold">YOUR SAFETY FIRST</div>
              <h2 className="section-title text-dark">
                SAFE, RELIABLE, <br/>AND BUILT FOR YOU
              </h2>
            </div>
            
            <div className="safety-header-image animate-fade-in-up delay-200">
              <img src="/commuter.png" alt="9-to-5 commuter waiting for a ride" className="commuter-img" />
            </div>
          </div>

          <div className="safety-grid">
            {safetyFeatures.map((item, index) => (
              <div className={`safety-item delay-${(index + 1) * 100}`} key={index}>
                <div className="safety-icon">{item.icon}</div>
                <p className="safety-text">{item.title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer Massive CTA */}
      <section className="footer-cta-section">
        <div className="footer-cta-bg"></div>
        <div className="container">
          <div className="footer-cta-content animate-fade-in-up">
            <h2>START SHARING RIDES TODAY</h2>
            <p>Join Shride and make your daily commute easier, cheaper, and better.</p>
            <Link to="/auth?mode=signup" className="btn btn-gold btn-large">GET STARTED</Link>
          </div>
        </div>
      </section>

      {/* Actual Footer */}
      <footer id="about" className="main-footer">
        <div className="container footer-top-grid">
          
          <div className="footer-brand-col">
            <div className="footer-logo" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <img src="/Shride_logo.jpeg" alt="Shride Logo" style={{ height: '40px', width: 'auto', borderRadius: '6px' }} />
              <h2>Shride</h2>
            </div>
            <p className="footer-desc">
              Nigeria's premier ride-sharing platform. Empowering daily commuters with reliable, affordable, and scheduled urban transport.
            </p>
            <div className="social-icons">
              <a href="#" className="social-icon">𝕏</a>
              <a href="#" className="social-icon">f</a>
              <a href="#" className="social-icon">in</a>
            </div>
          </div>

          <div className="footer-links-col">
            <h4 className="footer-heading">Product</h4>
            <a href="#features">Features</a>
            <a href="#how-it-works">How it Works</a>
            <a href="#safety">Safety</a>
            <a href="#">FAQ</a>
          </div>

          <div className="footer-links-col">
            <h4 className="footer-heading">Company</h4>
            <a href="#">About Us</a>
            <a href="#contact">Contact</a>
            <a href="#">Privacy Policy</a>
            <a href="#">Terms of Service</a>
            
            <div id="contact" className="footer-contact-info">
              <p><strong>Call us:</strong> +234 903 972 5859</p>
              <p><strong>Email us:</strong> drive.shareride@gmail.com</p>
            </div>
          </div>

        </div>
        
        <div className="container">
          <div className="footer-copyright">
            <p>© {new Date().getFullYear()} Shride. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </>
  );
};

export default SafetyAndFooter;
