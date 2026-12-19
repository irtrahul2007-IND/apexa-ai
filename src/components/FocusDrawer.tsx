import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Headphones, Volume2, X } from 'lucide-react';
import { ambientSynth, AmbientPreset } from '../services/audioSynth';

interface FocusDrawerProps {
  open: boolean;
  onClose: () => void;
}

const PRESETS: { id: AmbientPreset; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'rain', label: 'Soft Rain' },
  { id: 'brown', label: 'Brown Noise' },
  { id: 'synth', label: 'Ambient Synth' },
  { id: 'theta', label: 'Theta Waves' },
];

export const FocusDrawer: React.FC<FocusDrawerProps> = ({ open, onClose }) => {
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [preset, setPreset] = useState<AmbientPreset>('off');
  const [volume, setVolume] = useState(0.25);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  useEffect(() => {
    return () => ambientSynth.stop();
  }, []);

  const handlePreset = (next: AmbientPreset) => {
    setPreset(next);
    ambientSynth.setVolume(volume);
    ambientSynth.play(next);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  if (!open) return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 w-72 rounded-2xl border border-white/15 bg-slate-900/90 p-4 text-slate-100 shadow-2xl backdrop-blur-xl md:bottom-6">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Headphones className="h-4 w-4 text-sky-400" />
          Focus Timer & Audio
        </div>
        <button type="button" onClick={onClose} className="opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mb-4 flex flex-col items-center rounded-xl border border-white/10 bg-black/25 py-3">
        <div className="font-mono text-3xl font-bold tracking-wider">
          {mins}:{secs}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="flex items-center gap-1 rounded-full bg-sky-500 px-3 py-1 text-xs font-semibold text-white"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => { setRunning(false); setSecondsLeft(25 * 60); }}
            className="rounded-full border border-white/15 p-1.5 hover:bg-white/10"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mb-2 text-xs font-medium opacity-80">Ambient Focus Music</div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => handlePreset(p.id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              preset === p.id
                ? 'bg-violet-500 text-white'
                : 'border border-white/15 bg-white/5 hover:bg-white/10'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <label className="flex items-center gap-2 text-[11px] opacity-80">
        <Volume2 className="h-3.5 w-3.5" />
        <input
          type="range"
          min={0}
          max={40}
          value={Math.round(volume * 100)}
          onChange={(e) => {
            const v = Number(e.target.value) / 100;
            setVolume(v);
            ambientSynth.setVolume(v);
          }}
          className="h-1 flex-1 accent-sky-400"
        />
      </label>
    </div>
  );
};
