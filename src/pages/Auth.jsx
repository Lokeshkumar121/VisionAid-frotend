import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';

export default function Auth() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'login' ? 'login' : 'register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const path = mode === 'register' ? '/auth/register' : '/auth/login';
      const payload = mode === 'register' ? { name, email, password } : { email, password };
      const r = await api.post(path, payload);
      login(r.data.token, r.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-slate-800 rounded-xl p-8">
        <Link to="/" className="text-2xl font-bold block mb-6">VisionAid</Link>
        <h2 className="text-2xl font-semibold mb-4">
          {mode === 'register' ? 'Create account' : 'Login'}
        </h2>
        <form onSubmit={submit} className="space-y-4">
          {mode === 'register' && (
            <input className="w-full px-4 py-3 rounded bg-slate-700 text-white"
              placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
          )}
          <input type="email" className="w-full px-4 py-3 rounded bg-slate-700 text-white"
            placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
          <input type="password" className="w-full px-4 py-3 rounded bg-slate-700 text-white"
            placeholder="Password" value={password} onChange={e => setPassword(e.target.value)}
            required minLength={6} />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button className="w-full bg-blue-600 hover:bg-blue-700 py-3 rounded font-semibold disabled:opacity-50"
            disabled={loading}>
            {loading ? 'Please wait...' : mode === 'register' ? 'Register' : 'Login'}
          </button>
        </form>
        <p className="mt-4 text-sm text-slate-400">
          {mode === 'register' ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button className="text-blue-400 underline"
            onClick={() => setMode(mode === 'register' ? 'login' : 'register')}>
            {mode === 'register' ? 'Login' : 'Register'}
          </button>
        </p>
      </div>
    </div>
  );
}