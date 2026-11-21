import React from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import SrcBrandLogo from '@/components/SrcBrandLogo';

export const SiteFooter: React.FC = () => {
  return (
    <footer className="border-t border-slate-200/70 bg-white text-slate-600">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-slate-100">
          <div className="md:col-span-5 space-y-3">
            <SrcBrandLogo size="md" />
            <p className="text-sm leading-relaxed text-slate-500 max-w-md">
              The official digital hub of the Students&apos; Representative Council, Kumasi
              Technical University — announcements, study resources, campus map, scholarships, and
              student welfare claims.
            </p>
            <p className="text-sm text-slate-500">
              Main Campus (Adum / Amakom) &amp; Adako Jachie ·{' '}
              <a
                href="mailto:support@src-kstu.com"
                className="text-[#1E45FB] hover:underline font-semibold"
              >
                support@src-kstu.com
              </a>
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Platform</h2>
            <ul className="space-y-2 text-sm text-slate-500">
              <li>
                <Link href="/#features" className="hover:text-slate-900 transition-colors">
                  Announcements &amp; news
                </Link>
              </li>
              <li>
                <Link href="/#resources" className="hover:text-slate-900 transition-colors">
                  Past questions &amp; legal docs
                </Link>
              </li>
              <li>
                <Link href="/#campus-map" className="hover:text-slate-900 transition-colors">
                  Campus map
                </Link>
              </li>
              <li>
                <Link href="/#scholarships-claims" className="hover:text-slate-900 transition-colors">
                  Scholarships &amp; claims
                </Link>
              </li>
              <li>
                <a
                  href="https://admin.src-kstu.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-slate-900 transition-colors"
                >
                  <span>Executive portal</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Legal &amp; helpdesk</h2>
            <ul className="space-y-2 text-sm text-slate-500">
              <li>
                <Link href="/privacy" className="hover:text-slate-900 transition-colors">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-slate-900 transition-colors">
                  Terms of use
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-slate-900 transition-colors">
                  Support &amp; FAQ
                </Link>
              </li>
            </ul>
            <p className="text-xs text-slate-400 pt-1 leading-relaxed">
              Compliant with the Ghana Data Protection Act, 2012 (Act 843), Apple App Store, and
              Google Play policies.
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            &copy; {new Date().getFullYear()} Students&apos; Representative Council, Kumasi
            Technical University (KsTU).
          </span>
          <span>@kstu.edu.gh student platform</span>
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
