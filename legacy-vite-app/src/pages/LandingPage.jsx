import React, { useEffect } from 'react';
import HeroSection from '../components/HeroSection';
import HowItWorks from '../components/HowItWorks';
import FeaturesGrid from '../components/FeaturesGrid';
import DualCTA from '../components/DualCTA';
import MobileAppShowcase from '../components/MobileAppShowcase';
import SafetyAndFooter from '../components/SafetyAndFooter';

function LandingPage() {
  // Intersection observer for sleek scroll animations
  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '0px',
      threshold: 0.15 // trigger when 15% visible
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-fade-in-up');
          // Once animated, prevent it from hiding again if you don't want repeat animations
          observer.unobserve(entry.target);
        }
      });
    }, observerOptions);

    // Grab all elements that should animate and set initial states
    const hiddenElements = document.querySelectorAll('.step-card, .feature-grid-item, .safety-item');
    hiddenElements.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      el.classList.add('transition-target');
      observer.observe(el);
    });

    // Add a global style rule dynamically to handle the applied animation
    const style = document.createElement('style');
    style.innerHTML = `
      .transition-target.animate-fade-in-up {
        animation: fadeInUp 0.8s cubic-bezier(0.25, 0.8, 0.25, 1) forwards;
      }
    `;
    document.head.appendChild(style);

    return () => {
      observer.disconnect();
      document.head.removeChild(style);
    };
  }, []);

  return (
    <div className="app-container">
      <HeroSection />
      <HowItWorks />
      <FeaturesGrid />
      <DualCTA />
      <MobileAppShowcase />
      <SafetyAndFooter />
    </div>
  );
}

export default LandingPage;
