'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Megaphone,
  GraduationCap,
  HeartHandshake,
  MapPin,
  BookOpen,
  FolderOpen,
  UserCog,
  FileCheck2,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface SidebarProps {
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  pendingScholarshipsCount?: number;
  pendingClaimsCount?: number;
}

type NavItem = {
  href: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  count?: number;
  adminOnly?: boolean;
};

type NavGroup = { label?: string; items: NavItem[] };

export const Sidebar: React.FC<SidebarProps> = ({
  isMobileOpen,
  onCloseMobile,
  isCollapsed = false,
  onToggleCollapse,
  pendingScholarshipsCount = 0,
  pendingClaimsCount = 0,
}) => {
  const pathname = usePathname();
  const { user, profile, role } = useAuth();

  const displayName =
    profile?.full_name?.trim() || user?.email?.split('@')[0] || 'SRC Executive';
  const initials = displayName.charAt(0).toUpperCase();

  const groups: NavGroup[] = [
    {
      items: [
        { href: '/', label: 'Overview', Icon: LayoutDashboard },
        { href: '/announcements', label: 'Announcements', Icon: Megaphone },
      ],
    },
    {
      label: 'Welfare',
      items: [
        {
          href: '/scholarships',
          label: 'Scholarships',
          Icon: GraduationCap,
          count: pendingScholarshipsCount,
        },
        { href: '/claims', label: 'Claims', Icon: HeartHandshake, count: pendingClaimsCount },
      ],
    },
    {
      label: 'Campus',
      items: [
        { href: '/campus-map', label: 'Campus map', Icon: MapPin },
        { href: '/academics', label: 'Academics', Icon: BookOpen },
      ],
    },
    {
      label: 'Admin',
      items: [
        { href: '/handover', label: 'Executives', Icon: UserCog, adminOnly: true },
        { href: '/audit-logs', label: 'Audit log', Icon: FileCheck2, adminOnly: true },
      ],
    },
  ];

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderItem = ({ href, label, Icon, count }: NavItem, collapsed: boolean) => {
    const active = isRouteActive(href);
    return (
      <Link
        key={href}
        href={href}
        onClick={onCloseMobile}
        title={collapsed ? label : undefined}
        aria-label={collapsed ? label : undefined}
        aria-current={active ? 'page' : undefined}
        className={`relative flex items-center h-10 rounded-lg transition-colors ${
          collapsed ? 'justify-center' : 'gap-3 px-3'
        } ${
          active
            ? 'bg-[#EEF2FF] text-[#1E45FB] dark:bg-blue-950/50 dark:text-blue-300'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
        }`}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" />
        {collapsed ? (
          count ? (
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#1E45FB]" />
          ) : null
        ) : (
          <>
            <span className="flex-1 truncate text-sm font-medium">{label}</span>
            {count ? (
              <span className="min-w-6 h-6 px-1.5 rounded-full bg-[#1E45FB] text-white text-xs font-semibold flex items-center justify-center tabular-nums">
                {count}
              </span>
            ) : null}
          </>
        )}
      </Link>
    );
  };

  const renderNavContent = (collapsed: boolean) => (
    <div className="flex flex-col h-full bg-[#FAFBFB] dark:bg-slate-900">
      <nav className={`flex-1 overflow-y-auto py-4 ${collapsed ? 'px-2' : 'px-3'} space-y-6`}>
        {groups.map((group, i) => {
          const items = group.items.filter((item) => !item.adminOnly || role === 'admin');
          if (items.length === 0) return null;
          return (
            <div key={group.label ?? i} className="space-y-1">
              {group.label && !collapsed ? (
                <p className="px-3 pb-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {group.label}
                </p>
              ) : null}
              {items.map((item) => renderItem(item, collapsed))}
            </div>
          );
        })}
      </nav>

      <div
        className={`shrink-0 border-t border-slate-200/70 dark:border-slate-800 p-3 ${
          collapsed ? 'flex flex-col items-center gap-2' : 'space-y-1'
        }`}
      >
        <Link
          href="/reset-password"
          onClick={onCloseMobile}
          title={collapsed ? displayName : undefined}
          className={`flex items-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${
            collapsed ? 'p-1' : 'gap-3 p-2'
          }`}
        >
          <span className="h-8 w-8 rounded-full bg-[#1E45FB] text-white text-sm font-semibold flex items-center justify-center shrink-0">
            {initials}
          </span>
          {collapsed ? null : (
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate">
                {displayName}
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                {role === 'admin' ? 'Super admin' : 'Executive'}
              </span>
            </span>
          )}
        </Link>

          {(collapsed || openSections.governance) ? (
            <div className={collapsed ? 'space-y-1' : 'space-y-1 mt-1'}>
              {renderNavItem(
                '/resources',
                'Campus Resources',
                FolderOpen,
                undefined,
                undefined,
                collapsed,
              )}
              {renderNavItem(
                '/campus-map',
                'Campus Landmarks',
                MapPin,
                undefined,
                undefined,
                collapsed,
              )}
              {renderNavItem(
                '/academics',
                'Academic Registry',
                BookOpen,
                undefined,
                undefined,
                collapsed,
              )}
              {renderNavItem(
                '/handover',
                'Executive Handover',
                UserCog,
                undefined,
                undefined,
                collapsed,
              )}
              {renderNavItem(
                '/audit-logs',
                'Security Audit Logs',
                FileCheck2,
                undefined,
                undefined,
                collapsed,
              )}
            </div>
          ) : null}
        </div>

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
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`flex items-center h-9 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition-colors cursor-pointer ${
              collapsed ? 'w-9 justify-center' : 'w-full gap-3 px-3 text-sm'
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px]" />
            ) : (
              <>
                <PanelLeftClose className="h-[18px] w-[18px]" />
                <span>Collapse</span>
              </>
            )}
          </button>
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden md:flex flex-col shrink-0 min-h-0 overflow-hidden border-r border-slate-200/70 dark:border-slate-800 transition-[width] duration-200 ease-in-out ${
          isCollapsed ? 'w-[4.5rem]' : 'w-60'
        }`}
      >
        {renderNavContent(isCollapsed)}
      </aside>

      {isMobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-950/40" onClick={onCloseMobile} />
          <div className="relative w-64 max-w-[85%] h-full z-10 shadow-xl">
            {renderNavContent(false)}
          </div>
        </div>
      ) : null}
    </>
  );
};

export default Sidebar;
