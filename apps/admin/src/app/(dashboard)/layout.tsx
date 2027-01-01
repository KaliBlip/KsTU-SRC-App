'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { AdminModuleKey } from '@kstu-src/shared';
import { AdminGuard } from '@/components/AdminGuard';
import { ModuleAccessGuard } from '@/components/ui/ModuleAccessGuard';
import { useAuth } from '@/context/AuthContext';
import { Sidebar } from '@/components/Sidebar';
import { SrcPortalLogo } from '@/components/SrcPortalLogo';
import { NotificationsDropdown } from '@/components/NotificationsDropdown';
import { ProfileDropdown } from '@/components/ProfileDropdown';
import { ScrollArea } from '@/components/ScrollArea';
import { getShellCounts } from '@/lib/overview-api';
import {
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
} from '@/components/icons';

const SIDEBAR_STORAGE_KEY = 'kstu_src_sidebar_collapsed_v1';

function resolveModuleForPath(pathname: string): AdminModuleKey {
  if (pathname.startsWith('/announcements')) return 'announcements';
  if (pathname.startsWith('/clips')) return 'announcements';
  if (pathname.startsWith('/resources')) return 'resources';
  if (pathname.startsWith('/scholarships')) return 'scholarships';
  if (pathname.startsWith('/claims')) return 'claims';
  if (pathname.startsWith('/campus-map')) return 'campus_map';
  if (pathname.startsWith('/academics')) return 'academics';
  if (pathname.startsWith('/moderation')) return 'chat_moderation';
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
  const router = useRouter();
  const { role } = useAuth();
  const activeModule = resolveModuleForPath(pathname);

  useEffect(() => {
    if (role === 'program_exec' && pathname === '/') {
      router.replace('/moderation');
    }
  }, [role, pathname, router]);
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

  const [counts, setCounts] = useState({
    studentCount: 0,
    pendingScholarships: 0,
    pendingClaims: 0,
  });

  useEffect(() => {
    if (role === 'program_exec') return;
    let active = true;
    getShellCounts().then((c) => {
      if (active) setCounts(c);
    });
    return () => {
      active = false;
    };
  }, [role]);

  const studentLabel = `${counts.studentCount.toLocaleString()} Registered Students`;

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
        <header className="shrink-0 h-16 border-b border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-40">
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
              href={role === 'program_exec' ? '/moderation' : '/'}
              className="cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-xl"
              aria-label="KsTU SRC Dashboard"
            >
              <SrcPortalLogo size="md" />
            </Link>
          </div>

          <div className="hidden lg:flex items-center justify-center flex-1 max-w-2xl mx-auto" />

          
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {role !== 'program_exec' ? (
              <>
                <div
                  title={studentLabel}
                  aria-label={studentLabel}
                  className="hidden md:flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 px-2 h-9 cursor-default shrink-0"
                >
                  <Users className="h-4 w-4 text-slate-500" />
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                    {counts.studentCount.toLocaleString()}
                  </span>
                </div>

                <NotificationsDropdown />
              </>
            ) : null}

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
            pendingScholarshipsCount={counts.pendingScholarships}
            pendingClaimsCount={counts.pendingClaims}
          />

          <ScrollArea>
            {role === 'program_exec' && pathname === '/' ? null : (
              <ModuleAccessGuard moduleKey={activeModule}>{children}</ModuleAccessGuard>
            )}
          </ScrollArea>
        </div>
      </div>
    </AdminGuard>
  );
}
