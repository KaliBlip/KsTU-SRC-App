'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ExternalLink } from '@/components/icons';
import SrcBrandLogo from '@/components/SrcBrandLogo';

interface NavLinkItem {
  href: string;
  label: string;
}

const PRIMARY_LINKS: NavLinkItem[] = [
  { href: '/', label: 'Overview' },
  { href: '/about', label: 'About' },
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
    <header className="sticky top-0 z-40 w-full border-b border-slate-900/[0.08] bg-white/80 backdrop-blur-xl backdrop-saturate-150">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="min-h-11 inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] focus-visible:ring-offset-2 rounded-lg"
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
                    className={`inline-flex items-center min-h-10 px-3.5 rounded-lg text-[13px] font-ui transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] ${
                      active
                        ? 'bg-[#EEF2FF] text-[#1E45FB]'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-900/[0.04]'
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
            className="hidden sm:inline-flex items-center gap-1.5 min-h-10 px-3.5 ml-2 rounded-lg bg-slate-900/[0.05] hover:bg-slate-900/[0.09] text-slate-900 text-[13px] font-ui active:scale-[0.97] motion-reduce:active:scale-100 transition-[background-color,color,border-color,transform] duration-[160ms] ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB]"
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
            className="md:hidden relative inline-flex items-center justify-center h-11 w-11 rounded-xl text-slate-700 hover:bg-slate-900/[0.05] active:scale-[0.97] motion-reduce:active:scale-100 transition-[background-color,color,transform] duration-[160ms] ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] cursor-pointer"
          >
            <span
              aria-hidden={mobileOpen}
              className={`absolute inset-0 inline-flex items-center justify-center transition-[opacity,transform] duration-[160ms] ease-[var(--ease-out)] ${
                mobileOpen ? 'opacity-0 rotate-90 scale-90' : 'opacity-100 rotate-0 scale-100'
              }`}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </span>
            <span
              aria-hidden={!mobileOpen}
              className={`absolute inset-0 inline-flex items-center justify-center transition-[opacity,transform] duration-[160ms] ease-[var(--ease-out)] ${
                mobileOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-90'
              }`}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </span>
          </button>
        </nav>
      </div>

      <div
        id="mobile-primary-menu"
        data-open={mobileOpen}
        inert={!mobileOpen || undefined}
        className={`md:hidden absolute left-0 right-0 top-full border-t border-slate-200/70 bg-white px-4 py-3 space-y-1 shadow-lg origin-top transition-[opacity,transform,visibility] duration-200 ease-[var(--ease-out)] ${
          mobileOpen
            ? 'opacity-100 translate-y-0 visible'
            : 'opacity-0 -translate-y-2 pointer-events-none invisible'
        }`}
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
                  className={`flex items-center min-h-11 px-3 rounded-xl text-sm font-ui transition-colors duration-150 ${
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
            className="w-full inline-flex items-center justify-center gap-2 min-h-11 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-900 text-sm font-ui active:scale-[0.97] motion-reduce:active:scale-100 transition-[background-color,color,border-color,transform] duration-[160ms] ease-[var(--ease-out)]"
          >
            <span>Executive portal</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
};

export default SiteHeader;
