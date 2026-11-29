import React, { useState } from 'react';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [mode, setMode] = useState('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'register' ? '/api/v1/users/register' : '/api/v1/users/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || data.detail || 'Authentication failed');
        return;
      }
      if (data.user) {
        onAuthSuccess(data.user);
        setUsername('');
        setEmail('');
        setPassword('');
        onClose();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div
        className="w-full max-w-md rounded-2xl p-6 shadow-2xl border"
        style={{
          backgroundColor: 'var(--theme-light)',
          borderColor: 'var(--theme-mid)',
          color: 'var(--theme-deep)',
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-grotesk font-bold text-xl">
            {mode === 'login' ? 'Sign In to Desperado' : 'Create Your Account'}
          </h2>
          <button
            onClick={onClose}
            className="text-lg font-bold opacity-60 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div
          className="grid grid-cols-2 p-1 rounded-xl mb-5"
          style={{ backgroundColor: 'var(--theme-mid)' }}
        >
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            style={
              mode === 'login'
                ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                : {}
            }
            className="py-2 rounded-lg text-xs font-bold transition cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            style={
              mode === 'register'
                ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                : {}
            }
            className="py-2 rounded-lg text-xs font-bold transition cursor-pointer"
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider block mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your chess username"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm outline-none"
              style={{ borderColor: 'var(--theme-mid)' }}
            />
          </div>

          {mode === 'register' && (
            <div>
              <label className="text-xs font-bold uppercase tracking-wider block mb-1.5">
                Email (Optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm outline-none"
                style={{ borderColor: 'var(--theme-mid)' }}
              />
            </div>
          )}

          <div>
            <label className="text-xs font-bold uppercase tracking-wider block mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border text-sm outline-none"
              style={{ borderColor: 'var(--theme-mid)' }}
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-red-600 bg-red-100 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              backgroundColor: 'var(--theme-deep)',
              color: 'var(--theme-light)',
            }}
            className="w-full py-3 rounded-xl font-bold text-sm shadow-md hover:opacity-95 transition cursor-pointer"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
