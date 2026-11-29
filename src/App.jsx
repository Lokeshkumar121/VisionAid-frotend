import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Layout from './pages/Layout';
import Dashboard from './pages/Dashboard';
import LiveVision from './pages/LiveVision';
import History from './pages/History';
import Analytics from './pages/Analytics';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8">Loading...</div>;
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/auth" element={<Auth />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/live" element={<LiveVision />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/:id" element={<History />} />
        <Route path="/analytics" element={<Analytics />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}