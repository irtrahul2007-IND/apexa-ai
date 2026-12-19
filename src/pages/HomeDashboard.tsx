import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useBranding } from '../context/BrandingContext';
import { BookOpen, Award, Megaphone, CalendarClock, ArrowRight, Sparkles } from 'lucide-react';

interface SubjectRow {
  id: string;
  year: number;
  name: string;
  code: string;
  icon_url?: string | null;
}

export const HomeDashboard: React.FC = () => {
  const { profile } = useAuth() as any;
  const { branding } = useBranding() as any;
  const [selectedYear, setSelectedYear] = useState<number>(profile?.college_year || 1);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    supabase
      .from('subjects')
      .select('*')
      .eq('year', selectedYear)
      .order('code')
      .then(({ data }) => {
        setSubjects((data as SubjectRow[]) || []);
        setLoading(false);
      });
  }, [selectedYear]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Announcement Ticker */}
      <div className="flex items-center gap-3 rounded-2xl border border-sky-400/25 bg-sky-500/10 px-4 py-2.5 text-xs backdrop-blur-md">
        <Megaphone className="h-4 w-4 shrink-0 text-sky-400" />
        <span className="truncate font-medium">
          {branding?.announcement_ticker || 'Welcome to Apexa AI — Your Syllabus-Trained Study Companion!'}
        </span>
      </div>

      {/* Hero Row */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-white/15 bg-white/5 p-5 backdrop-blur-xl md:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">
              Hey, {profile?.full_name || 'Scholar'}
            </h1>
            {profile?.is_founding_scholar && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 border border-amber-400/30">
                <Award className="h-3 w-3" /> Founding Scholar
              </span>
            )}
          </div>
          <p className="mt-1 text-sm opacity-75">
            Pick a subject vault to revise notes, activate Panic Mode, or launch your Skill-Locked AI Tutor.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              to="/chat"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-violet-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <Sparkles className="h-3.5 w-3.5" /> Open AI Study Chat
            </Link>
            <Link
              to="/progress"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium hover:bg-white/10"
            >
              My Study Streak: {profile?.study_streak || 0}d
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-violet-400/25 bg-violet-500/10 p-5 backdrop-blur-xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
            <CalendarClock className="h-4 w-4" /> Exam Readiness
          </div>
          <div className="my-2 text-lg font-bold">Semester Exams Ahead</div>
          <p className="text-xs opacity-75">
            Use Night-Before-Exam Panic Mode inside any subject vault for high-weightage PYQs & 1-page cheat sheets.
          </p>
        </div>
      </div>

      {/* Year Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Subject Vaults</h2>
        <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-black/20 p-1">
          {[1, 2, 3, 4].map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setSelectedYear(yr)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                selectedYear === yr ? 'bg-sky-500 text-white' : 'opacity-70 hover:opacity-100'
              }`}
            >
              Year {yr}
            </button>
          ))}
        </div>
      </div>

      {/* Subjects Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-3xl border border-white/10 bg-white/5" />
          ))}
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-white/20 p-8 text-center text-sm opacity-75">
          No subjects added for Year {selectedYear} yet. Admins can add subjects in the Admin Panel.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((sub) => (
            <Link
              key={sub.id}
              to={`/vault/${sub.id}`}
              className="group flex flex-col justify-between rounded-3xl border border-white/15 bg-white/5 p-5 backdrop-blur-xl transition hover:border-sky-400/40 hover:bg-white/10"
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="rounded-lg bg-sky-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-400">
                    {sub.code}
                  </span>
                  <BookOpen className="h-4 w-4 opacity-50 group-hover:text-sky-400" />
                </div>
                <h3 className="text-base font-bold">{sub.name}</h3>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs opacity-75 group-hover:opacity-100">
                <span>Open Vault & PYQs</span>
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
