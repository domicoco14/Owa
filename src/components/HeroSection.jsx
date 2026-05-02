import React from 'react';
import { Link } from 'react-router-dom';
import './HeroSection.css';

const HeroSection = () => {
  return (
    <section className="hero-section">
      {/* Dynamic Background */}
      <div className="hero-bg" style={{ backgroundImage: 'url(/bg.png)' }}></div>
      <div className="hero-overlay"></div>

      <div className="container hero-container">
        
        {/* Navigation */}
        <nav className="hero-nav animate-fade-in-up">
          <div className="logo text-white" style={{ display: 'flex', alignItems: 'center', marginLeft: '-10px' }}>
            <img src="/Shride_logo.jpeg" alt="Shride Logo" style={{ height: '54px', width: 'auto', borderRadius: '8px' }} />
          </div>
          <div className="nav-links" style={{ display: 'flex', gap: '50px', position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
            <a href="#how-it-works">How it Works</a>
            <a href="#features">Features</a>
            <a href="#safety">Safety</a>
            <a href="#about">About</a>
          </div>
          <div className="nav-actions" style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
            <Link to="/auth" className="btn btn-outline-light">Log in</Link>
            <Link to="/auth?mode=signup" className="btn btn-gold">Sign Up</Link>
          </div>
        </nav>

        {/* Main Content */}
        <div className="hero-content">
          <div className="hero-text-content">
            <h1 className="hero-heading animate-fade-in-up delay-100">
              SMARTER, <br/>
              <span className="highlight-gold">CHEAPER</span> <br/>
              DAILY COMMUTES
            </h1>
            <p className="hero-subtitle text-white animate-fade-in-up delay-200">
              Share rides, split costs, and get to work without the stress. Shride helps you plan your trips, save money, and travel smarter—every day.
            </p>
            <div className="hero-cta animate-fade-in-up delay-300">
              <Link to="/auth?mode=signup" className="btn btn-gold btn-large">FIND A RIDE</Link>
              <Link to="/auth?mode=signup" className="btn btn-outline-light btn-large" style={{ marginLeft: '16px' }}>OFFER A RIDE</Link>
            </div>
            <p className="hero-trust animate-fade-in-up delay-300">
              <span style={{color: 'var(--color-gold)'}}>✔</span> Trusted by daily commuters across the city
            </p>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="scroll-indicator animate-fade-in-up delay-300">
          <div className="mouse"></div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
