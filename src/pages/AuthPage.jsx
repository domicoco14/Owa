import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './AuthPage.css';

const AuthPage = () => {
  const [isRightPanelActive, setIsRightPanelActive] = useState(false);

  return (
    <div className="auth-page-wrapper">
      
      {/* Back to Home Button */}
      <Link to="/" className="back-btn">
        <span>← Back to Home</span>
      </Link>

      <div className={`auth-container ${isRightPanelActive ? 'right-panel-active' : ''}`}>
        
        {/* Sign Up Container */}
        <div className="form-container sign-up-container">
          <form className="auth-form" onSubmit={(e) => e.preventDefault()}>
            <h1>Create Account</h1>
            <div className="social-container">
              <a href="#" className="social"><i className="fab fa-facebook-f">f</i></a>
              <a href="#" className="social"><i className="fab fa-google">G</i></a>
              <a href="#" className="social"><i className="fab fa-linkedin-in">in</i></a>
            </div>
            <span>or use your email for registration</span>
            <input type="text" placeholder="Full Name" required />
            <input type="email" placeholder="Email Address" required />
            <input type="password" placeholder="Password" required />
            <button className="btn btn-gold auth-btn">Sign Up</button>
          </form>
        </div>

        {/* Sign In Container */}
        <div className="form-container sign-in-container">
          <form className="auth-form" onSubmit={(e) => e.preventDefault()}>
            <h1>Sign in</h1>
            <div className="social-container">
              <a href="#" className="social"><i className="fab fa-facebook-f">f</i></a>
              <a href="#" className="social"><i className="fab fa-google">G</i></a>
              <a href="#" className="social"><i className="fab fa-linkedin-in">in</i></a>
            </div>
            <span>or use your account</span>
            <input type="email" placeholder="Email Address" required />
            <input type="password" placeholder="Password" required />
            <a href="#" className="forgot-password">Forgot your password?</a>
            <button className="btn btn-primary auth-btn">Sign In</button>
          </form>
        </div>

        {/* Sliding Overlay Container */}
        <div className="overlay-container">
          <div className="overlay">
            
            <div className="overlay-panel overlay-left">
              <h2>Welcome Back!</h2>
              <p>Already have an account? Keep sharing rides with us by logging in with your personal info.</p>
              <button 
                className="btn btn-outline-light auth-btn ghost" 
                onClick={() => setIsRightPanelActive(false)}
              >
                Sign In
              </button>
            </div>
            
            <div className="overlay-panel overlay-right">
              <h2>Hello, Commuter!</h2>
              <p>Create an account to start sharing rides, splitting costs, and traveling smarter.</p>
              <button 
                className="btn btn-outline-light auth-btn ghost" 
                onClick={() => setIsRightPanelActive(true)}
              >
                Sign Up
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
