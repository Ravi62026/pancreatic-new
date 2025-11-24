import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Navbar from "./components/Navbar";
import Home from "./components/Home";
import About from "./components/About";

import Dashboard from "./components/Dashboard";
import History from "./components/History";
import AuthWrapper from "./components/auth/AuthWrapper";
import Footer from "./components/Footer";
import AIAssistant from "./components/AIAssistant";
import BiomarkerAnalysis from "./components/analysis/BiomarkerAnalysis";
import ImageAnalysis from "./components/analysis/ImageAnalysis";
import FusionAnalysis from "./components/analysis/FusionAnalysis";
import VisualOverlaying from "./components/analysis/VisualOverlaying";
import ModelReport from "./components/ModelReport";
import ModelComparison from "./components/ModelComparison";
import "./App.css";

// Protected Route Component
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="w-10 h-10 border-4 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
        <p className="mt-4 text-lg font-medium text-gray-600">Loading...</p>
      </div>
    );
  }
  
  return isAuthenticated ? children : <Navigate to="/auth" replace />;
}

// Public Route Component (redirect to dashboard if authenticated)
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="w-10 h-10 border-4 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
        <p className="mt-4 text-lg font-medium text-gray-600">Loading...</p>
      </div>
    );
  }
  
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
}

function AppContent() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          
          
          {/* Auth Routes (redirect to dashboard if authenticated) */}
          <Route path="/auth" element={
            <PublicRoute>
              <AuthWrapper />
            </PublicRoute>
          } />
          
          {/* Email Verification Route */}
          <Route path="/verify-email" element={<AuthWrapper />} />
          
          {/* Password Reset Route */}
          <Route path="/reset-password" element={<AuthWrapper />} />
          
          {/* Protected Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/history" element={
            <ProtectedRoute>
              <History />
            </ProtectedRoute>
          } />
          
          <Route path="/analysis/biomarker" element={
            <ProtectedRoute>
              <BiomarkerAnalysis />
            </ProtectedRoute>
          } />
          
          <Route path="/analysis/image" element={
            <ProtectedRoute>
              <ImageAnalysis />
            </ProtectedRoute>
          } />
          
          <Route path="/analysis/fusion" element={
            <ProtectedRoute>
              <FusionAnalysis />
            </ProtectedRoute>
          } />
          
          <Route path="/analysis/visual-overlaying" element={
            <ProtectedRoute>
              <VisualOverlaying />
            </ProtectedRoute>
          } />
          
          <Route path="/model-report" element={
            <ProtectedRoute>
              <ModelReport />
            </ProtectedRoute>
          } />
          
          <Route path="/model-comparison" element={
            <ProtectedRoute>
              <ModelComparison />
            </ProtectedRoute>
          } />
          
          {/* Catch all route - redirect to home */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      {/* AI Assistant - Always visible on all pages */}
      <AIAssistant />
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="font-sans antialiased">
          <AppContent />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
