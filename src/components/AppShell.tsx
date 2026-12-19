import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  MessageSquare,
  BarChart3,
  User,
  MessageSquarePlus,
  Headphones,
  Lock,
} from 'lucide-react';
import { ThemeSwitcher } from './ThemeSwitcher';
import { FocusDrawer } from './FocusDrawer';

interface AppShellProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/chat', label: 'AI Chat', icon: MessageSquare },
  { to: '/progress', label: 'Progress', icon: BarChart3 },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/feedback', label: 'Feedback', icon: MessageSquarePlus },
];

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { pathname } = useLocation();
  const [focusOpen, setFocusOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-white/10 p-4 backdrop-blur-xl md:flex">
        <div>
          <Link to="/" className="mb-6 flex items-center gap-2.5 px-2">
            <img src="/apexa-icon.svg" alt="Apexa AI" className="h-8 w-8" />
            <span className="text-lg font-bold tracking-tight">Apexa AI</span>
          </Link>
          <nav className="space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
              const active = pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-sky-500/20 text-sky-400 border border-sky-400/30'
                      : 'opacity-75 hover:bg-white/5 hover:opacity-100'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => setFocusOpen((o) => !o)}
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium opacity-80 hover:bg-white/10 hover:opacity-100"
          >
            <Headphones className="h-4 w-4 text-sky-400" />
            Focus Audio
          </button>
          <Link
            to="/admin-gate"
            title="Admin Gate"
            className="rounded-lg p-1.5 opacity-40 hover:bg-white/10 hover:opacity-100"
          >
            <Lock className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 px-4 py-3 backdrop-blur-xl">
          <Link to="/" className="flex items-center gap-2 md:hidden">
            <img src="/apexa-icon.svg" alt="Apexa AI" className="h-7 w-7" />
            <span className="font-bold">Apexa AI</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFocusOpen((o) => !o)}
              className="rounded-full border border-white/15 p-1.5 md:hidden"
              aria-label="Focus Audio"
            >
              <Headphones className="h-4 w-4 text-sky-400" />
            </button>
            <ThemeSwitcher />
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 md:p-6 md:pb-8">{children}</main>
      </div>

      {/* Android Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-white/10 bg-slate-950/90 py-2 backdrop-blur-xl md:hidden">
        {NAV_ITEMS.slice(0, 4).map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`flex flex-col items-center gap-0.5 text-[10px] font-medium ${
                active ? 'text-sky-400' : 'opacity-65'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>

      <FocusDrawer open={focusOpen} onClose={() => setFocusOpen(false)} />
    </div>
  );
};
