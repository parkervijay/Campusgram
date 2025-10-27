import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

// Components
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import Layout from './components/layout/Layout';
import Profile from './pages/Profile';
import Electives from './pages/Electives';
import Campus from './pages/Campus';
import Community from './pages/Community';
import LoadingSpinner from './components/ui/LoadingSpinner';

// Hooks
import { useAuth } from './hooks/useAuth';

function App() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen bg-cream">
        <AnimatePresence mode="wait">
          <Routes>
            {/* Public Routes */}
            <Route 
              path="/login" 
              element={
                isAuthenticated ? <Navigate to="/" replace /> : <Login />
              } 
            />
            <Route 
              path="/register" 
              element={
                isAuthenticated ? <Navigate to="/" replace /> : <Register />
              } 
            />
            
            {/* Protected Routes */}
            <Route
              path="/*"
              element={
                isAuthenticated ? (
                  <Layout>
                    <Routes>
                      <Route path="/" element={<Navigate to="/campus" replace />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/electives" element={<Electives />} />
                      <Route path="/campus" element={<Campus />} />
                      <Route path="/community" element={<Community />} />
                    </Routes>
                  </Layout>
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />
          </Routes>
        </AnimatePresence>
        
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#FAF3E0',
              color: '#5C4033',
              border: '1px solid #5C4033',
              borderRadius: '12px',
            },
            success: {
              iconTheme: {
                primary: '#6B46C1',
                secondary: '#FAF3E0',
              },
            },
            error: {
              iconTheme: {
                primary: '#F97316',
                secondary: '#FAF3E0',
              },
            },
          }}
        />
      </div>
    </Router>
  );
}

export default App;
