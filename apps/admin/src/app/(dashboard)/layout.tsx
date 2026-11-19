'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AdminGuard } from '@/components/AdminGuard';
import {
  LayoutDashboard,
  Megaphone,
  GraduationCap,
  MapPin,
  Newspaper,
  Vote,
  BookOpen,
  Settings,
  LogOut,
  Shield,
  Menu,
  X,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

const NAVIGATION_ITEMS = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Announcements', href: '/announcements', icon: Megaphone },
  { name: 'Scholarships & Welfare', href: '/scholarships', icon: GraduationCap },
  { name: 'Campus Landmarks', href: '/landmarks', icon: MapPin },
  { name: 'Campus Feeds & Polls', href: '/feeds', icon: Newspaper },
  { name: 'Elections & Voting', href: '/polls', icon: Vote },
  { name: 'Academic Resources', href: '/academics', icon: BookOpen },
  { name: 'Executive Settings', href: '/settings', icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, profile, role, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <AdminGuard>
      <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col md:flex-row">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-stone-900 border-b border-stone-800 sticky top-0 z-40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-sm text-stone-100">KsTU SRC Admin</span>
              <span className="block text-[10px] text-amber-400 font-mono uppercase tracking-wider">
                {role || 'Executive'}
              </span>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Sidebar Navigation */}
        <aside
          className={`
            fixed inset-y-0 left-0 z-50 w-64 bg-stone-900/95 border-r border-stone-800 backdrop-blur-md flex flex-col justify-between
            transform transition-transform duration-200 ease-in-out md:translate-x-0 md:static md:z-auto
            ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
          `}
        >
          {/* Top Brand */}
          <div className="p-5 border-b border-stone-800/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow-inner">
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold text-sm text-stone-100 truncate">KsTU SRC Portal</h2>
                <p className="text-xs text-stone-400 truncate">Executive Administration</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-stone-950/70 border border-stone-800 text-xs">
              <span className="text-stone-400">Role</span>
              <span className="font-mono text-[11px] font-semibold text-amber-400 uppercase">
                {role === 'admin' ? 'Super Admin' : 'SRC Executive'}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {NAVIGATION_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`
                    flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all group
                    ${
                      isActive
                        ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20 shadow-sm'
                        : 'text-stone-400 hover:text-stone-200 hover:bg-stone-800/60'
                    }
                  `}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-stone-500 group-hover:text-stone-300'}`} />
                    <span>{item.name}</span>
                  </div>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-amber-400" />}
                </Link>
              );
            })}
          </nav>

          {/* Footer User Pill */}
          <div className="p-3 border-t border-stone-800/80 bg-stone-950/40">
            <div className="p-2.5 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-between">
              <div className="min-w-0 pr-2">
                <p className="text-xs font-semibold text-stone-200 truncate">
                  {profile?.full_name || user?.email?.split('@')[0] || 'Executive'}
                </p>
                <p className="text-[10px] text-stone-500 truncate">{user?.email}</p>
              </div>
              <button
                onClick={() => signOut()}
                aria-label="Sign out of executive portal"
                title="Sign out"
                className="p-1.5 rounded-lg text-stone-400 hover:text-red-400 hover:bg-red-950/40 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile menu backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-stone-950/80 backdrop-blur-xs z-40 md:hidden"
          />
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
          {/* Top Bar on Desktop */}
          <header className="hidden md:flex items-center justify-between px-8 py-4 bg-stone-900/60 border-b border-stone-800/80 backdrop-blur-sm sticky top-0 z-30">
            <div className="flex items-center gap-2 text-xs text-stone-400">
              <span className="text-stone-500 font-medium">Kumasi Technical University</span>
              <span>/</span>
              <span className="text-amber-400 font-semibold uppercase tracking-wider text-[11px]">
                {pathname === '/' ? 'Executive Dashboard' : pathname.replace('/', '').toUpperCase()}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-800/40 text-[11px] font-medium text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                Edge Workers Active
              </div>

              <a
                href="https://src-kstu.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-stone-400 hover:text-stone-200 transition-colors"
              >
                <span>Live Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </header>

          {/* Page Body */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </AdminGuard>
  );
}
