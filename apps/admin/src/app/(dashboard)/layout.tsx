'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { AdminModuleKey } from '@kstu-src/shared';
import { AdminGuard } from '@/components/AdminGuard';
import { ModuleAccessGuard } from '@/components/ui/ModuleAccessGuard';
import { Sidebar } from '@/components/Sidebar';
import { SrcPortalLogo } from '@/components/SrcPortalLogo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { NotificationsDropdown } from '@/components/NotificationsDropdown';
import { ProfileDropdown } from '@/components/ProfileDropdown';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
} from 'lucide-react';

const SIDEBAR_STORAGE_KEY = 'kstu_src_sidebar_collapsed_v1';

function resolveModuleForPath(pathname: string): AdminModuleKey {
  if (pathname.startsWith('/announcements')) return 'announcements';
  if (pathname.startsWith('/resources')) return 'resources';
  if (pathname.startsWith('/scholarships')) return 'scholarships';
  if (pathname.startsWith('/claims')) return 'claims';
  if (pathname.startsWith('/campus-map')) return 'campus_map';
  if (pathname.startsWith('/academics')) return 'academics';
  if (pathname.startsWith('/handover')) return 'handover';
  if (pathname.startsWith('/audit-logs')) return 'audit_logs';
  return 'overview';
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const activeModule = resolveModuleForPath(pathname);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    }
    return false;
  });

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      }
      return next;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebarCollapse();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <AdminGuard>
      <div className="h-dvh overflow-hidden bg-[#F8F9FA] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
        {/* Enterprise Top Bar */}
        <header className="shrink-0 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-6 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sticky top-0 z-40">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Mobile hamburger menu toggle */}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden h-8.5 w-8.5 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop sidebar collapse toggle */}
            <button
              type="button"
              onClick={toggleSidebarCollapse}
              className="hidden md:flex h-8.5 w-8.5 sm:h-9 sm:w-9 items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors shrink-0"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-5 w-5" />
              ) : (
                <PanelLeftClose className="h-5 w-5" />
              )}
            </button>

            {/* Brand Logo */}
            <Link
              href="/"
              className="cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-xl"
              aria-label="KsTU SRC Dashboard"
            >
              <SrcPortalLogo size="md" />
            </Link>
          </div>

          <div className="hidden lg:flex items-center justify-center flex-1 max-w-2xl mx-auto" />

          {/* Right Tools: Telemetry, ThemeToggle, Notifications, Profile Dropdown */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div
              title="12,480 Verified Students Active"
              aria-label="12,480 Verified Students Active"
              className="hidden md:flex items-center gap-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800/80 px-2.5 h-8.5 sm:h-9 rounded-lg border border-slate-200/80 dark:border-slate-700/60 shadow-2xs group cursor-default shrink-0"
            >
              <Users className="h-4 w-4 text-[#00E96E] transition-transform group-hover:scale-110" />
              <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                12,480
              </span>
            </div>

            <ThemeToggle />

            <NotificationsDropdown />

            <ProfileDropdown />
          </div>
        </header>

        {/* Main Container: Sidebar + Content Area */}
        <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
          <Sidebar
            isMobileOpen={mobileSidebarOpen}
            onCloseMobile={() => setMobileSidebarOpen(false)}
            isCollapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebarCollapse}
            pendingScholarshipsCount={1}
            pendingClaimsCount={1}
          />

          <main className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden p-3 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto space-y-6">
              <ModuleAccessGuard moduleKey={activeModule}>{children}</ModuleAccessGuard>
            </div>
          </main>
        </div>
      </div>
    </AdminGuard>
  );
}
