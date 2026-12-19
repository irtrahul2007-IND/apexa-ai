import { supabase } from '../lib/supabaseClient';

export type AgentRole = 'doubt_solver' | 'pyq_predictor' | 'viva_examiner' | 'quick_revision';

const AGENT_PROMPTS: Record<AgentRole, string> = {
  doubt_solver:
    'You are a precise Doubt Solver. Answer strictly using the provided study materials and cite exact unit/title references like [Unit 2 — Title].',
  pyq_predictor:
    'You are a PYQ Pattern Predictor. Analyze the provided notes and past papers to highlight high-probability exam questions and expected mark weightage.',
  viva_examiner:
    'You are a Strict Viva Examiner. Ask one realistic conceptual or lab question at a time, grade the student reply out of 10, and give crisp feedback.',
  quick_revision:
    'You are a Quick Revision Coach. Generate concise bullet summaries, flashcards, or exam-ready 5-mark/10-mark answers.',
};

export function getApiConfig() {
  const byokKey = localStorage.getItem('apexa_byok_key')?.trim();
  const byokProvider = (localStorage.getItem('apexa_byok_provider') || 'gemini') as 'gemini' | 'groq';
  if (byokKey) return { provider: byokProvider, key: byokKey, isByok: true };
  return {
    provider: 'gemini' as const,
    key: import.meta.env.VITE_GEMINI_API_KEY || '',
    isByok: false,
  };
}

function buildContext(query: string, materials: { unit_number: number; title: string; extracted_text?: string | null }[]) {
  const terms = query
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 3);

  const scored = materials
    .filter((m) => m.extracted_text && m.extracted_text.trim().length > 0)
    .map((m) => {
      const lower = (m.extracted_text || '').toLowerCase();
      const score = terms.reduce((acc, term) => acc + (lower.includes(term) ? 1 : 0), 0);
      return { ...m, score };
    })
    .sort((a, b) => b.score - a.score);

  let combined = '';
  let matched = false;
  for (const item of scored) {
    if (item.score > 0) matched = true;
    const block = `\n--- [Unit ${item.unit_number} — ${item.title}] ---\n${item.extracted_text}\n`;
    if (combined.length + block.length > 25000) {
      combined += block.slice(0, 25000 - combined.length);
      break;
    }
    combined += block;
  }

  return { contextText: combined, hadMatchingNotes: matched && combined.length > 50 };
}

export async function testByokKey(provider: 'gemini' | 'groq', key: string): Promise<boolean> {
  if (!key.trim()) return false;
  try {
    if (provider === 'gemini') {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: 'ping' }] }] }),
        }
      );
      return res.ok;
    }
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: 'ping' }],
        max_tokens: 5,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function askStudyAI(params: {
  subjectId: string;
  agent: AgentRole;
  skillRules: string;
  userQuery: string;
  imageBase64?: string | null;
  materials: { unit_number: number; title: string; extracted_text?: string | null }[];
}): Promise<string> {
  const { provider, key } = getApiConfig();
  if (!key) {
    throw new Error('No AI API key configured. Add a free Gemini or Groq key in Profile -> BYOK.');
  }

  const { contextText, hadMatchingNotes } = buildContext(params.userQuery, params.materials);

  if (supabase && params.subjectId) {
    supabase.from('ai_query_logs').insert({
      subject_id: params.subjectId,
      topic_query: params.userQuery.slice(0, 180),
      had_matching_notes: hadMatchingNotes,
    }).then(() => {});
  }

  const systemInstruction = [
    AGENT_PROMPTS[params.agent],
    params.skillRules ? `\nACTIVE SKILL FILE RULES:\n${params.skillRules}` : '',
    contextText ? `\nUPLOADED SUBJECT NOTES:\n${contextText}` : '\nNote: No uploaded text matched this query.',
  ].join('\n');

  const callProvider = async (): Promise<Response> => {
    if (provider === 'groq' && !params.imageBase64) {
      return fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: params.userQuery },
          ],
        }),
      });
    }

    const parts: any[] = [{ text: params.userQuery }];
    if (params.imageBase64) {
      const cleanBase64 = params.imageBase64.replace(/^data:image\/\w+;base64,/, '');
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } });
    }

    return fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts }],
        }),
      }
    );
  };

  let res = await callProvider();
  if (res.status === 429) {
    await new Promise((r) => setTimeout(r, 1200));
    res = await callProvider();
  }
  if (res.status === 429) {
    throw new Error('Free-tier AI rate limit hit. Add your own free Gemini or Groq key in Profile -> BYOK to continue instantly.');
  }
  if (!res.ok) {
    throw new Error(`AI request failed (${res.status}). Check your API key in Profile.`);
  }

  const data = await res.json();
  if (provider === 'groq' && !params.imageBase64) {
    return data.choices?.[0]?.message?.content || 'No response generated.';
  }
  return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
}
