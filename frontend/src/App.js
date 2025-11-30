import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import Landing from './pages/Landing';
import SearchPage from './pages/SearchPage';
import Dashboard from './pages/Dashboard';
import '@/App.css';
import { Toaster } from '@/components/ui/sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Create axios instance
export const api = axios.create({
  baseURL: API,
  withCredentials: true
});

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
    handleSessionId();
  }, []);

  const handleSessionId = async () => {
    const fragment = window.location.hash;
    const params = new URLSearchParams(fragment.substring(1));
    const sessionId = params.get('session_id');

    if (sessionId) {
      try {
        const response = await api.post('/auth/session', null, {
          headers: { 'X-Session-ID': sessionId }
        });
        
        setUser(response.data.user);
        window.location.hash = '';
        window.location.href = '/dashboard';
      } catch (error) {
        console.error('Auth error:', error);
      }
    }
  };

  const checkAuth = async () => {
    try {
      const response = await api.get('/auth/me');
      setUser(response.data);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
      setUser(null);
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0066FF] mx-auto"></div>
          <p className="mt-4 text-[#64748B]">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <Toaster position="top-center" />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing user={user} />} />
          <Route path="/search" element={<SearchPage user={user} logout={logout} />} />
          <Route 
            path="/dashboard" 
            element={user ? <Dashboard user={user} logout={logout} /> : <Navigate to="/" replace />} 
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
