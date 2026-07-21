import React from 'react';
import './FeaturesGrid.css';

const FeaturesGrid = () => {
  const featureList = [
    {
      title: 'RIDE SHARING & COST SPLITTING',
      description: 'Only pay a fraction of the fare by sharing empty seats.',
      icon: '$$'
    },
    {
      title: 'SCHEDULED RIDES',
      description: 'Plan ahead with fixed ride times—no last-minute stress.',
      icon: '🕒'
    },
    {
      title: 'SMART PICKUP POINTS',
      description: 'Meet at convenient locations without unnecessary detours.',
      icon: '📍'
    },
    {
      title: 'OPTIMIZED ROUTES',
      description: 'Travel efficiently with smart route matching.',
      icon: '🗺️'
    }
  ];

  return (
    <section id="features" className="features-grid-section">
      <div className="container">
        
        <div className="section-header text-center">
          <div className="badge-small outline-badge">FEATURES</div>
          <h2 className="section-title text-white">
            EVERYTHING YOU NEED FOR <br/><span className="highlight-gold">BETTER COMMUTES</span>
          </h2>
        </div>

        <div className="features-grid-container">
          {featureList.map((feature, index) => (
            <div className={`feature-grid-item delay-${(index + 1) * 100}`} key={index}>
              <div className="feature-grid-icon">{feature.icon}</div>
              <h3 className="feature-grid-title">{feature.title}</h3>
              <p className="feature-grid-desc">{feature.description}</p>
            </div>
          ))}
        </div>
        
      </div>
    </section>
  );
};

export default FeaturesGrid;
