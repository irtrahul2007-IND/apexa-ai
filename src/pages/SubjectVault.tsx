import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { extractPdfText } from '../services/pdfService';
import { savePdfOffline, removePdfOffline, isPdfCached } from '../services/offlineCache';
import {
  Flame,
  Volume2,
  Download,
  CheckCircle2,
  Upload,
  ThumbsUp,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';

interface SubjectVaultProps {
  onListenTTS: (title: string, text: string) => void;
}

export const SubjectVault: React.FC<SubjectVaultProps> = ({ onListenTTS }) => {
  const { subjectId } = useParams<{ subjectId: string }>();
  const { user } = useAuth() as any;
  const [subject, setSubject] = useState<any>(null);
  const [materials, setMaterials] = useState<any[]>([]);
  const [doubts, setDoubts] = useState<any[]>([]);
  const [panicMode, setPanicMode] = useState(false);
  const [tab, setTab] = useState<'materials' | 'doubts'>('materials');
  const [cachedMap, setCachedMap] = useState<Record<string, boolean>>({});
  const [showContribute, setShowContribute] = useState(false);

  // Contribute form state
  const [cTitle, setCTitle] = useState('');
  const [cUnit, setCUnit] = useState(1);
  const [cType, setCType] = useState<'notes' | 'worksheet' | 'pyq' | 'cheatsheet'>('notes');
  const [cText, setCText] = useState('');
  const [cStatus, setCStatus] = useState<string | null>(null);

  const loadData = async () => {
    if (!supabase || !subjectId) return;
    const [{ data: sub }, { data: mats }, { data: dw }] = await Promise.all([
      supabase.from('subjects').select('*').eq('id', subjectId).single(),
      supabase.from('study_materials').select('*').eq('subject_id', subjectId).eq('status', 'approved').order('unit_number'),
      supabase.from('doubt_wall').select('*').eq('subject_id', subjectId).order('upvotes_count', { ascending: false }),
    ]);
    setSubject(sub);
    setMaterials(mats || []);
    setDoubts(dw || []);

    const map: Record<string, boolean> = {};
    for (const m of mats || []) {
      if (m.file_url) map[m.id] = await isPdfCached(m.file_url);
    }
    setCachedMap(map);
  };

  useEffect(() => {
    loadData();
  }, [subjectId]);

  const filteredMaterials = panicMode
    ? materials.filter((m) => m.is_high_weightage || m.material_type === 'pyq' || m.material_type === 'cheatsheet')
    : materials;

  const toggleOffline = async (m: any) => {
    if (!m.file_url) return;
    if (cachedMap[m.id]) {
      await removePdfOffline(m.file_url);
      setCachedMap((prev) => ({ ...prev, [m.id]: false }));
    } else {
      await savePdfOffline(m.file_url);
      setCachedMap((prev) => ({ ...prev, [m.id]: true }));
    }
  };

  const handleUpvote = async (doubtId: string) => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('toggle_doubt_upvote', { target_doubt_id: doubtId });
    if (!error && typeof data === 'number') {
      setDoubts((prev) => prev.map((d) => (d.id === doubtId ? { ...d, upvotes_count: data } : d)));
    }
  };

  const handlePdfSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCStatus('Extracting PDF text via Web Worker...');
    try {
      const res = await extractPdfText(file);
      setCText(res.text);
      setCStatus(
        res.isScannedLikely
          ? `Scanned PDF detected (${res.pageCount} pages). Please paste text manually.`
          : `Extracted ${res.text.length} chars from ${res.pageCount} pages.`
      );
    } catch (err: any) {
      setCStatus(err.message);
    }
  };

  const submitContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !subjectId) return;
    const { error } = await supabase.from('study_materials').insert({
      subject_id: subjectId,
      unit_number: cUnit,
      title: cTitle,
      material_type: cType,
      extracted_text: cText.slice(0, 100000),
      status: 'pending',
      contributed_by: user.id,
    });
    if (error) setCStatus(error.message);
    else {
      setCStatus('Submitted for Admin approval! Thank you.');
      setCTitle('');
      setCText('');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-xs text-sky-400">{subject?.code || 'SUBJECT'}</span>
          <h1 className="text-2xl font-bold">{subject?.name || 'Subject Vault'}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPanicMode((p) => !p)}
            className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              panicMode
                ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30'
                : 'border border-rose-400/40 bg-rose-500/10 text-rose-300'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            {panicMode ? 'Panic Mode: ON' : 'Night-Before Panic Mode'}
          </button>
          <button
            type="button"
            onClick={() => setShowContribute((s) => !s)}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold hover:bg-white/10"
          >
            <Upload className="h-3.5 w-3.5" /> Contribute Notes
          </button>
          <Link
            to={`/chat?subject=${subjectId}`}
            className="flex items-center gap-1.5 rounded-full bg-sky-500 px-4 py-2 text-xs font-semibold text-white"
          >
            <MessageSquare className="h-3.5 w-3.5" /> Ask AI Tutor
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 pb-2">
        <button
          type="button"
          onClick={() => setTab('materials')}
          className={`rounded-xl px-4 py-1.5 text-xs font-semibold ${
            tab === 'materials' ? 'bg-sky-500/20 text-sky-400' : 'opacity-70'
          }`}
        >
          Study Materials ({filteredMaterials.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('doubts')}
          className={`rounded-xl px-4 py-1.5 text-xs font-semibold ${
            tab === 'doubts' ? 'bg-sky-500/20 text-sky-400' : 'opacity-70'
          }`}
        >
          Class Doubt Wall ({doubts.length})
        </button>
      </div>

      {showContribute && (
        <form onSubmit={submitContribution} className="space-y-3 rounded-2xl border border-sky-400/30 bg-slate-900/80 p-4 backdrop-blur-xl">
          <h3 className="text-sm font-bold">Contribute Notes (Pending Admin Approval)</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Title (e.g. Unit 2 Graph Theory)"
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              className="rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              type="number"
              min={1}
              max={10}
              value={cUnit}
              onChange={(e) => setCUnit(Number(e.target.value))}
              className="rounded-xl border border-white/15 bg-black/25 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={cType}
              onChange={(e) => setCType(e.target.value as any)}
              className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs"
            >
              <option value="notes">Notes</option>
              <option value="worksheet">Worksheet</option>
              <option value="pyq">PYQ</option>
              <option value="cheatsheet">Cheat Sheet</option>
            </select>
            <input type="file" accept="application/pdf" onChange={handlePdfSelect} className="text-xs" />
          </div>
          <textarea
            rows={4}
            placeholder="Or paste raw copied LMS text here..."
            value={cText}
            onChange={(e) => setCText(e.target.value)}
            className="w-full rounded-xl border border-white/15 bg-black/25 p-3 text-xs"
          />
          {cStatus && <p className="text-xs text-sky-300">{cStatus}</p>}
          <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white">
            Submit for Review
          </button>
        </form>
      )}

      {tab === 'materials' ? (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredMaterials.map((m) => (
            <div key={m.id} className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-xl">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] uppercase">
                    Unit {m.unit_number} • {m.material_type}
                  </span>
                  {m.is_high_weightage && (
                    <span className="rounded-md bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                      High Weightage
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-bold">{m.title}</h3>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {m.extracted_text && (
                  <button
                    type="button"
                    onClick={() => onListenTTS(m.title, m.extracted_text)}
                    className="flex items-center gap-1 rounded-lg bg-violet-500/20 px-2.5 py-1.5 text-[11px] font-medium text-violet-300 hover:bg-violet-500/30"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Listen Summary
                  </button>
                )}
                {m.file_url && (
                  <button
                    type="button"
                    onClick={() => toggleOffline(m)}
                    className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] hover:bg-white/10"
                  >
                    {cachedMap[m.id] ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Download className="h-3.5 w-3.5" />}
                    {cachedMap[m.id] ? 'Saved Offline' : 'Offline Save'}
                  </button>
                )}
                {(m.external_drive_url || m.file_url) && (
                  <a
                    href={m.external_drive_url || m.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto flex items-center gap-1 text-[11px] text-sky-400 hover:underline"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {doubts.map((d) => (
            <div key={d.id} className="rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-xl">
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-sm font-bold">{d.question}</h4>
                <button
                  type="button"
                  onClick={() => handleUpvote(d.id)}
                  className="flex shrink-0 items-center gap-1 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-300"
                >
                  <ThumbsUp className="h-3.5 w-3.5" /> {d.upvotes_count}
                </button>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-xs opacity-85">{d.ai_answer}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
