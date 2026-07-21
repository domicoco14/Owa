import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import './AuthPage.css';

const AuthPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isRightPanelActive, setIsRightPanelActive] = useState(searchParams.get('mode') === 'signup');
  const [loading, setLoading] = useState(false);
  
  useEffect(() => {
    if (searchParams.get('mode') === 'signup') {
      setIsRightPanelActive(true);
    } else {
      setIsRightPanelActive(false);
    }
  }, [searchParams]);
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // If a user happens to already be logged in, redirect them
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate('/dashboard');
      }
    });
  }, [navigate]);

  const handleSocialLogin = async (provider) => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider,
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });
      if (error) throw error;
    } catch (error) {
      alert(error.error_description || error.message);
      setLoading(false);
    }
  };

  const handleAuth = async (e, type) => {
    e.preventDefault();
    setLoading(true);
    try {
      let result;
      if (type === 'signup') {
        result = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            }
          }
        });
        if (result.error) throw result.error;
        alert('Check your email for the confirmation link!');
      } else {
        result = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (result.error) throw result.error;
        navigate('/dashboard');
      }
    } catch (error) {
      alert(error.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      
      {/* Back to Home Button */}
      <Link to="/" className="back-btn">
        <span>← Back to Home</span>
      </Link>

      <div className={`auth-container ${isRightPanelActive ? 'right-panel-active' : ''}`}>
        
        {/* Sign Up Container */}
        <div className="form-container sign-up-container">
          <form className="auth-form" onSubmit={(e) => handleAuth(e, 'signup')}>
            <h1>Create Account</h1>
            <div className="social-container">
              <button 
                type="button" 
                onClick={() => handleSocialLogin('facebook')} 
                className="social facebook" 
                disabled={loading}
                title="Sign up with Facebook"
              >
                <i className="fab fa-facebook-f"></i>
              </button>
              <button 
                type="button" 
                onClick={() => handleSocialLogin('google')} 
                className="social google" 
                disabled={loading}
                title="Sign up with Google"
              >
                <i className="fab fa-google"></i>
              </button>
              <button type="button" className="social linkedin"><i className="fab fa-linkedin-in"></i></button>
            </div>
            <span>or use your email for registration</span>
            <input 
              type="text" 
              placeholder="Full Name" 
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required 
            />
            <input 
              type="email" 
              placeholder="Email Address" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required 
            />
            <div className="password-input-wrapper">
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="Password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
              <button 
                type="button" 
                className="eye-btn" 
                onClick={() => setShowPassword(!showPassword)}
                tabIndex="-1"
              >
                <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
            <button className="btn btn-gold auth-btn" disabled={loading}>
              {loading ? 'Processing...' : 'Sign Up'}
            </button>
          </form>
        </div>

        {/* Sign In Container */}
        <div className="form-container sign-in-container">
          <form className="auth-form" onSubmit={(e) => handleAuth(e, 'signin')}>
            <h1>Sign in</h1>
            <div className="social-container">
              <button 
                type="button" 
                onClick={() => handleSocialLogin('facebook')} 
                className="social facebook" 
                disabled={loading}
                title="Sign in with Facebook"
              >
                <i className="fab fa-facebook-f"></i>
              </button>
              <button 
                type="button" 
                onClick={() => handleSocialLogin('google')} 
                className="social google" 
                disabled={loading}
                title="Sign in with Google"
              >
                <i className="fab fa-google"></i>
              </button>
              <button type="button" className="social linkedin"><i className="fab fa-linkedin-in"></i></button>
            </div>
            <span>or use your account</span>
            <input 
              type="email" 
              placeholder="Email Address" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required 
            />
            <div className="password-input-wrapper">
              <input 
                type={showPassword ? "text" : "password"} 
                placeholder="Password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
              />
              <button 
                type="button" 
                className="eye-btn" 
                onClick={() => setShowPassword(!showPassword)}
                tabIndex="-1"
              >
                <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
            <a href="#" className="forgot-password">Forgot your password?</a>
            <button className="btn btn-primary auth-btn" disabled={loading}>
              {loading ? 'Processing...' : 'Sign In'}
            </button>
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
