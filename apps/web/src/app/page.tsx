import React from 'react';
import Link from 'next/link';
import {
  Bell,
  BookOpen,
  MapPin,
  HeartHandshake,
  ShieldCheck,
  WifiOff,
  Smartphone,
  ArrowRight,
  CheckCircle2,
  Lock,
  Compass,
  FileCheck2,
  Mail,
} from 'lucide-react';

const PLATFORM_STATS = [
  {
    label: 'Student body',
    value: '15,000+',
    subtext: 'Across 8 faculties and the Graduate School',
  },
  {
    label: 'Campus landmarks',
    value: '43 places',
    subtext: 'Main Campus (Adum / Amakom) & Adako Jachie',
  },
  {
    label: 'Study & legal library',
    value: 'Past questions',
    subtext: 'Departmental papers, SRC Constitution & forms',
  },
  {
    label: 'Offline reading',
    value: '20 notices',
    subtext: 'Recent SRC broadcasts saved on your phone',
  },
];

const CORE_CAPABILITIES = [
  {
    id: 'broadcasts',
    icon: Bell,
    accent: 'bg-[#EEF2FF] text-[#1E45FB]',
    tag: 'Campus social & notices',
    title: 'Verified SRC broadcasts & key moments',
    description:
      'Stay up to date with official announcements from the SRC Executive Council, faculties, and departments—complete with concise Key Moments summaries and offline access.',
    bullets: [
      'Targeted by faculty, department, programme, or academic level (100–400)',
      'Instant push alerts for urgent academic and campus updates',
      'Recent notices cached on your device for reading without data',
    ],
  },
  {
    id: 'resources',
    icon: BookOpen,
    accent: 'bg-sky-50 text-sky-700',
    tag: 'Campus resources',
    title: 'Past questions & official student documents',
    description:
      'Browse and download departmental past examination papers, the KsTU SRC Constitution, and official scholarship or welfare forms right from your phone.',
    bullets: [
      'Organized by faculty, department, course, and academic level',
      'Direct access to the SRC Constitution and student governance guides',
      'Downloadable scholarship and insurance claim forms in one place',
    ],
  },
  {
    id: 'campus-map',
    icon: MapPin,
    accent: 'bg-emerald-50 text-emerald-700',
    tag: 'Dual-campus wayfinding',
    title: 'Interactive Main & Adako Jachie campus map',
    description:
      'Find lecture blocks, engineering workshops, laboratories, clinics, halls of residence, and administrative offices across both Kumasi Technical University campuses.',
    bullets: [
      '43 mapped landmarks across Main Campus (Adum / Amakom) and Adako Jachie',
      'Room codes, floor directories, and offices inside major buildings',
      'One-tap walking or driving directions via Apple Maps and Google Maps',
    ],
  },
  {
    id: 'scholarships-claims',
    icon: HeartHandshake,
    accent: 'bg-amber-50 text-amber-700',
    tag: 'Scholarship & claims',
    title: 'SRC scholarships & student welfare claims',
    description:
      'Apply for SRC financial aid or submit medical, workshop accident, and bereavement welfare claims digitally without queuing with paper folders at the Secretariat.',
    bullets: [
      'Needy-But-Brilliant, Women in STEM & TVET, and Physically Challenged bursaries',
      'Private encrypted uploads for fee statements, transcripts, and medical receipts',
      'Live status updates from review to approval with executive feedback',
    ],
  },
];

const ONBOARDING_STEPS = [
  {
    step: '1',
    title: 'Sign in with your @kstu.edu.gh email',
    description:
      'Enter your official KsTU student email address and matching Student Index Number to verify your enrollment—no separate password to create.',
  },
  {
    step: '2',
    title: 'Confirm your academic profile',
    description:
      'Add your full name, faculty, department, and programme so campus broadcasts, past questions, and scholarship opportunities match your studies.',
  },
  {
    step: '3',
    title: 'Explore notices, maps & student services',
    description:
      'Read SRC announcements offline, download past questions, navigate both campuses, and track scholarship or welfare applications in one place.',
  },
];

const CARD_SURFACE =
  'rounded-2xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]';

export default function LandingPage() {
  return (
    <div className="pb-20 space-y-16 sm:space-y-20">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200/70 pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2FF] text-xs font-medium text-[#1E45FB]">
                <span>Kumasi Technical University · Students&apos; Representative Council</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-display tracking-tight text-slate-900 leading-[1.12]">
                Every KsTU student service,{' '}
                <span className="text-[#1E45FB]">calm, verified, and in your pocket.</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                Built for students across <strong className="text-slate-900 font-medium">Main Campus (Adum / Amakom)</strong> and{' '}
                <strong className="text-slate-900 font-medium">Adako Jachie Campus</strong>. Sign in with your{' '}
                <span className="font-medium text-slate-900">@kstu.edu.gh</span> email and index number for official SRC notices, past questions, campus wayfinding, scholarships, and welfare claims.
              </p>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#download-stores"
                  className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-[#1E45FB] hover:bg-[#1737D6] text-white text-sm font-medium transition-colors"
                >
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                  <span>Download the mobile app</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <Link
                  href="/support"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
                >
                  <Mail className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  <span>Student helpdesk</span>
                </Link>
              </div>

              {/* Quiet trust highlights */}
              <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500">
                <div className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#1E45FB]" aria-hidden="true" />
                  <span>Verified @kstu.edu.gh access</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <WifiOff className="h-3.5 w-3.5 text-[#1E45FB]" aria-hidden="true" />
                  <span>Works offline for recent notices</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Ghana Act 843 compliant</span>
                </div>
              </div>
            </div>

            {/* Calm Light-Mode Mobile Preview */}
            <div className="lg:col-span-5">
              <div className="mx-auto max-w-sm rounded-3xl bg-[#F8F9FA] p-4 border border-slate-200/80 shadow-[0_8px_30px_rgba(15,23,42,0.06)] space-y-3.5">
                <div className="flex items-center justify-between px-1 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">KsTU SRC Connect</span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                    Verified student
                  </span>
                </div>

                {/* Mock Header */}
                <div className="rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgba(15,23,42,0.05)] space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-slate-500">BTech Computer Technology · Level 300</p>
                      <h2 className="text-base font-display text-slate-900 mt-0.5">
                        Welcome back, Kwame
                      </h2>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#1E45FB] text-xs font-medium">
                      FASTS
                    </span>
                  </div>

                  {/* Mock Broadcast */}
                  <div className="rounded-xl bg-[#F8F9FA] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#EEF2FF] text-[#1E45FB] text-[11px] font-medium">
                        Academic &amp; welfare
                      </span>
                      <span className="text-[11px] text-slate-400">Just now</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 leading-snug">
                      SRC Needy-But-Brilliant Scholarship Portal Now Open
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Upload your fee statement and supporting documents directly inside the Scholarship &amp; Claims tab.
                    </p>
                  </div>
                </div>

                {/* Mock Campus Map & Resources */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] space-y-2">
                    <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <Compass className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-slate-900">Campus Map</div>
                      <div className="text-[11px] text-slate-500">43 landmarks</div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] space-y-2">
                    <div className="h-8 w-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-slate-900">Resources</div>
                      <div className="text-[11px] text-slate-500">Past questions</div>
                    </div>
                  </div>
                </div>

                {/* Mock Welfare Strip */}
                <div className="rounded-2xl bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.05)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-[#EEF2FF] text-[#1E45FB] flex items-center justify-center shrink-0">
                      <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-slate-900">Scholarship &amp; Claims</div>
                      <div className="text-[11px] text-slate-500">Medical &amp; tuition support</div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium">
                    Active
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Stat Strip */}
          <div className="mt-12 sm:mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PLATFORM_STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl bg-[#F8F9FA] p-5 space-y-1"
              >
                <span className="text-xs font-medium text-slate-500">{stat.label}</span>
                <div className="text-2xl font-display text-slate-900 tabular-nums">
                  {stat.value}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{stat.subtext}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-medium text-[#1E45FB]">Student platform</p>
          <h2 className="text-2xl sm:text-3xl font-display text-slate-900 tracking-tight">
            Designed around daily student life at Kumasi Technical University.
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Connected directly to the SRC Executive Portal so announcements, campus resources, and welfare applications stay accurate and transparent.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CORE_CAPABILITIES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.id}
                id={feature.id}
                className={`${CARD_SURFACE} p-6 sm:p-7 flex flex-col justify-between space-y-6`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${feature.accent}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                      {feature.tag}
                    </span>
                  </div>

                  <h3 className="text-lg font-display text-slate-900">{feature.title}</h3>

                  <p className="text-sm text-slate-600 leading-relaxed">{feature.description}</p>
                </div>

                <ul className="space-y-2.5 pt-4 border-t border-slate-100">
                  {feature.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5 text-sm text-slate-600">
                      <CheckCircle2
                        className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3-Step Onboarding */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`${CARD_SURFACE} p-6 sm:p-10 space-y-8`}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#1E45FB]">Getting started</p>
              <h2 className="text-2xl sm:text-3xl font-display text-slate-900 tracking-tight">
                How student onboarding works
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              Access is reserved for verified KsTU students using their official{' '}
              <span className="font-medium text-slate-900">@kstu.edu.gh</span> email address and Student Index Number.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {ONBOARDING_STEPS.map((item) => (
              <div key={item.step} className="rounded-xl bg-[#F8F9FA] p-5 space-y-3">
                <span className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-[#EEF2FF] text-[#1E45FB] text-xs font-semibold">
                  {item.step}
                </span>
                <h3 className="text-base font-display text-slate-900">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Downloads & Legal Links */}
      <section id="download-stores" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`${CARD_SURFACE} p-6 sm:p-10`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-medium text-[#1E45FB]">
                iOS &amp; Android mobile app
              </p>
              <h2 className="text-2xl sm:text-3xl font-display text-slate-900 tracking-tight">
                Download KsTU SRC Connect
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                Available for Kumasi Technical University students on Apple iOS and Android. Need help signing in with your{' '}
                <span className="font-medium text-slate-900">@kstu.edu.gh</span> email or have a privacy question? Visit our helpdesk or review our official policies.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="https://apps.apple.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-[#1E45FB] hover:bg-[#1737D6] text-white text-sm font-medium transition-colors"
                >
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                  <span>Apple App Store</span>
                </a>

                <a
                  href="https://play.google.com/store"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium transition-colors"
                >
                  <Smartphone className="h-4 w-4 text-[#1E45FB]" aria-hidden="true" />
                  <span>Google Play Store</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl bg-[#F8F9FA] p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="text-base font-display text-slate-900">
                  Official policies &amp; helpdesk
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Public disclosures for students, Kumasi Technical University administration, and app store verification.
                </p>
              </div>
              <div className="space-y-2 text-sm">
                <Link
                  href="/privacy"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-medium transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                >
                  <span>Privacy Policy &amp; Data Protection</span>
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </Link>
                <Link
                  href="/terms"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-medium transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                >
                  <span>Terms of Use &amp; Welfare Rules</span>
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </Link>
                <Link
                  href="/support"
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-medium transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                >
                  <span>Support Helpdesk (support@src-kstu.com)</span>
                  <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
