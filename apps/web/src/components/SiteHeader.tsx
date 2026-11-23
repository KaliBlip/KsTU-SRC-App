'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ExternalLink } from 'lucide-react';
import SrcBrandLogo from '@/components/SrcBrandLogo';

interface NavLinkItem {
  href: string;
  label: string;
}

const PRIMARY_LINKS: NavLinkItem[] = [
  { href: '/', label: 'Overview' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
  { href: '/support', label: 'Support' },
];

export const SiteHeader: React.FC = () => {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isCurrentPath = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname?.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/70 bg-white/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-lg"
        >
          <SrcBrandLogo size="md" />
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-2">
          <ul className="hidden md:flex items-center gap-1">
            {PRIMARY_LINKS.map((item) => {
              const active = isCurrentPath(item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`inline-flex items-center h-9 px-3.5 rounded-lg text-sm font-semibold transition-colors ${
                      active
                        ? 'bg-[#EEF2FF] text-[#1E45FB]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <a
            href="https://kstu-src-admin.pages.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 ml-2 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-900 text-sm font-semibold transition-colors"
          >
            <span>Executive portal</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-primary-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-primary-menu"
          className="md:hidden border-t border-slate-200/70 bg-white px-4 py-3 space-y-1 shadow-lg"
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
                    className={`flex items-center h-10 px-3 rounded-lg text-sm font-semibold ${
                      active
                        ? 'bg-[#EEF2FF] text-[#1E45FB]'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="pt-2 border-t border-slate-100">
            <a
              href="https://kstu-src-admin.pages.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 h-10 px-3 rounded-lg bg-slate-100 text-slate-900 text-sm font-semibold"
            >
              <span>Executive portal</span>
              <ExternalLink className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : null}
    </header>
  );
};

export default SiteHeader;
