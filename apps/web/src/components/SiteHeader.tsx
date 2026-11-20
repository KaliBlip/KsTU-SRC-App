'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ShieldCheck, ExternalLink } from 'lucide-react';
import SrcBrandLogo from '@/components/SrcBrandLogo';
import ThemeToggle from '@/components/ThemeToggle';

interface NavLinkItem {
  href: string;
  label: string;
}

const PRIMARY_LINKS: NavLinkItem[] = [
  { href: '/', label: 'App Showcase' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Use' },
  { href: '/support', label: 'Support & Helpdesk' },
];

export const SiteHeader: React.FC = () => {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isCurrentPath = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-xl"
        >
          <SrcBrandLogo size="md" />
        </Link>

        {/* Single Semantic Primary Navigation Landmark */}
        <nav aria-label="Primary" className="flex items-center gap-2">
          <ul className="hidden md:flex items-center gap-1.5">
            {PRIMARY_LINKS.map((item) => {
              const active = isCurrentPath(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-body-bold transition-all ${
                      active
                        ? 'bg-[#EEF2FF] dark:bg-blue-950/80 text-[#1E45FB] dark:text-blue-300 border border-[#1E45FB]/40 dark:border-blue-500/50 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-900'
                    }`}
                  >
                    {active ? (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#1E45FB] dark:bg-[#00E96E]"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2 ml-2">
            <ThemeToggle />

            <a
              href="https://admin.src-kstu.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-100 text-xs font-body-bold transition-colors shadow-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#00E96E] dark:text-[#1E45FB]" aria-hidden="true" />
              <span>Executive Portal</span>
              <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-primary-menu"
              className="md:hidden inline-flex items-center justify-center h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-body-bold gap-1.5 cursor-pointer"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Narrow Screen Collapsible Menu Panel */}
      {mobileOpen ? (
        <div
          id="mobile-primary-menu"
          className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-1.5 shadow-lg"
        >
          <ul className="space-y-1">
            {PRIMARY_LINKS.map((item) => {
              const active = isCurrentPath(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-body-bold ${
                      active
                        ? 'bg-[#EEF2FF] dark:bg-blue-950/80 text-[#1E45FB] dark:text-blue-300 border border-[#1E45FB]/40'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <span>{item.label}</span>
                    {active ? (
                      <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#1E45FB] text-white">
                        Current
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <a
              href="https://admin.src-kstu.com"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-body-bold"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#00E96E] dark:text-[#1E45FB]" aria-hidden="true" />
              <span>Executive Portal (admin.src-kstu.com)</span>
              <ExternalLink className="h-3 w-3 opacity-75" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
};

export default SiteHeader;
