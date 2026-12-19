import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { extractPdfText } from '../services/pdfService';

type AdminTab = 'import' | 'queue' | 'skills' | 'branding' | 'themes' | 'gaps' | 'inbox';

export const AdminPanel: React.FC = () => {
  const { profile, loading } = useAuth() as any;
  const [tab, setTab] = useState<AdminTab>('import');
  const [subjects, setSubjects] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [gaps, setGaps] = useState<any[]>([]);
  const [inbox, setInbox] = useState<any[]>([]);
  const [ticker, setTicker] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Importer state
  const [impSubject, setImpSubject] = useState('');
  const [impUnit, setImpUnit] = useState(1);
  const [impTitle, setImpTitle] = useState('');
  const [impType, setImpType] = useState<'notes' | 'worksheet' | 'pyq' | 'cheatsheet'>('notes');
  const [impDriveUrl, setImpDriveUrl] = useState('');
  const [impText, setImpText] = useState('');
  const [impHigh, setImpHigh] = useState(false);

  // Skill editor state
  const [skTitle, setSkTitle] = useState('');
  const [skRules, setSkRules] = useState('');

  const loadAdminData = async () => {
    if (!supabase) return;
    const [subRes, pendRes, skRes, gapRes, inbRes, brRes] = await Promise.all([
      supabase.from('subjects').select('*').order('year'),
      supabase.from('study_materials').select('*').eq('status', 'pending'),
      supabase.from('skill_files').select('*').eq('is_official', true),
      supabase.from('ai_query_logs').select('*').eq('had_matching_notes', false).order('created_at', { ascending: false }).limit(30),
      supabase.from('feedback_inbox').select('*').order('created_at', { ascending: false }),
      supabase.from('site_branding').select('*').eq('id', 1).single(),
    ]);
    setSubjects(subRes.data || []);
    if (!impSubject && subRes.data?.[0]?.id) setImpSubject(subRes.data[0].id);
    setPending(pendRes.data || []);
    setSkills(skRes.data || []);
    setGaps(gapRes.data || []);
    setInbox(inbRes.data || []);
    setTicker(brRes.data?.announcement_ticker || '');
  };

  useEffect(() => {
    if (profile?.role === 'admin') loadAdminData();
  }, [profile]);

  if (loading) return <div className="p-10 text-center text-xs">Loading...</div>;
  if (profile?.role !== 'admin') return <Navigate to="/admin-gate" replace />;

  const handleBulkPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg('Extracting PDF text...');
    try {
      const res = await extractPdfText(file);
      setImpText(res.text);
      if (!impTitle) setImpTitle(file.name.replace(/\.pdf$/i, ''));
      setStatusMsg(res.isScannedLikely ? 'Warning: Scanned PDF detected (<100 chars).' : `Extracted ${res.text.length} chars.`);
    } catch (err: any) {
      setStatusMsg(err.message);
    }
  };

  const publishMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.from('study_materials').insert({
      subject_id: impSubject,
      unit_number: impUnit,
      title: impTitle,
      material_type: impType,
      external_drive_url: impDriveUrl || null,
      extracted_text: impText.slice(0, 100000),
      is_high_weightage: impHigh,
      status: 'approved',
    });
    setStatusMsg(error ? error.message : 'Material published!');
    if (!error) { setImpTitle(''); setImpText(''); setImpDriveUrl(''); }
  };

  const reviewPending = async (id: string, status: 'approved' | 'rejected') => {
    if (!supabase) return;
    await supabase.from('study_materials').update({ status }).eq('id', id);
    setPending((p) => p.filter((x) => x.id !== id));
  };

  const addOfficialSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('skill_files')
      .insert({ title: skTitle, markdown_rules: skRules, is_official: true })
      .select()
      .single();
    if (!error && data) {
      setSkills((s) => [...s, data]);
      setSkTitle('');
      setSkRules('');
    }
  };

  const updateTicker = async () => {
    if (!supabase) return;
    await supabase.from('site_branding').update({ announcement_ticker: ticker }).eq('id', 1);
    setStatusMsg('Announcement ticker updated!');
  };

  const updateFeedbackStatus = async (id: string, nextStatus: string) => {
    if (!supabase) return;
    await supabase.from('feedback_inbox').update({ status: nextStatus }).eq('id', id);
    setInbox((prev) => prev.map((f) => (f.id === id ? { ...f, status: nextStatus } : f)));
  };

  const TABS: { id: AdminTab; label: string }[] = [
    { id: 'import', label: '1. Importer' },
    { id: 'queue', label: `2. Queue (${pending.length})` },
    { id: 'skills', label: '3. Official Skills' },
    { id: 'branding', label: '4. Branding' },
    { id: 'themes', label: '5. Themes' },
    { id: 'gaps', label: '6. Knowledge Gaps' },
    { id: 'inbox', label: '7. Inbox' },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <h1 className="text-2xl font-bold">Owner Admin Control Panel</h1>
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              tab === t.id ? 'bg-sky-500 text-white' : 'border border-white/15 bg-white/5 opacity-75'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {statusMsg && <div className="rounded-xl bg-sky-500/15 px-3 py-2 text-xs text-sky-300">{statusMsg}</div>}

      {tab === 'import' && (
        <form onSubmit={publishMaterial} className="space-y-3 rounded-3xl border border-white/15 bg-white/5 p-5">
          <h2 className="text-sm font-bold">Bulk PDF, LMS Text & Drive Importer</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <select value={impSubject} onChange={(e) => setImpSubject(e.target.value)} className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs">
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.code} — {s.name}</option>)}
            </select>
            <input type="number" min={1} max={10} value={impUnit} onChange={(e) => setImpUnit(Number(e.target.value))} className="rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs" />
            <select value={impType} onChange={(e) => setImpType(e.target.value as any)} className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs">
              <option value="notes">Notes</option>
              <option value="worksheet">Worksheet</option>
              <option value="pyq">PYQ</option>
              <option value="cheatsheet">Cheat Sheet</option>
            </select>
          </div>
          <input required placeholder="Material Title" value={impTitle} onChange={(e) => setImpTitle(e.target.value)} className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs" />
          <input placeholder="Optional Google Drive / LMS URL (for >10MB files)" value={impDriveUrl} onChange={(e) => setImpDriveUrl(e.target.value)} className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs" />
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <input type="file" accept="application/pdf" onChange={handleBulkPdf} />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={impHigh} onChange={(e) => setImpHigh(e.target.checked)} /> High-Weightage (Panic Mode)
            </label>
          </div>
          <textarea rows={5} placeholder="Extracted or pasted LMS text..." value={impText} onChange={(e) => setImpText(e.target.value)} className="w-full rounded-xl border border-white/15 bg-black/25 p-3 text-xs" />
          <button type="submit" className="rounded-xl bg-sky-500 px-5 py-2 text-xs font-semibold text-white">Publish Material</button>
        </form>
      )}

      {tab === 'queue' && (
        <div className="space-y-3">
          {pending.length === 0 ? <p className="text-xs opacity-70">No pending student contributions.</p> : pending.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-2xl border border-white/15 bg-white/5 p-4">
              <div>
                <div className="text-sm font-bold">{p.title}</div>
                <div className="text-xs opacity-70">Unit {p.unit_number} • {p.material_type}</div>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => reviewPending(p.id, 'approved')} className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-white">Approve</button>
                <button type="button" onClick={() => reviewPending(p.id, 'rejected')} className="rounded-lg bg-rose-500/80 px-3 py-1.5 text-xs font-semibold text-white">Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'skills' && (
        <div className="space-y-4">
          <form onSubmit={addOfficialSkill} className="space-y-3 rounded-3xl border border-white/15 bg-white/5 p-5">
            <h2 className="text-sm font-bold">Add Official Skill File</h2>
            <input required placeholder="Title" value={skTitle} onChange={(e) => setSkTitle(e.target.value)} className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs" />
            <textarea required rows={4} placeholder="Markdown rules..." value={skRules} onChange={(e) => setSkRules(e.target.value)} className="w-full rounded-xl border border-white/15 bg-black/25 p-3 font-mono text-xs" />
            <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white">Publish Official Skill</button>
          </form>
          <div className="space-y-2">
            {skills.map((s) => (
              <div key={s.id} className="rounded-2xl border border-white/15 bg-white/5 p-3 text-xs">
                <div className="font-bold">{s.title}</div>
                <pre className="mt-1 whitespace-pre-wrap font-mono opacity-75">{s.markdown_rules}</pre>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'branding' && (
        <div className="space-y-3 rounded-3xl border border-white/15 bg-white/5 p-5">
          <h2 className="text-sm font-bold">Live Announcement Ticker</h2>
          <input value={ticker} onChange={(e) => setTicker(e.target.value)} className="w-full rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs" />
          <button type="button" onClick={updateTicker} className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white">Save Ticker</button>
        </div>
      )}

      {tab === 'themes' && (
        <div className="rounded-3xl border border-white/15 bg-white/5 p-5 text-xs opacity-80">
          Active 3-Mode Theme System: <strong>apexa-dark</strong>, <strong>apple-alabaster</strong>, and <strong>gta-6-vice</strong> (with user-adjustable 0%–35% background opacity slider).
        </div>
      )}

      {tab === 'gaps' && (
        <div className="space-y-2">
          {gaps.length === 0 ? <p className="text-xs opacity-70">No knowledge gaps logged yet.</p> : gaps.map((g) => (
            <div key={g.id} className="rounded-2xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs">
              <div className="font-semibold">{g.topic_query}</div>
              <div className="text-[10px] opacity-70">{new Date(g.created_at).toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'inbox' && (
        <div className="space-y-2">
          {inbox.map((f) => (
            <div key={f.id} className="flex items-start justify-between gap-3 rounded-2xl border border-white/15 bg-white/5 p-4 text-xs">
              <div>
                <span className="rounded bg-white/10 px-2 py-0.5 uppercase text-[10px]">{f.type} • {f.category}</span>
                <p className="mt-1">{f.message}</p>
              </div>
              <select value={f.status} onChange={(e) => updateFeedbackStatus(f.id, e.target.value)} className="rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-[11px]">
                <option value="new">New</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
