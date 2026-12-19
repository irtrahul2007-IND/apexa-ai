import React, { useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { Send } from 'lucide-react';

export const FeedbackPage: React.FC = () => {
  const { user } = useAuth() as any;
  const [type, setType] = useState<'suggestion' | 'bug'>('suggestion');
  const [category, setCategory] = useState('General');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    const { error } = await supabase.from('feedback_inbox').insert({
      user_id: user.id,
      type,
      category,
      message,
    });
    if (error) setStatus(error.message);
    else {
      setStatus('Sent to the Apexa AI team! Thank you.');
      setMessage('');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold">Suggestion Box & Bug Report Hub</h1>
      <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl border border-white/15 bg-white/5 p-5 backdrop-blur-xl">
        <div className="flex gap-2">
          {(['suggestion', 'bug'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${
                type === t ? 'bg-sky-500 text-white' : 'border border-white/15 bg-white/5'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <input
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Category (e.g. Notes, AI Chat, Mobile UI)"
          className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs"
        />
        <textarea
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your suggestion or bug clearly..."
          className="w-full rounded-xl border border-white/15 bg-black/25 p-3 text-xs"
        />
        {status && <p className="text-xs text-sky-300">{status}</p>}
        <button type="submit" className="flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-semibold text-white">
          <Send className="h-3.5 w-3.5" /> Submit
        </button>
      </form>
    </div>
  );
};
