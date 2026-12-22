import { useState, type RefObject } from 'react';
import { useAuth } from '../../app/AuthProvider';
import { useTheme } from '../../app/ThemeProvider';
import { Input } from '../ui/Input';
import { Tooltip } from '../ui/Tooltip';

interface TopbarProps {
  menuOpen: boolean;
  menuRef: RefObject<HTMLButtonElement>;
  onOpenMenu: () => void;
}

export function Topbar({ menuOpen, menuRef, onOpenMenu }: TopbarProps) {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border bg-surface-container-lowest px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0 flex-1">
        <button
          ref={menuRef}
          type="button"
          aria-label="Open navigation"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={onOpenMenu}
          className="h-11 rounded-full border border-border px-4 lg:hidden text-muted hover:text-text transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">menu</span>
        </button>

        <div className="relative w-full max-w-md flex items-center hidden sm:block">
          <span className="material-symbols-outlined text-[18px] text-muted absolute left-3.5 pointer-events-none" aria-hidden="true">search</span>
          <Input
            type="search"
            placeholder="Search skills, resources, or ask AI Mentor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 rounded-full border-border bg-surface pl-10 pr-4 text-body-sm focus:border-emerald-primary focus:ring-2 focus:ring-emerald-primary/20"
            aria-label="Search skills, resources, or roadmap"
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <Tooltip content="Toggle theme" position="bottom">
          <button
            type="button"
            id="themeToggle"
            aria-label="Toggle light or dark theme"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-border text-muted hover:bg-surface-container-low hover:text-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focal"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">dark_mode</span>
          </button>
        </Tooltip>

        <Tooltip content="Notifications" position="bottom">
          <button
            type="button"
            aria-label="Open notifications"
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-border text-muted hover:bg-surface-container-low hover:text-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focal"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">notifications</span>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-primary" />
          </button>
        </Tooltip>

        <div className="flex items-center gap-2.5 pl-2 border-l border-border">
          <Tooltip content="Account menu" position="bottom">
            <button
              type="button"
              aria-label="Account menu"
              aria-expanded="false"
              aria-haspopup="true"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-border text-muted hover:bg-surface-container-low hover:text-text transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focal"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">account_circle</span>
            </button>
          </Tooltip>
          <div className="hidden sm:flex flex-col">
            <span className="font-label text-label-md text-text leading-tight">{user?.email?.split('@')[0] ?? 'Student'}</span>
            <span className="font-label text-label-sm text-muted leading-tight">B.Tech CS · Sem 5</span>
          </div>
        </div>
      </div>
    </header>
  );
}