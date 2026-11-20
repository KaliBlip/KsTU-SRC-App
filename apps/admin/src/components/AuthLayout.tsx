'use client';

import React from 'react';
import { ShieldCheck, Clock, Shield } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="min-h-screen w-full bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row antialiased text-slate-900 dark:text-slate-100 transition-colors">
      {/* Left Column: Enterprise Operations & Branding Visual */}
      <div className="relative w-full lg:w-[46%] xl:w-[42%] min-h-[320px] lg:min-h-screen bg-slate-900 flex flex-col justify-between p-6 sm:p-10 lg:p-12 overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 text-white">
        {/* Background Scrim & Dot Matrix */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-slate-900" />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />
        </div>

        {/* Top Operational Status Bar */}
        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-[#1E45FB]/20 border border-[#1E45FB]/40 flex items-center justify-center text-white">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <span className="text-lg font-display tracking-tight text-white block leading-tight">
                  KsTU SRC Executive
                </span>
                <span className="text-[11px] text-slate-400 font-mono tracking-wider">
                  OPERATIONS &amp; ADMIN PORTAL
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-mono text-[#1E45FB] dark:text-blue-400 bg-slate-900/90 border border-[#1E45FB]/40 px-2.5 py-1 rounded">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00E96E] animate-pulse" />
              <span>SYSTEMS ONLINE</span>
            </div>
          </div>
        </div>

        {/* Center Operational Narrative & Metrics */}
        <div className="relative z-10 my-8 lg:my-0 max-w-md">
          <h2 className="text-2xl sm:text-3xl font-display tracking-tight text-white mb-3 text-balance leading-snug">
            Centralized Student Governance &amp; Welfare Operations
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed mb-6">
            Enterprise authentication interface for verified KsTU SRC executives, welfare committee
            officers, and system administrators.
          </p>

          {/* Operational Metrics */}
          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-800">
            <div className="space-y-0.5">
              <span className="text-xl font-bold font-mono text-white tabular-nums">
                12,480
              </span>
              <span className="text-[11px] text-[#1E45FB] dark:text-blue-400 block font-mono">
                99.8% Entra Verified
              </span>
            </div>

            <div className="space-y-0.5">
              <span className="text-xl font-bold font-mono text-white tabular-nums">
                2 Campuses
              </span>
              <span className="text-[11px] text-slate-400 block font-mono">
                Main Campus &amp; Adako Jachie
              </span>
            </div>
          </div>
        </div>

        {/* Footer Security Badges */}
        <div className="relative z-10 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#00E96E]" />
            <span>TLS 1.3 / Supabase RLS Enclave</span>
          </span>
          <span className="flex items-center gap-1.5 font-mono">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>Append-Only Audit Trail</span>
          </span>
        </div>
      </div>

      {/* Right Column: Clean Login UI/UX Form Area */}
      <div className="flex-1 flex flex-col justify-between p-4 sm:p-8 lg:p-12 xl:p-14 bg-white dark:bg-slate-950 transition-colors">
        <div className="flex items-center justify-end pb-4">
          <ThemeToggle />
        </div>

        <div className="flex-1 flex items-center justify-center py-4">
          <div className="w-full max-w-md">{children}</div>
        </div>

        <div className="pt-6 border-t border-slate-200 dark:border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>KsTU Students&apos; Representative Council © {new Date().getFullYear()}</span>
          <span className="font-mono">SUPPORT DESK: support@src-kstu.com</span>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
