import React, { useEffect } from 'react';
import { Moon, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const THEMES = [
  { id: 'apexa-dark', label: 'Dark', icon: Moon },
  { id: 'gta-6-vice', label: 'GTA 6', icon: Sparkles },
] as const;

export const ThemeSwitcher: React.FC = () => {
  const { theme, setTheme, gtaOpacity, setGtaOpacity } = useTheme() as any;

  useEffect(() => {
    if (theme === 'apple-alabaster') {
      setTheme('apexa-dark');
    }
  }, [theme, setTheme]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/20 p-1 backdrop-blur-md">
        {THEMES.map(({ id, label, icon: Icon }) => {
          const active = theme === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}
      </div>

      {theme === 'gta-6-vice' && typeof setGtaOpacity === 'function' && (
        <label className="flex items-center gap-2 rounded-full border border-pink-500/40 bg-black/30 px-3 py-1 text-[11px] backdrop-blur-md">
          <span>BG {Math.round((gtaOpacity ?? 0.18) * 100)}%</span>
          <input
            type="range"
            min={0}
            max={35}
            value={Math.round((gtaOpacity ?? 0.18) * 100)}
            onChange={(e) => setGtaOpacity(Number(e.target.value) / 100)}
            className="h-1 w-16 accent-pink-500"
          />
        </label>
      )}
    </div>
  );
};
