'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, LogOut, ShieldCheck, ChevronDown } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@kstu-src/shared';

export const ProfileDropdown: React.FC = () => {
  const router = useRouter();
  const { user, profile, role, signOut } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const displayName =
    profile?.full_name?.trim() || user?.email?.split('@')[0] || 'SRC Executive';
  const initials = displayName.charAt(0).toUpperCase();
  const roleLabel = (role ? ROLE_LABELS[role] : 'Executive').toUpperCase();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleLogout = async () => {
    setIsOpen(false);
    await signOut();
    router.replace('/login');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label="User account menu"
        className="flex items-center gap-1.5 sm:gap-2 h-8.5 sm:h-9 p-1 pl-1 sm:pl-1.5 pr-2 sm:pr-2.5 rounded-full border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-all cursor-pointer shadow-2xs group shrink-0"
      >
        <div className="relative shrink-0">
          <div className="h-6.5 w-6.5 sm:h-7 sm:w-7 rounded-full bg-[#1E45FB] text-white font-display text-xs flex items-center justify-center border border-slate-200 dark:border-slate-700">
            {initials}
          </div>
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white dark:border-slate-900 bg-[#00E96E]" />
        </div>

        <div className="hidden md:flex flex-col text-left leading-tight pr-1">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[130px]">
            {displayName}
          </span>
          <span className="text-[10px] font-mono text-[#1E45FB] dark:text-blue-400 font-semibold uppercase">
            {roleLabel}
          </span>
        </div>

        <ChevronDown
          className={`hidden sm:block h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen ? (
        <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-50 overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-full bg-[#1E45FB] text-white font-display text-sm flex items-center justify-center border border-slate-300 dark:border-slate-700 shadow-xs shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {displayName}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600 font-mono text-xs">|</span>
                  <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-[#EEF2FF] dark:bg-blue-950 text-[#1E45FB] dark:text-blue-400 border border-[#1E45FB]/30">
                    {roleLabel}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate mt-0.5">
                  {user?.email || 'executive@src-kstu.com'}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              <span className="font-mono">
                ID: {user?.id ? user.id.slice(0, 10) : 'KSTU-EXEC-01'}
              </span>
              <span className="flex items-center gap-1 text-[#1E45FB] dark:text-blue-400 font-medium">
                <span className="h-1.5 w-1.5 rounded-full bg-[#00E96E]" />
                Online
              </span>
            </div>
          </div>

          <div className="p-1.5 space-y-0.5 text-xs">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push('/reset-password');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer group"
            >
              <ShieldCheck className="h-4 w-4 text-slate-400 group-hover:text-[#1E45FB] transition-colors" />
              <div className="flex-1">
                <span className="font-medium block">Security &amp; Credentials</span>
                <span className="text-[10px] text-slate-400">
                  Update executive password &amp; session security
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push('/');
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer group"
            >
              <User className="h-4 w-4 text-slate-400 group-hover:text-[#1E45FB] transition-colors" />
              <div className="flex-1">
                <span className="font-medium block">Executive Dossier</span>
                <span className="text-[10px] text-slate-400">
                  View council role permissions &amp; status
                </span>
              </div>
            </button>
          </div>

          <div className="p-1.5 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-left text-xs font-semibold cursor-pointer group"
            >
              <LogOut className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default ProfileDropdown;
