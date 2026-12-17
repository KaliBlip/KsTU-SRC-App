import React from 'react';
import Link from 'next/link';
import SrcBrandLogo from '@/components/SrcBrandLogo';

export const SiteFooter: React.FC = () => {
  return (
    <footer className="border-t border-slate-200/70 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SrcBrandLogo size="sm" />
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            &copy; {new Date().getFullYear()} KsTU SRC
          </span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-500 font-ui"
        >
          <Link href="/about" className="min-h-11 inline-flex items-center hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-md px-1">
            About
          </Link>
          <Link href="/privacy" className="min-h-11 inline-flex items-center hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-md px-1">
            Privacy
          </Link>
          <Link href="/terms" className="min-h-11 inline-flex items-center hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-md px-1">
            Terms
          </Link>
          <Link href="/support" className="min-h-11 inline-flex items-center hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-md px-1">
            Support
          </Link>
          <a
            href="https://kstu-src-admin.pages.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-11 inline-flex items-center hover:text-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-md px-1"
          >
            Executive portal
          </a>
          <a
            href="mailto:support@src-kstu.com"
            className="min-h-11 inline-flex items-center text-[#1E45FB] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB] rounded-md px-1"
          >
            support@src-kstu.com
          </a>
        </nav>
      </div>
    </footer>
  );
};

export default SiteFooter;
