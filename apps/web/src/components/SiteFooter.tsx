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
          <span className="text-xs text-slate-500">
            &copy; {new Date().getFullYear()} KsTU SRC
          </span>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500"
        >
          <Link href="/about" className="hover:text-slate-900 transition-colors">
            About
          </Link>
          <Link href="/privacy" className="hover:text-slate-900 transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-slate-900 transition-colors">
            Terms
          </Link>
          <Link href="/support" className="hover:text-slate-900 transition-colors">
            Support
          </Link>
          <a
            href="https://kstu-src-admin.pages.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-900 transition-colors"
          >
            Executive portal
          </a>
          <a
            href="mailto:support@src-kstu.com"
            className="text-[#1E45FB] hover:underline"
          >
            support@src-kstu.com
          </a>
        </nav>
      </div>
    </footer>
  );
};

export default SiteFooter;
