import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { testByokKey } from '../services/aiService';
import { KeyRound, CheckCircle2, XCircle, LogOut } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const { user, profile } = useAuth() as any;
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [collegeYear, setCollegeYear] = useState(profile?.college_year || 1);
  const [branch, setBranch] = useState(profile?.branch || '');
  const [rollNo, setRollNo] = useState(profile?.roll_no || '');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  // BYOK state
  const [provider, setProvider] = useState<'gemini' | 'groq'>(
    (localStorage.getItem('apexa_byok_provider') as 'gemini' | 'groq') || 'gemini'
  );
  const [apiKey, setApiKey] = useState(localStorage.getItem('apexa_byok_key') || '');
  const [keyStatus, setKeyStatus] = useState<'idle' | 'ok' | 'fail'>('idle');

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, college_year: collegeYear, branch, roll_no: rollNo })
      .eq('id', user.id);
    setSavedMsg(error ? error.message : 'Profile updated!');
  };

  const handleSaveKey = () => {
    localStorage.setItem('apexa_byok_provider', provider);
    localStorage.setItem('apexa_byok_key', apiKey.trim());
    setKeyStatus('idle');
  };

  const handleTestKey = async () => {
    handleSaveKey();
    const ok = await testByokKey(provider, apiKey.trim());
    setKeyStatus(ok ? 'ok' : 'fail');
  };

  const handleClearKey = () => {
    localStorage.removeItem('apexa_byok_key');
    setApiKey('');
    setKeyStatus('idle');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Student Profile & BYOK AI</h1>
        <button
          type="button"
          onClick={() => supabase?.auth.signOut()}
          className="flex items-center gap-1.5 rounded-xl border border-white/15 px-3 py-1.5 text-xs hover:bg-white/10"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>

      <form onSubmit={saveProfile} className="space-y-3 rounded-3xl border border-white/15 bg-white/5 p-5 backdrop-blur-xl">
        <h2 className="text-sm font-bold">Academic Details</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs" />
          <select value={collegeYear} onChange={(e) => setCollegeYear(Number(e.target.value))} className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs">
            {[1, 2, 3, 4].map((y) => <option key={y} value={y}>Year {y}</option>)}
          </select>
          <input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="Branch (e.g. B.Tech AI / CSE)" className="rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs" />
          <input value={rollNo} onChange={(e) => setRollNo(e.target.value)} placeholder="Roll Number" className="rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs" />
        </div>
        {savedMsg && <p className="text-xs text-sky-300">{savedMsg}</p>}
        <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white">Save Profile</button>
      </form>

      <div className="space-y-3 rounded-3xl border border-violet-400/30 bg-violet-500/10 p-5 backdrop-blur-xl">
        <div className="flex items-center gap-2 text-sm font-bold">
          <KeyRound className="h-4 w-4 text-violet-300" /> Bring Your Own AI Key (Stored Locally)
        </div>
        <p className="text-xs opacity-75">
          Optional: paste your free Google Gemini or Groq API key to bypass shared rate limits. Saved strictly in your browser localStorage.
        </p>
        <div className="flex flex-wrap gap-2">
          <select value={provider} onChange={(e) => setProvider(e.target.value as any)} className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs">
            <option value="gemini">Google Gemini (Free)</option>
            <option value="groq">Groq Llama 3.3 (Free)</option>
          </select>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste API key..."
            className="flex-1 rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleTestKey} className="rounded-xl bg-violet-500 px-4 py-2 text-xs font-semibold text-white">
            Save & Test API Key
          </button>
          <button type="button" onClick={handleClearKey} className="rounded-xl border border-white/15 px-3 py-2 text-xs">
            Clear Key
          </button>
          {keyStatus === 'ok' && <span className="flex items-center gap-1 text-xs text-emerald-400"><CheckCircle2 className="h-4 w-4" /> Working!</span>}
          {keyStatus === 'fail' && <span className="flex items-center gap-1 text-xs text-rose-400"><XCircle className="h-4 w-4" /> Invalid Key</span>}
        </div>
      </div>
    </div>
  );
};
