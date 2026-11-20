import React from 'react';
import Link from 'next/link';
import { Mail, MapPin, ShieldCheck, ExternalLink } from 'lucide-react';
import SrcBrandLogo from '@/components/SrcBrandLogo';

export const SiteFooter: React.FC = () => {
  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-200/70 dark:border-slate-800/70">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3.5">
            <SrcBrandLogo size="md" />
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-md">
              The official digital governance, student welfare, campus wayfinding, and verified announcement platform of the Students&apos; Representative Council (SRC), Kumasi Technical University (KsTU).
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <a
                href="mailto:support@src-kstu.com"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:text-[#1E45FB] dark:hover:text-blue-400 font-mono text-[11px] border border-slate-200/80 dark:border-slate-800 transition-colors"
              >
                <Mail className="h-3.5 w-3.5 text-[#1E45FB]" aria-hidden="true" />
                <span>support@src-kstu.com</span>
              </a>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-[11px] border border-slate-200/80 dark:border-slate-800">
                <MapPin className="h-3.5 w-3.5 text-[#00E96E]" aria-hidden="true" />
                <span>Main Campus (Adum / Amakom) &amp; Adako Jachie</span>
              </span>
            </div>
          </div>

          {/* Mobile App Links */}
          <div className="md:col-span-3 space-y-2.5">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform &amp; App
            </h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/#features" className="hover:text-[#1E45FB] dark:hover:text-blue-400 transition-colors">
                  Verified Broadcasts &amp; Key Moments
                </Link>
              </li>
              <li>
                <Link href="/#campus-map" className="hover:text-[#1E45FB] dark:hover:text-blue-400 transition-colors">
                  Main &amp; Adako Jachie Campus Map
                </Link>
              </li>
              <li>
                <Link href="/#scholarships-claims" className="hover:text-[#1E45FB] dark:hover:text-blue-400 transition-colors">
                  SRC Scholarships &amp; Insurance Claims
                </Link>
              </li>
              <li>
                <a
                  href="https://admin.src-kstu.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-[#1E45FB] dark:hover:text-blue-400 transition-colors"
                >
                  <span>SRC Executive Portal</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          {/* Compliance & Store Review URLs */}
          <div className="md:col-span-4 space-y-2.5">
            <h2 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Legal, Compliance &amp; Helpdesk
            </h2>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/privacy" className="hover:text-[#1E45FB] dark:hover:text-blue-400 transition-colors font-body-bold">
                  Privacy Policy (src-kstu.com/privacy)
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#1E45FB] dark:hover:text-blue-400 transition-colors font-body-bold">
                  Terms of Use &amp; Student Welfare Rules (src-kstu.com/terms)
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[#1E45FB] dark:hover:text-blue-400 transition-colors font-body-bold">
                  Support &amp; App Review Helpdesk (src-kstu.com/support)
                </Link>
              </li>
              <li className="pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Compliant with the Ghana Data Protection Act, 2012 (Act 843), Apple App Store Review Guidelines, and Google Play Developer Policies.
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1E45FB]" aria-hidden="true" />
            <span>
              &copy; {new Date().getFullYear()} Students&apos; Representative Council, Kumasi Technical University (KsTU). All rights reserved.
            </span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px]">
            <span>Bundle ID: com.kstu.src</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span>SSO: @kstu.edu.gh</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
