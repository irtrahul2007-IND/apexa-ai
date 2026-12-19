import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ThemeMode } from '../types';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  gtaOpacity: number;
  setGtaOpacity: (val: number) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

const VALID_THEMES: ThemeMode[] = ['apexa-dark', 'apple-alabaster', 'gta-6-vice'];

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('apexa_theme') as ThemeMode | null;
    return saved && VALID_THEMES.includes(saved) ? saved : 'apexa-dark';
  });

  const [gtaOpacity, setGtaOpacityState] = useState<number>(() => {
    const saved = localStorage.getItem('apexa_gta_opacity');
    const parsed = saved !== null ? Number(saved) : 18;
    return Number.isFinite(parsed) ? Math.min(35, Math.max(0, parsed)) : 18;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('apexa_theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        theme === 'apple-alabaster' ? '#F8FAFC' : theme === 'gta-6-vice' ? '#0B0714' : '#0B0F19'
      );
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty('--gta-art-opacity', String(gtaOpacity / 100));
    localStorage.setItem('apexa_gta_opacity', String(gtaOpacity));
  }, [gtaOpacity]);

  const setTheme = (next: ThemeMode) => {
    if (VALID_THEMES.includes(next)) {
      setThemeState(next);
    }
  };

  const setGtaOpacity = (val: number) => {
    setGtaOpacityState(Math.min(35, Math.max(0, val)));
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, gtaOpacity, setGtaOpacity }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
