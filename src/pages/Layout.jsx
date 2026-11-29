import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const links = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/live', label: 'Live Vision' },
  { to: '/history', label: 'History' },
  { to: '/analytics', label: 'Analytics' },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-2">
          <div className="text-xl font-bold">VisionAid</div>
          <nav className="flex gap-1 flex-wrap">
            {links.map(l => (
              <NavLink key={l.to} to={l.to}
                className={({ isActive }) => `px-3 py-2 rounded ${isActive ? 'bg-slate-700' : 'hover:bg-slate-800'}`}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-300">{user?.name}</span>
            <button onClick={() => { logout(); navigate('/'); }}
              className="text-sm bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded">Logout</button>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto p-4"><Outlet /></main>
    </div>
  );
}