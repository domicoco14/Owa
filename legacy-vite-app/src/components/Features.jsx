import React from 'react';
import './Features.css';

const Features = () => {
  const featureList = [
    {
      title: 'Cost Effective',
      description: 'Save up to 40% on your daily commute compared to traditional ride-hailing services or driving alone.',
      icon: '💰'
    },
    {
      title: 'Scheduled Reliability',
      description: 'Book rides days or weeks in advance. Know exactly when you leave and when you arrive.',
      icon: '⏰'
    },
    {
      title: 'Verified Professionals',
      description: 'Every user is background-checked and corporate-verified for a safe, trustworthy environment.',
      icon: '🛡️'
    },
    {
      title: 'Eco-Friendly',
      description: 'By filling empty seats, we collectively reduce carbon emissions and ease city traffic.',
      icon: '🌍'
    }
  ];

  return (
    <section id="features" className="features-section">
      <div className="container">
        
        <div className="features-header">
          <h2 className="section-title text-white">Why Choose Shride?</h2>
          <p className="section-subtitle text-white-muted">Built from the ground up for the ultimate commuting experience.</p>
        </div>

        <div className="features-grid">
          {featureList.map((feature, index) => (
            <div className="feature-item" key={index}>
              <div className="feature-icon">{feature.icon}</div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-desc">{feature.description}</p>
            </div>
          ))}
        </div>
        
        <div className="features-cta-banner">
          <div className="banner-content">
            <h3>Ready to transform your commute?</h3>
            <p>Join the waitlist today and get your first week of rides on us.</p>
          </div>
          <button className="btn btn-gold banner-btn">Get Started Now</button>
        </div>
      </div>
    </section>
  );
};

export default Features;
