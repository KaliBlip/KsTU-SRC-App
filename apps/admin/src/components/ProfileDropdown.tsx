'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown } from '@/components/icons';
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
  const roleLabel = role ? ROLE_LABELS[role] : 'Executive';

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
        aria-label="Account menu"
        className="flex items-center gap-2.5 h-10 pl-1 pr-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
      >
        <span className="h-8 w-8 rounded-full bg-[#1E45FB] text-white text-sm font-semibold flex items-center justify-center shrink-0">
          {initials}
        </span>
        <span className="hidden md:block text-sm font-semibold text-slate-800 dark:text-slate-100 truncate max-w-[160px]">
          {displayName}
        </span>
        <ChevronDown
          className={`hidden sm:block h-4 w-4 text-slate-400 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <div
        inert={!isOpen || undefined}
        className={`absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white dark:bg-slate-900 shadow-xl ring-1 ring-slate-200/70 dark:ring-slate-800 z-50 overflow-hidden origin-top-right transition-[opacity,transform,visibility] duration-[160ms] ease-[var(--ease-out)] ${
          isOpen
            ? 'opacity-100 scale-100 visible'
            : 'opacity-0 scale-[0.96] pointer-events-none invisible'
        }`}
      >
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {displayName}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
              {user?.email}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{roleLabel}</p>
          </div>

          <div className="p-1.5">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                router.push('/reset-password');
              }}
              className="w-full px-3 py-2 rounded-lg text-sm text-left text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Change password
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full px-3 py-2 rounded-lg text-sm text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
    </div>
  );
};

export default ProfileDropdown;
