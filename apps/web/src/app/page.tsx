import React from 'react';
import Link from 'next/link';
import {
  Bell,
  MapPin,
  GraduationCap,
  HeartHandshake,
  ShieldCheck,
  WifiOff,
  Smartphone,
  ArrowRight,
  CheckCircle2,
  Lock,
  Sparkles,
  Compass,
  FileCheck2,
  Building2,
  Mail,
} from 'lucide-react';

const PLATFORM_KPIS = [
  {
    label: 'Active Student Body',
    value: '15,000+',
    subtext: 'Authenticated via @kstu.edu.gh Microsoft Entra SSO',
    badge: '8 Faculties + Grad School',
  },
  {
    label: 'Mapped Campus Landmarks',
    value: '24 GPS Pins',
    subtext: '15 Main Campus (Adum/Amakom) + 9 Adako Jachie',
    badge: 'Room & Floor Directory',
  },
  {
    label: 'Offline Notice Cache',
    value: '20 Notices',
    subtext: 'Instant offline reading with dual WebP compression',
    badge: '< 300 KB Media Payload',
  },
  {
    label: 'Document Vault Security',
    value: '120s TTL',
    subtext: 'Ephemeral signed URLs for scholarship & claim PDFs',
    badge: 'RLS + Append-Only Audit',
  },
];

const CORE_CAPABILITIES = [
  {
    id: 'broadcasts',
    icon: Bell,
    accent: 'bg-[#EEF2FF] text-[#1E45FB] dark:bg-blue-950/70 dark:text-blue-400',
    tag: 'REAL-TIME + OFFLINE CACHE',
    title: 'Verified SRC Broadcasts & Key Moments',
    description:
      'Receive official notices from the SRC Executive Council and Academic Board with structured Key Moments summaries, WhatsApp rich OpenGraph share links (src-kstu.com/a/:id), and a persistent 20-item offline reading cache.',
    bullets: [
      'Targetable by faculty, department, programme, or academic level (100–400)',
      'Instant push notifications powered by OneSignal with deep-link routing',
      'Dual-tier WebP thumbnail delivery (< 300 KB) for zero-lag campus data usage',
    ],
  },
  {
    id: 'campus-map',
    icon: MapPin,
    accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-[#00E96E]',
    tag: 'DUAL-CAMPUS WAYFINDING',
    title: 'Interactive Main & Adako Jachie Campus Map',
    description:
      'Navigate every lecture block, engineering workshop, medical clinic, hall of residence, and administrative office across both Kumasi Technical University campuses with sub-room accuracy.',
    bullets: [
      '15 Main Campus landmarks including Ashanti Hall, MP Block, Great Hall & SRC Complex',
      '9 Adako Jachie Campus landmarks including Automotive Workshop, Farm Complex & ICT Lab',
      'Nested floor numbers, room codes, office directories, and 1-tap Apple/Google Maps directions',
    ],
  },
  {
    id: 'scholarships',
    icon: GraduationCap,
    accent: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-[#FFE600]',
    tag: 'FINANCIAL AID PORTAL',
    title: 'SRC Scholarships & Academic Bursaries',
    description:
      'Apply directly from your phone for the SRC Needy-But-Brilliant Scholarship Fund, Women in STEM & TVET Grant, and Physically Challenged Student Support Bursary with transparent executive tracking.',
    bullets: [
      'Pre-filled student profile from verified Microsoft @kstu.edu.gh academic credentials',
      'Private encrypted PDF uploads for fee statements, transcripts, and recommendation letters',
      'Live status progression from Pending Review to Approved or Disbursed with reviewer notes',
    ],
  },
  {
    id: 'claims',
    icon: HeartHandshake,
    accent: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
    tag: 'STUDENT WELFARE & INSURANCE',
    title: 'Medical, Accident & Welfare Insurance Claims',
    description:
      'Submit emergency medical refund requests, campus workshop/laboratory accidental injury claims, and bereavement welfare benefits without queuing with paper folders at the Secretariat.',
    bullets: [
      'Structured claim ceilings (up to GH₵ 5,000) with itemized receipt & hospital report uploads',
      '120-second expiring signed URLs protect confidential medical records during review',
      'Append-only security audit trail records every executive approval and payout decision',
    ],
  },
];

const ONBOARDING_STEPS = [
  {
    step: '01',
    title: 'Sign In with @kstu.edu.gh Microsoft SSO',
    description:
      'Tap "Continue with KsTU Microsoft Account" in the mobile app. OAuth 2.0 PKCE authenticates directly against the KsTU ICT Directorate Microsoft Entra tenant—no separate password to remember.',
  },
  {
    step: '02',
    title: 'Complete Academic Profile Once',
    description:
      'Confirm your KsTU Index Number, Faculty, Department, Academic Programme (BTech, HND, or Diploma), and current Level (100–400) so notices and scholarship eligibility match your profile.',
  },
  {
    step: '03',
    title: 'Access Notices, Wayfinding & Welfare Services',
    description:
      'Read announcements offline, locate lecture rooms on Main Campus or Adako Jachie, submit scholarship or insurance applications, and lock your session with Face ID / Touch ID / Biometrics.',
  },
];

export default function LandingPage() {
  return (
    <div className="space-y-16 sm:space-y-24 pb-20">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 pt-10 pb-16 sm:pt-16 sm:pb-24">
        <div
          className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 18% 20%, rgba(30, 69, 251, 0.14), transparent 45%), radial-gradient(circle at 85% 15%, rgba(0, 233, 110, 0.14), transparent 40%)',
          }}
          aria-hidden="true"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-full bg-[#EEF2FF] dark:bg-blue-950/80 border border-[#1E45FB]/25 text-xs font-body-bold text-[#1E45FB] dark:text-blue-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Official Digital Platform · Kumasi Technical University SRC</span>
                <span className="px-1.5 py-0.5 rounded bg-[#00E96E]/20 text-slate-900 dark:text-[#00E96E] font-mono text-[10px]">
                  v2.0 RELEASE
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-display tracking-tight text-slate-900 dark:text-white leading-[1.08]">
                Every KsTU Student Service,{' '}
                <span className="text-[#1E45FB] dark:text-blue-400">Verified &amp; In Your Pocket.</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                Built for 15,000+ students across <strong>Main Campus (Adum / Amakom)</strong> and{' '}
                <strong>Adako Jachie Campus</strong>. Sign in securely with your institutional{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-xs text-[#1E45FB] dark:text-blue-300">
                  @kstu.edu.gh
                </code>{' '}
                Microsoft account for instant SRC broadcasts, interactive room wayfinding, scholarships, and welfare insurance claims.
              </p>

              {/* Store Download Actions */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <a
                  href="#download-stores"
                  className="inline-flex items-center gap-3 px-5 py-3.5 rounded-xl bg-[#1E45FB] hover:bg-[#1538D4] text-white shadow-md shadow-[#1E45FB]/20 transition-all"
                >
                  <Smartphone className="h-5 w-5 text-[#CDF22B]" aria-hidden="true" />
                  <div className="text-left leading-tight">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-blue-100">
                      iOS &amp; Android (`com.kstu.src`)
                    </div>
                    <div className="text-xs sm:text-sm font-body-bold">
                      Download KsTU SRC App
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 ml-1" aria-hidden="true" />
                </a>

                <Link
                  href="/support"
                  className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-body-bold transition-colors"
                >
                  <Mail className="h-4 w-4 text-[#1E45FB]" aria-hidden="true" />
                  <span>Student Helpdesk &amp; FAQ</span>
                </Link>
              </div>

              {/* Security & Compliance Badges */}
              <div className="pt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#00E96E]" aria-hidden="true" />
                  <span>Microsoft Entra PKCE SSO</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <WifiOff className="h-3.5 w-3.5 text-[#1E45FB]" aria-hidden="true" />
                  <span>20-Notice Offline Cache</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#1E45FB]" aria-hidden="true" />
                  <span>Ghana Data Protection Act (Act 843) Compliant</span>
                </div>
              </div>
            </div>

            {/* Interactive Mobile App Preview Frame */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-sm rounded-3xl border-2 border-slate-900/90 dark:border-slate-700 bg-slate-950 p-3 shadow-2xl">
                {/* Dynamic Island Header */}
                <div className="flex items-center justify-between px-3 py-2 text-[11px] font-mono text-slate-400">
                  <span>KsTU SRC · 9:41</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00E96E]/15 text-[#00E96E] text-[10px]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#00E96E]" />
                    @kstu.edu.gh Verified
                  </span>
                </div>

                <div className="rounded-2xl bg-[#F8F9FA] dark:bg-slate-900 p-4 space-y-3.5 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-800">
                  {/* Mock App Header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        BTech Computer Technology · Level 300
                      </p>
                      <h2 className="text-base font-display text-slate-900 dark:text-white">
                        Welcome back, Kwame
                      </h2>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-[#1E45FB] text-white font-mono text-[10px] font-bold">
                      FASTS
                    </span>
                  </div>

                  {/* Mock Featured Announcement Card */}
                  <div className="rounded-xl bg-white dark:bg-slate-800/90 p-3.5 border border-slate-200/80 dark:border-slate-700/70 shadow-2xs space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-blue-950 text-[#1E45FB] dark:text-blue-300 font-mono text-[10px] font-bold">
                        ACADEMIC &amp; WELFARE
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">Just now</span>
                    </div>
                    <p className="text-xs font-body-bold text-slate-900 dark:text-white leading-snug">
                      2025/2026 SRC Needy-But-Brilliant Scholarship Portal Now Open
                    </p>
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-900/90 p-2 border border-slate-200/60 dark:border-slate-800 space-y-1">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-[#1E45FB] dark:text-blue-400">
                        Key Moments (3)
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        • Up to GH₵ 3,500 tuition award · Deadline 30 Nov · Upload PDF fee statement in-app.
                      </p>
                    </div>
                  </div>

                  {/* Mock Campus Wayfinding Card */}
                  <div className="rounded-xl bg-white dark:bg-slate-800/90 p-3 border border-slate-200/80 dark:border-slate-700/70 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-[#00E96E] flex items-center justify-center shrink-0">
                        <Compass className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="text-xs font-body-bold text-slate-900 dark:text-white">
                          SRC Complex Building
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          Main Campus · 6.6915° N, -1.6285° W
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-700 text-[10px] font-body-bold">
                      4 Places
                    </span>
                  </div>

                  {/* Mock Welfare Claim Status Strip */}
                  <div className="rounded-xl bg-gradient-to-r from-[#1E45FB] to-[#1538D4] p-3 text-white flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <FileCheck2 className="h-4 w-4 text-[#CDF22B] shrink-0" aria-hidden="true" />
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-blue-100">
                          Welfare &amp; Insurance
                        </div>
                        <div className="text-xs font-body-bold">
                          Medical &amp; Workshop Accident Cover
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#00E96E] text-slate-950 font-mono text-[10px] font-bold">
                      ACTIVE
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Divided KPI Strip */}
          <div className="mt-12 sm:mt-16 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 dark:divide-slate-800">
            {PLATFORM_KPIS.map((kpi) => (
              <div key={kpi.label} className="p-5 sm:p-6 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-body-bold">
                    {kpi.label}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px]">
                    {kpi.badge}
                  </span>
                </div>
                <div className="text-2xl sm:text-3xl font-display text-slate-900 dark:text-white tabular-nums">
                  {kpi.value}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                  {kpi.subtext}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Capabilities Grid */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#1E45FB] dark:text-blue-400">
            <span>Unified Student Ecosystem</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-display text-slate-900 dark:text-white tracking-tight">
            Designed around daily student life at Kumasi Technical University.
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Every module connects directly to the SRC Executive Portal (<code className="font-mono text-xs">admin.src-kstu.com</code>) with row-level database security, zero-egress Cloudflare R2 media delivery, and strict student data privacy.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CORE_CAPABILITIES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.id}
                id={feature.id === 'scholarships' ? 'scholarships-claims' : feature.id}
                className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xs flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${feature.accent}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold uppercase tracking-wider">
                      {feature.tag}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-display text-slate-900 dark:text-white">
                    {feature.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {feature.description}
                  </p>
                </div>

                <ul className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                  {feature.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-[#00E96E] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3-Step Student Onboarding Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#1E45FB] dark:text-blue-400">
                Institutional Single Sign-On
              </span>
              <h2 className="text-2xl sm:text-3xl font-display text-slate-900 dark:text-white">
                How Student Onboarding Works
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md">
              No public self-registration forms or unverified accounts. Access is exclusively authenticated through the KsTU ICT Directorate Microsoft Entra tenant.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ONBOARDING_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-950/70 p-5 space-y-3"
              >
                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-[#1E45FB] text-white font-mono text-xs font-bold">
                  STEP {item.step}
                </span>
                <h3 className="text-base font-display text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Store Downloads & Compliance Callout */}
      <section id="download-stores" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-[#1538D4] text-white p-8 sm:p-12 shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#CDF22B] font-mono text-[11px]">
                <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Students&apos; Representative Council · Kumasi Technical University</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-display tracking-tight">
                Download KsTU SRC Connect for iOS &amp; Android
              </h2>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-xl">
                Available on the Apple App Store and Google Play Store under bundle identifier{' '}
                <code className="px-1.5 py-0.5 rounded bg-white/15 font-mono text-xs text-[#CDF22B]">
                  com.kstu.src
                </code>
                . Have questions about your <code className="font-mono text-xs">@kstu.edu.gh</code> sign-in or data privacy? Visit our official helpdesk or review our legal policies below.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="https://apps.apple.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-white text-slate-950 hover:bg-slate-100 text-xs font-body-bold transition-colors shadow-sm"
                >
                  <Smartphone className="h-4 w-4 text-[#1E45FB]" aria-hidden="true" />
                  <div className="text-left">
                    <div className="text-[10px] font-mono uppercase text-slate-500">Download on the</div>
                    <div className="text-xs font-body-bold">Apple App Store</div>
                  </div>
                </a>

                <a
                  href="https://play.google.com/store"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 px-5 py-3 rounded-xl bg-[#1E45FB] hover:bg-[#1538D4] text-white border border-white/20 text-xs font-body-bold transition-colors shadow-sm"
                >
                  <Smartphone className="h-4 w-4 text-[#00E96E]" aria-hidden="true" />
                  <div className="text-left">
                    <div className="text-[10px] font-mono uppercase text-blue-100">Get it on</div>
                    <div className="text-xs font-body-bold">Google Play Store</div>
                  </div>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-6 space-y-4">
              <h3 className="text-sm font-display text-white">
                Official Verification &amp; Legal Links
              </h3>
              <p className="text-xs text-slate-200 leading-relaxed">
                Required public disclosures for students, Kumasi Technical University administration, Apple App Store Review, and Google Play Console verification:
              </p>
              <div className="space-y-2 text-xs">
                <Link
                  href="/privacy"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors font-body-bold"
                >
                  <span>Privacy Policy &amp; Data Protection</span>
                  <span className="font-mono text-[11px] text-[#CDF22B]">/privacy →</span>
                </Link>
                <Link
                  href="/terms"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors font-body-bold"
                >
                  <span>Terms of Use &amp; Student Welfare Rules</span>
                  <span className="font-mono text-[11px] text-[#CDF22B]">/terms →</span>
                </Link>
                <Link
                  href="/support"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 transition-colors font-body-bold"
                >
                  <span>Official Support Helpdesk (support@src-kstu.com)</span>
                  <span className="font-mono text-[11px] text-[#00E96E]">/support →</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
