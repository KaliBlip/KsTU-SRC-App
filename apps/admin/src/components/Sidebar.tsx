'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Megaphone,
  PlusCircle,
  GraduationCap,
  HeartHandshake,
  MapPin,
  BookOpen,
  FolderOpen,
  UserCog,
  FileCheck2,
  ChevronDown,
  ChevronRight,
  Search,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@kstu-src/shared';

interface SidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  pendingScholarshipsCount?: number;
  pendingClaimsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isMobileOpen,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
  pendingScholarshipsCount = 1,
  pendingClaimsCount = 1,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, role, canAccess } = useAuth();
  const [searchFilter, setSearchFilter] = useState('');

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    communications: true,
    welfare: true,
    campus: true,
    governance: true,
  });

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const displayName =
    profile?.full_name?.trim() || user?.email?.split('@')[0] || 'SRC Executive';
  const initials = displayName.charAt(0).toUpperCase();

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/announcements') {
      return pathname === '/announcements';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNavItem = (
    href: string,
    label: string,
    Icon: React.ComponentType<{ className?: string }>,
    rightContent?: React.ReactNode,
    badgeDotColor?: 'yellow' | 'rose' | 'green',
    collapsedMode: boolean = false,
  ) => {
    const active = isRouteActive(href);

    if (
      searchFilter.trim() &&
      !label.toLowerCase().includes(searchFilter.toLowerCase().trim())
    ) {
      return null;
    }

    if (collapsedMode) {
      return (
        <Link
          key={href}
          href={href}
          onClick={onCloseMobile}
          title={label}
          aria-label={label}
          className={`relative w-full h-10 flex items-center justify-center rounded-xl transition-all cursor-pointer group ${
            active
              ? 'bg-[#1E45FB] text-white font-semibold shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
          }`}
        >
          <span className="inline-flex relative">
            <Icon
              className={`h-4.5 w-4.5 shrink-0 transition-transform group-hover:scale-110 ${
                active
                  ? 'text-white'
                  : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
              }`}
            />
            {badgeDotColor ? (
              <span
                className={`absolute -top-1 -right-1 h-2 w-2 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                  badgeDotColor === 'yellow'
                    ? 'bg-[#FFE600]'
                    : badgeDotColor === 'rose'
                      ? 'bg-rose-500'
                      : 'bg-[#00E96E]'
                }`}
              />
            ) : null}
          </span>
        </Link>
      );
    }

    return (
      <Link
        key={href}
        href={href}
        onClick={onCloseMobile}
        className={`w-full h-10 flex items-center justify-between px-3 rounded-xl text-left transition-all cursor-pointer group ${
          active
            ? 'bg-[#1E45FB] text-white font-semibold shadow-xs'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Icon
            className={`h-4.5 w-4.5 shrink-0 transition-transform group-hover:scale-110 ${
              active
                ? 'text-white'
                : 'text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white'
            }`}
          />
          <span className="truncate text-[13px] font-medium leading-none">{label}</span>
        </div>
        {rightContent}
      </Link>
    );
  };

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-[#FAFBFB] dark:bg-slate-900 text-slate-700 dark:text-slate-300 select-none">
      {/* 1. Quick Search / Expand trigger */}
      {collapsed ? (
        <div className="pt-2.5 pb-1 px-2 shrink-0 flex justify-center">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Search menu (Click to expand sidebar)"
            aria-label="Search menu"
            className="h-9 w-9 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800 cursor-pointer transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="px-2.5 pt-2.5 pb-1 shrink-0">
          <div className="relative flex items-center">
            <Search className="h-4 w-4 absolute left-3 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="Search menu..."
              className="w-full h-9 bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 rounded-xl pl-9 pr-8 text-[13px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] shadow-2xs transition-all"
            />
            <kbd className="absolute right-2 px-1.5 py-0.5 text-[9px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-700 rounded-md border border-slate-200 dark:border-slate-600 pointer-events-none">
              /
            </kbd>
          </div>
        </div>
      )}

      {/* 2. Navigation Scrollable Area */}
      <nav
        className={`flex-1 overflow-y-auto ${
          collapsed ? 'px-1.5 py-2 space-y-1.5' : 'px-2 py-2 space-y-3'
        } text-xs`}
      >
        {/* Core Overview */}
        <div>
          {renderNavItem(
            '/',
            'Dashboard Overview',
            LayoutDashboard,
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isRouteActive('/') ? 'bg-[#00E96E]' : 'bg-transparent'
              }`}
            />,
            undefined,
            collapsed,
          )}
        </div>

        {/* SECTION: COMMUNICATIONS & MEDIA */}
        {canAccess('announcements') ? (
        <div>
          {collapsed ? (
            <div className="my-1.5 mx-2 border-t border-slate-200/80 dark:border-slate-800/80" />
          ) : (
            <button
              type="button"
              onClick={() => toggleSection('communications')}
              className="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
            >
              <span>Communications &amp; Media</span>
              {openSections.communications ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          {(collapsed || openSections.communications) ? (
            <div className={collapsed ? 'space-y-1' : 'space-y-1 mt-1'}>
              {renderNavItem(
                '/announcements',
                'Announcements Feed',
                Megaphone,
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-medium border ${
                    isRouteActive('/announcements')
                      ? 'bg-white/20 text-white border-white/30'
                      : 'bg-blue-50 dark:bg-blue-950/40 text-[#1E45FB] dark:text-blue-400 border border-[#1E45FB]/25'
                  }`}
                >
                  Push
                </span>,
                'green',
                collapsed,
              )}
              {renderNavItem(
                '/announcements/editor',
                'Publish Communiqué',
                PlusCircle,
                undefined,
                undefined,
                collapsed,
              )}
            </div>
          ) : null}
        </div>
        ) : null}

        {/* SECTION: WELFARE & CLAIMS */}
        {(canAccess('scholarships') || canAccess('claims')) ? (
        <div>
          {collapsed ? (
            <div className="my-1.5 mx-2 border-t border-slate-200/80 dark:border-slate-800/80" />
          ) : (
            <div className="flex items-center justify-between px-2.5 py-1 text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
              <span>Welfare &amp; Claims</span>
              {pendingScholarshipsCount + pendingClaimsCount > 0 ? (
                <span className="text-[10px] font-semibold bg-[#FFE600] text-slate-900 border border-[#FFE600]/80 px-1.5 py-0.5 rounded-full">
                  {pendingScholarshipsCount + pendingClaimsCount} pending
                </span>
              ) : null}
            </div>
          )}

          <div className={collapsed ? 'space-y-1' : 'space-y-1 mt-1'}>
            {canAccess('scholarships') ? renderNavItem(
              '/scholarships',
              'Scholarships Console',
              GraduationCap,
              pendingScholarshipsCount > 0 ? (
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    isRouteActive('/scholarships')
                      ? 'bg-[#FFE600] text-slate-900 font-bold border-[#FFE600]/90'
                      : 'bg-[#FFE600]/20 text-slate-900 dark:text-[#FFE600] border-[#FFE600]/60'
                  }`}
                >
                  Queue
                </span>
              ) : null,
              pendingScholarshipsCount > 0 ? 'yellow' : undefined,
              collapsed,
            ) : null}
            {canAccess('claims') ? renderNavItem(
              '/claims',
              'Insurance Claims',
              HeartHandshake,
              pendingClaimsCount > 0 ? (
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full border ${
                    isRouteActive('/claims')
                      ? 'bg-rose-500 text-white border-rose-400'
                      : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200'
                  }`}
                >
                  SIC
                </span>
              ) : null,
              pendingClaimsCount > 0 ? 'rose' : undefined,
              collapsed,
            ) : null}
          </div>
        </div>
        ) : null}

        {/* SECTION: CAMPUS & GOVERNANCE */}
        {(canAccess('resources') || canAccess('campus_map') || canAccess('academics') || canAccess('handover') || canAccess('audit_logs')) ? (
        <div>
          {collapsed ? (
            <div className="my-1.5 mx-2 border-t border-slate-200/80 dark:border-slate-800/80" />
          ) : (
            <button
              type="button"
              onClick={() => toggleSection('governance')}
              className="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
            >
              <span>Campus &amp; Governance</span>
              {openSections.governance ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          {(collapsed || openSections.governance) ? (
            <div className={collapsed ? 'space-y-1' : 'space-y-1 mt-1'}>
              {canAccess('resources') ? renderNavItem(
                '/resources',
                'Campus Resources',
                FolderOpen,
                undefined,
                undefined,
                collapsed,
              ) : null}
              {canAccess('campus_map') ? renderNavItem(
                '/campus-map',
                'Campus Landmarks',
                MapPin,
                undefined,
                undefined,
                collapsed,
              ) : null}
              {canAccess('academics') ? renderNavItem(
                '/academics',
                role === 'faculty_exec' || role === 'dept_exec'
                  ? 'Student Directory'
                  : 'Academic Registry',
                BookOpen,
                undefined,
                undefined,
                collapsed,
              ) : null}
              {canAccess('handover') ? renderNavItem(
                '/handover',
                'Users & Roles',
                UserCog,
                undefined,
                undefined,
                collapsed,
              ) : null}
              {canAccess('audit_logs') ? renderNavItem(
                '/audit-logs',
                'Security Audit Logs',
                FileCheck2,
                undefined,
                undefined,
                collapsed,
              ) : null}
            </div>
          ) : null}
        </div>
        ) : null}

        {/* External Portals */}
        {!collapsed ? (
          <div className="pt-1">
            <div className="px-2.5 py-1 text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
              <span>KsTU Portals</span>
            </div>
            <div className="space-y-0.5 mt-0.5">
              <a
                href="https://src-kstu.com"
                target="_blank"
                rel="noreferrer"
                className="w-full h-9 flex items-center justify-between px-3 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition-all"
              >
                <span className="text-[12px] font-medium">Public Landing Site</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </a>
              <a
                href="https://kstu.edu.gh"
                target="_blank"
                rel="noreferrer"
                className="w-full h-9 flex items-center justify-between px-3 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition-all"
              >
                <span className="text-[12px] font-medium">Official KsTU Portal</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </a>
            </div>
          </div>
        ) : null}
      </nav>

      {/* 3. Bottom User Profile & Collapse Toggle */}
      {collapsed ? (
        <div className="p-2 border-t border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900/60 shrink-0 flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => router.push('/reset-password')}
            title={`${displayName} (${role ? ROLE_LABELS[role] : 'Executive'})`}
            aria-label="Executive Profile"
            className="relative p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <div className="h-8.5 w-8.5 rounded-full bg-[#1E45FB] text-white font-display text-xs flex items-center justify-center shrink-0 shadow-2xs">
              {initials}
            </div>
            <span className="absolute bottom-1 right-1 h-2 w-2 rounded-full bg-[#00E96E] ring-2 ring-white dark:ring-slate-900" />
          </button>

          {onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Expand sidebar (⌘B)"
              aria-label="Expand sidebar"
              className="h-9 w-9 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
            >
              <PanelLeftOpen className="h-4.5 w-4.5" />
            </button>
          ) : null}
        </div>
      ) : (
        <div className="p-2.5 border-t border-slate-200/70 dark:border-slate-800 bg-white dark:bg-slate-900/60 shrink-0 space-y-1.5">
          <div
            onClick={() => router.push('/reset-password')}
            className="flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors cursor-pointer group"
            title="View executive profile & credentials"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative">
                <div className="h-8.5 w-8.5 rounded-full bg-[#1E45FB] text-white font-display text-xs flex items-center justify-center shrink-0 shadow-2xs">
                  {initials}
                </div>
                <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-[#00E96E] ring-2 ring-white dark:ring-slate-900" />
              </div>
              <div className="min-w-0 leading-tight">
                <span className="font-semibold text-xs text-slate-900 dark:text-white truncate block group-hover:text-[#1E45FB] transition-colors">
                  {displayName}
                </span>
                <span className="text-[11px] text-slate-400 truncate block">
                  {user?.email || 'executive@src-kstu.com'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                router.push('/reset-password');
              }}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Executive settings"
              title="Manage security credentials"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>

          {onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="w-full h-10 flex items-center justify-between px-3 text-[13px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/60 rounded-xl cursor-pointer transition-colors"
              title="Collapse sidebar (⌘B)"
              aria-label="Collapse sidebar"
            >
              <span className="flex items-center gap-3">
                <PanelLeftClose className="h-4.5 w-4.5" />
                <span>Collapse sidebar</span>
              </span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
                ⌘B
              </kbd>
            </button>
          ) : null}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar with Collapsible Rail Transition */}
      <aside
        className={`hidden md:flex flex-col shrink-0 min-h-0 overflow-hidden p-2.5 transition-[width] duration-250 ease-in-out ${
          isCollapsed ? 'w-[4.75rem]' : 'w-[16.5rem] lg:w-[17.5rem]'
        }`}
      >
        <div className="h-full overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
          {renderNavContent(isCollapsed)}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {isMobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative w-64 max-w-[85%] h-full z-10 shadow-2xl border-r border-slate-200/80 dark:border-slate-800">
            {renderNavContent(false)}
          </div>
        </div>
      ) : null}
    </>
  );
};

export default Sidebar;
