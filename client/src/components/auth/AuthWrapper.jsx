import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import Login from './Login';
import Register from './Register';
import ForgotPassword from './ForgotPassword';
import ResetPassword from './ResetPassword';
import EmailVerification from './EmailVerification';

const AuthWrapper = () => {
  const [currentView, setCurrentView] = useState('login');
  const [urlParams, setUrlParams] = useState(null);
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    // Check URL parameters for special routes
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    
    if (window.location.pathname === '/verify-email' && token) {
      setCurrentView('verify-email');
      setUrlParams({ token });
    } else if (window.location.pathname === '/reset-password' && token) {
      setCurrentView('reset-password');
      setUrlParams({ token });
    }
  }, []);

  const handleAuthSuccess = (user) => {
    // Clear URL parameters and redirect to main app
    window.history.replaceState({}, document.title, '/');
    // The App component will handle the redirect to dashboard
  };

  const switchToLogin = () => {
    setCurrentView('login');
    window.history.replaceState({}, document.title, '/');
  };

  const switchToRegister = () => {
    setCurrentView('register');
  };

  const switchToForgotPassword = () => {
    setCurrentView('forgot-password');
  };

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <h2>🏥 Pancreatic Cancer Analysis</h2>
            <p>Loading...</p>
          </div>
          <div className="loading-spinner-container" style={{ textAlign: 'center', padding: '40px' }}>
            <div className="loading-spinner"></div>
          </div>
        </div>
      </div>
    );
  }

  // If user is authenticated, don't show auth forms
  if (isAuthenticated) {
    return null; // App component will handle routing to dashboard
  }

  // Render appropriate auth component based on current view
  switch (currentView) {
    case 'register':
      return <Register onSwitchToLogin={switchToLogin} />;
    
    case 'forgot-password':
      return <ForgotPassword onSwitchToLogin={switchToLogin} />;
    
    case 'reset-password':
      return (
        <ResetPassword 
          token={urlParams?.token} 
          onSuccess={switchToLogin} 
        />
      );
    
    case 'verify-email':
      return (
        <EmailVerification 
          token={urlParams?.token} 
          onSuccess={handleAuthSuccess} 
        />
      );
    
    case 'login':
    default:
      return (
        <Login 
          onSwitchToRegister={switchToRegister}
          onSwitchToForgotPassword={switchToForgotPassword}
        />
      );
  }
};

export default AuthWrapper;