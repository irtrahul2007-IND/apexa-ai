import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, X, Volume2 } from 'lucide-react';
import { chunkTextForTTS, stopTTS } from '../services/speechService';

interface TTSMiniPlayerProps {
  title: string;
  text: string | null;
  onClose: () => void;
}

export const TTSMiniPlayer: React.FC<TTSMiniPlayerProps> = ({ title, text, onClose }) => {
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState<1 | 1.25 | 1.5>(1);
  const [chunkIndex, setChunkIndex] = useState(0);
  const chunksRef = useRef<string[]>([]);

  useEffect(() => {
    stopTTS();
    if (!text) return;
    chunksRef.current = chunkTextForTTS(text, 200);
    setChunkIndex(0);
    setPlaying(false);
    return () => stopTTS();
  }, [text]);

  const speakFrom = (index: number) => {
    if (!('speechSynthesis' in window) || index >= chunksRef.current.length) {
      setPlaying(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(chunksRef.current[index]);
    utterance.rate = rate;
    utterance.lang = 'en-IN';
    utterance.onend = () => {
      setChunkIndex(index + 1);
      speakFrom(index + 1);
    };
    window.speechSynthesis.speak(utterance);
  };

  const togglePlay = () => {
    if (playing) {
      stopTTS();
      setPlaying(false);
    } else {
      setPlaying(true);
      speakFrom(chunkIndex);
    }
  };

  if (!text) return null;

  return (
    <div className="fixed bottom-16 left-4 right-4 z-40 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-2xl border border-sky-400/30 bg-slate-900/95 px-4 py-2.5 text-slate-100 shadow-xl backdrop-blur-xl md:bottom-4">
      <div className="flex min-w-0 items-center gap-2.5">
        <Volume2 className="h-4 w-4 shrink-0 text-sky-400" />
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold">{title}</div>
          <div className="text-[10px] opacity-65">
            Commute Mode • {chunkIndex + 1}/{Math.max(1, chunksRef.current.length)}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRate((r) => (r === 1 ? 1.25 : r === 1.25 ? 1.5 : 1))}
          className="rounded-full border border-white/15 px-2 py-1 font-mono text-[10px]"
        >
          {rate}x
        </button>
        <button
          type="button"
          onClick={togglePlay}
          className="rounded-full bg-sky-500 p-1.5 text-white"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => { stopTTS(); onClose(); }}
          className="opacity-70 hover:opacity-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
