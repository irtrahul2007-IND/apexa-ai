import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { CheckCircle2, Bookmark, Flame } from 'lucide-react';

export const ProgressPage: React.FC = () => {
  const { user, profile } = useAuth() as any;
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase.from('saved_bookmarks').select('*').eq('user_id', user.id).order('next_review_at').then(({ data }) => {
      setBookmarks(data || []);
    });
    supabase.from('student_progress').select('id', { count: 'exact' }).eq('user_id', user.id).eq('completed', true).then(({ count }) => {
      setCompletedCount(count || 0);
    });
  }, [user]);

  const markReviewed = async (id: string) => {
    if (!supabase) return;
    const nextDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    await supabase.from('saved_bookmarks').update({ next_review_at: nextDate }).eq('id', id);
    setBookmarks((prev) => prev.map((b) => (b.id === id ? { ...b, next_review_at: nextDate } : b)));
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold">My Progress & Spaced Repetition</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-white/15 bg-white/5 p-5 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs opacity-75">
            <Flame className="h-4 w-4 text-amber-400" /> Daily Study Streak
          </div>
          <div className="mt-2 text-3xl font-bold">{profile?.study_streak || 0} Days</div>
        </div>
        <div className="rounded-3xl border border-white/15 bg-white/5 p-5 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs opacity-75">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Topics Completed
          </div>
          <div className="mt-2 text-3xl font-bold">{completedCount}</div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <Bookmark className="h-4 w-4 text-violet-400" /> Spaced-Repetition Bookmark Vault
        </h2>
        {bookmarks.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-xs opacity-70">
            No bookmarks yet. Bookmark any AI explanation in Study Chat to schedule 3-day & 7-day reviews.
          </p>
        ) : (
          bookmarks.map((b) => (
            <div key={b.id} className="rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-xl">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold">{b.question}</h3>
                <button
                  type="button"
                  onClick={() => markReviewed(b.id)}
                  className="shrink-0 rounded-full bg-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-emerald-300"
                >
                  Mark Reviewed
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-xs opacity-80">{b.ai_answer}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
