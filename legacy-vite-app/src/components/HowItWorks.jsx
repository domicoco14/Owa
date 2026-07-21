import React from 'react';
import './HowItWorks.css';

const HowItWorks = () => {
  const steps = [
    {
      number: '01',
      title: 'BOOK OR CREATE A RIDE',
      description: 'Search for a ride or create your own in seconds.',
      icon: '🔍'
    },
    {
      number: '02',
      title: 'PICK TIME & LOCATION',
      description: 'Choose from nearby pickup points and fixed schedules.',
      icon: '📍'
    },
    {
      number: '03',
      title: 'SHARE & SAVE',
      description: 'Split the cost with others and enjoy a smooth ride.',
      icon: '👥'
    }
  ];

  return (
    <section id="how-it-works" className="how-section">
      <div className="container">
        <div className="section-header text-center">
          <div className="badge-small">THE PROCESS</div>
          <h2 className="section-title text-dark">HOW SHRIDE WORKS</h2>
        </div>

        <div className="steps-container">
          {/* Connector Line */}
          <div className="connecting-line"></div>

          {steps.map((step, index) => (
            <div className={`step-card delay-${(index + 1) * 100}`} key={index}>
              <div className="step-card-inner glass-panel-light">
                <div className="step-badge">{step.number}</div>
                <div className="step-icon-wrapper">
                  <span className="step-icon">{step.icon}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
