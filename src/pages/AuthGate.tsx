import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { Sparkles, Mail, Lock, User } from 'lucide-react';

export const AuthGate: React.FC = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return setMsg('Supabase is not configured in .env yet.');
    setLoading(true);
    setMsg(null);
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });
        if (error) throw error;
        setMsg('Account created! Check your email or sign in now.');
        setMode('login');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/');
      }
    } catch (err: any) {
      setMsg(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    if (!supabase) return setMsg('Supabase is not configured in .env yet.');
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
  };

  return (
    <div className="mx-auto mt-10 max-w-md rounded-3xl border border-white/15 bg-slate-900/75 p-6 shadow-2xl backdrop-blur-xl">
      <div className="mb-6 flex flex-col items-center text-center">
        <img src="/apexa-icon.svg" alt="Apexa AI" className="mb-3 h-12 w-12" />
        <h1 className="text-2xl font-bold">Welcome to Apexa AI</h1>
        <p className="mt-1 text-xs opacity-75">Your Syllabus-Trained Study Companion</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === 'signup' && (
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3 py-2.5">
            <User className="h-4 w-4 opacity-60" />
            <input
              type="text"
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>
        )}
        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3 py-2.5">
          <Mail className="h-4 w-4 opacity-60" />
          <input
            type="email"
            required
            placeholder="College Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/25 px-3 py-2.5">
          <Lock className="h-4 w-4 opacity-60" />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-transparent text-sm outline-none"
          />
        </div>

        {msg && <p className="rounded-lg bg-sky-500/15 px-3 py-2 text-xs text-sky-300">{msg}</p>}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-violet-600 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Free Account'}
        </button>
      </form>

      <button
        type="button"
        onClick={handleGoogle}
        className="mt-3 w-full rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-medium hover:bg-white/10"
      >
        Continue with Google
      </button>

      <p className="mt-4 text-center text-xs opacity-75">
        {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
        <button
          type="button"
          onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
          className="font-semibold text-sky-400 hover:underline"
        >
          {mode === 'login' ? 'Sign Up' : 'Sign In'}
        </button>
      </p>
    </div>
  );
};
