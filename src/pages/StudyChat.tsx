import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { askStudyAI, AgentRole } from '../services/aiService';
import { isSpeechRecognitionSupported, startVoiceInput } from '../services/speechService';
import { Mic, Camera, Send, Share2, Bookmark, Plus, Copy } from 'lucide-react';

const AGENTS: { id: AgentRole; label: string }[] = [
  { id: 'doubt_solver', label: 'Doubt Solver' },
  { id: 'pyq_predictor', label: 'PYQ Predictor' },
  { id: 'viva_examiner', label: 'Viva Examiner' },
  { id: 'quick_revision', label: 'Quick Revision' },
];

export const StudyChat: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth() as any;
  const [subjects, setSubjects] = useState<any[]>([]);
  const [subjectId, setSubjectId] = useState(searchParams.get('subject') || '');
  const [materials, setMaterials] = useState<any[]>([]);
  const [skills, setSkills] = useState<any[]>([]);
  const [activeSkillId, setActiveSkillId] = useState('');
  const [agent, setAgent] = useState<AgentRole>('doubt_solver');
  const [query, setQuery] = useState('');
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [showSkillModal, setShowSkillModal] = useState(false);
  const [newSkillTitle, setNewSkillTitle] = useState('');
  const [newSkillRules, setNewSkillRules] = useState('');
  const shareCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.from('subjects').select('id, name, code').order('code').then(({ data }) => {
      setSubjects(data || []);
      if (!subjectId && data?.[0]?.id) setSubjectId(data[0].id);
    });
    supabase.from('skill_files').select('*').order('is_official', { ascending: false }).then(({ data }) => {
      setSkills(data || []);
      if (data?.[0]?.id) setActiveSkillId(data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!supabase || !subjectId) return;
    supabase
      .from('study_materials')
      .select('unit_number, title, extracted_text')
      .eq('subject_id', subjectId)
      .eq('status', 'approved')
      .then(({ data }) => setMaterials(data || []));
  }, [subjectId]);

  const activeSkill = skills.find((s) => s.id === activeSkillId);

  const handleSend = async () => {
    if (!query.trim() && !imageBase64) return;
    const q = query.trim() || 'Solve the attached question step by step.';
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setQuery('');
    setLoading(true);
    try {
      const answer = await askStudyAI({
        subjectId,
        agent,
        skillRules: activeSkill?.markdown_rules || '',
        userQuery: q,
        imageBase64,
        materials,
      });
      setMessages((m) => [...m, { role: 'ai', text: answer }]);
      setImageBase64(null);
    } catch (err: any) {
      setMessages((m) => [...m, { role: 'ai', text: `Error: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageBase64(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleVoice = () => {
    setListening(true);
    startVoiceInput(
      (text) => {
        setQuery((prev) => (prev ? `${prev} ${text}` : text));
        setListening(false);
      },
      () => setListening(false)
    );
  };

  const savePrivateSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    const { data, error } = await supabase
      .from('skill_files')
      .insert({ owner_id: user.id, title: newSkillTitle, markdown_rules: newSkillRules, is_official: false })
      .select()
      .single();
    if (!error && data) {
      setSkills((prev) => [...prev, data]);
      setActiveSkillId(data.id);
      setShowSkillModal(false);
      setNewSkillTitle('');
      setNewSkillRules('');
    }
  };

  const bookmarkAnswer = async (aiText: string) => {
    if (!supabase || !user) return;
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.text || 'Saved Study Note';
    await supabase.from('saved_bookmarks').insert({
      user_id: user.id,
      subject_id: subjectId || null,
      question: lastUser,
      ai_answer: aiText,
    });
    alert('Bookmarked for 3-day spaced repetition!');
  };

  const exportShareCard = async () => {
    if (!shareCardRef.current) return;
    const canvas = await html2canvas(shareCardRef.current, { backgroundColor: '#0B0F19' });
    const link = document.createElement('a');
    link.download = 'apexa-ai-answer.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      {/* Top Controls */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-white/5 p-3 backdrop-blur-xl">
        <select
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          className="rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-xs"
        >
          {subjects.length === 0 ? (
            <option value="">All Subjects (Connect Supabase)</option>
          ) : (
            subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))
          )}
        </select>

        <select
          value={activeSkillId}
          onChange={(e) => setActiveSkillId(e.target.value)}
          className="rounded-xl border border-sky-400/30 bg-black/40 px-3 py-1.5 text-xs"
        >
          {skills.length === 0 ? (
            <option value="">Default Skill (No DB Connected)</option>
          ) : (
            skills.map((sk) => (
              <option key={sk.id} value={sk.id}>
                {sk.is_official ? '★ Official: ' : 'Private: '}
                {sk.title}
              </option>
            ))
          )}
        </select>

        <button
          type="button"
          onClick={() => setShowSkillModal(true)}
          className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" /> New Private Skill
        </button>

        {activeSkill?.is_official && (
          <button
            type="button"
            onClick={() => {
              setNewSkillTitle(`${activeSkill.title} (Custom)`);
              setNewSkillRules(activeSkill.markdown_rules);
              setShowSkillModal(true);
            }}
            className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs hover:bg-white/10"
          >
            <Copy className="h-3.5 w-3.5" /> Duplicate
          </button>
        )}
      </div>

      {/* Agent Tabs */}
      <div className="flex flex-wrap gap-2">
        {AGENTS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setAgent(a.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              agent === a.id ? 'bg-sky-500 text-white' : 'border border-white/15 bg-white/5 opacity-75'
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div ref={shareCardRef} className="min-h-[360px] space-y-3 rounded-3xl border border-white/15 bg-white/5 p-4 backdrop-blur-xl">
        {messages.length === 0 ? (
          <div className="py-16 text-center text-xs opacity-65">
            Ask a syllabus question, snap a worksheet photo, or use Voice Input. Active Skill:{' '}
            <span className="font-mono text-sky-400">{activeSkill?.title || 'Default'}</span>
          </div>
        ) : (
          messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-2xl p-3.5 text-xs leading-relaxed ${
                m.role === 'user' ? 'ml-auto max-w-xl bg-sky-500/20 border border-sky-400/30' : 'bg-black/25 border border-white/10'
              }`}
            >
              <div className="whitespace-pre-wrap">{m.text}</div>
              {m.role === 'ai' && (
                <div className="mt-2.5 flex items-center gap-2 border-t border-white/10 pt-2">
                  <button type="button" onClick={exportShareCard} className="flex items-center gap-1 text-[11px] text-sky-400">
                    <Share2 className="h-3 w-3" /> Share Card
                  </button>
                  <button type="button" onClick={() => bookmarkAnswer(m.text)} className="flex items-center gap-1 text-[11px] text-violet-300">
                    <Bookmark className="h-3 w-3" /> Bookmark
                  </button>
                </div>
              )}
            </div>
          ))
        )}
        {loading && <div className="text-xs opacity-65">Thinking with your syllabus notes...</div>}
      </div>

      {/* Input Bar */}
      <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/80 p-2 backdrop-blur-xl">
        {isSpeechRecognitionSupported() && (
          <button
            type="button"
            onClick={handleVoice}
            className={`rounded-xl p-2.5 ${listening ? 'bg-rose-500 text-white' : 'hover:bg-white/10'}`}
            title="Voice Input"
          >
            <Mic className="h-4 w-4" />
          </button>
        )}
        <label className="cursor-pointer rounded-xl p-2.5 hover:bg-white/10" title="Snap-to-Solve">
          <Camera className={`h-4 w-4 ${imageBase64 ? 'text-emerald-400' : ''}`} />
          <input type="file" accept="image/*" capture="environment" onChange={handleImageUpload} className="hidden" />
        </label>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask any doubt from your syllabus..."
          className="flex-1 bg-transparent px-2 text-sm outline-none"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={loading}
          className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>

      {/* Private Skill Modal */}
      {showSkillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form onSubmit={savePrivateSkill} className="w-full max-w-lg space-y-3 rounded-3xl border border-white/15 bg-slate-900 p-5">
            <h3 className="text-sm font-bold">Create Private Skill File (.md)</h3>
            <input
              required
              placeholder="Skill Title"
              value={newSkillTitle}
              onChange={(e) => setNewSkillTitle(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs"
            />
            <textarea
              required
              rows={6}
              placeholder="# My Custom Formatting Rules..."
              value={newSkillRules}
              onChange={(e) => setNewSkillRules(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/30 p-3 font-mono text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowSkillModal(false)} className="rounded-xl px-4 py-2 text-xs opacity-75">
                Cancel
              </button>
              <button type="submit" className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white">
                Save Private Skill
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
