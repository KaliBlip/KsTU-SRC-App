import React from 'react';
import Link from 'next/link';
import {
  Smartphone,
  ArrowRight,
  Bell,
  BookOpen,
  MapPin,
  HeartHandshake,
  CheckCircle2,
  ChevronsRight,
} from 'lucide-react';
import { IphoneFrame, AndroidFrame } from '@/components/DeviceMockup';

/**
 * Drop your real app screenshots into `apps/web/public/screenshots/`
 * and set the paths below (e.g. `notices: '/screenshots/notices.png'`).
 * Leave `undefined` to show the clean built-in preview.
 */
const SCREENSHOTS: {
  notices?: string;
  resources?: string;
  mapMain?: string;
  mapAdako?: string;
  welfare?: string;
  login?: string;
} = {
  notices: undefined,
  resources: undefined,
  mapMain: undefined,
  mapAdako: undefined,
  welfare: undefined,
  login: undefined,
};

const CARD_SURFACE =
  'rounded-3xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]';

const WAVE_BARS = [6, 10, 14, 8, 16, 12, 7, 13, 15, 9, 6];

/**
 * Editorial full-bleed mobile onboarding screen card matching `apps/mobile/(auth)/index.tsx`.
 */
function OnboardingScreenCard({
  variant,
  compact = false,
}: {
  variant: 'notices' | 'resources' | 'campus';
  compact?: boolean;
}) {
  const config = {
    notices: {
      bg: '#F8DF45',
      image: '/onboarding/onboarding-notices.jpg',
      alt: 'KsTU SRC Notices onboarding illustration',
      cta: 'Continue',
      dotIndex: 0,
    },
    resources: {
      bg: '#D5C6FD',
      image: '/onboarding/onboarding-resources.jpg',
      alt: 'KsTU SRC Past Questions onboarding illustration',
      cta: 'Continue',
      dotIndex: 1,
    },
    campus: {
      bg: '#FF7949',
      image: '/onboarding/onboarding-map.jpg',
      alt: 'KsTU SRC Campus Map onboarding illustration',
      cta: 'Get Started',
      dotIndex: 2,
    },
  }[variant];

  return (
    <div
      style={{ backgroundColor: config.bg }}
      className={`rounded-[34px] p-5 flex flex-col justify-between shadow-[0_24px_60px_-15px_rgba(0,0,0,0.45)] select-none overflow-hidden ${
        compact ? 'aspect-[9/14]' : 'aspect-[9/18.2]'
      }`}
    >
      {/* Mock iOS Status Bar */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-[11px] font-semibold text-neutral-900 px-1">
          <span>9:41</span>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-neutral-900" />
            <span className="h-2.5 w-4 rounded-[3px] border border-neutral-900 p-[1.5px] flex items-center">
              <span className="h-full w-full bg-neutral-900 rounded-[1px]" />
            </span>
          </div>
        </div>

        {/* Editorial Headline */}
        {variant === 'notices' && (
          <div className="space-y-1 text-neutral-950">
            <div className="text-[26px] leading-[1.12] font-display tracking-tight">Stay</div>
            <div className="flex items-center gap-2">
              <span className="text-[26px] leading-[1.12] font-display tracking-tight">In The</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-950 pl-2.5 pr-1 py-1">
                <span className="inline-flex items-center gap-[2px]">
                  {WAVE_BARS.map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}px` }}
                      className="w-[1.5px] rounded-full bg-white/45"
                    />
                  ))}
                </span>
                <span className="h-5 w-5 rounded-full bg-[#FF5A1F] flex items-center justify-center text-white">
                  <Bell className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
              </span>
            </div>
            <div className="text-[26px] leading-[1.12] font-display tracking-tight">Know</div>
          </div>
        )}

        {variant === 'resources' && (
          <div className="space-y-2 text-neutral-950">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[25px] leading-[1.12] font-display tracking-tight">Study</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-950 pl-2.5 pr-1 py-1 text-[10px] font-medium text-white">
                  <span>Resources</span>
                  <span className="h-5 w-5 rounded-full bg-[#FF5A1F] flex items-center justify-center">
                    <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                  </span>
                </span>
              </div>
              <div className="text-[25px] leading-[1.12] font-display tracking-tight">
                Anytime, Easily
              </div>
              <div className="text-[25px] leading-[1.12] font-display tracking-tight">Anywhere</div>
            </div>
            <p className="text-[11px] leading-snug text-neutral-900/75">
              Past questions, SRC Constitution, and forms in one tap.
            </p>
          </div>
        )}

        {variant === 'campus' && (
          <div className="space-y-1.5 text-center text-neutral-950 pt-1">
            <div className="text-[25px] leading-[1.12] font-display tracking-tight">
              Campus life
              <br />
              made for you
            </div>
            <p className="text-[11px] leading-snug text-neutral-900/75 mx-auto max-w-[180px]">
              43 landmarks across Main &amp; Adako Jachie, plus welfare.
            </p>
          </div>
        )}
      </div>

      {/* Seamless Editorial Illustration */}
      <div className="my-auto -mx-3 flex items-center justify-center overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={config.image}
          alt={config.alt}
          className="w-56 h-56 sm:w-64 sm:h-64 object-contain scale-110"
        />
      </div>

      {/* Pagination + Dark Pill CTA */}
      <div className="space-y-3">
        <div className="flex items-center justify-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full ${
                i === config.dotIndex ? 'w-4 bg-neutral-950' : 'w-1.5 bg-neutral-950/25'
              }`}
            />
          ))}
        </div>

        <div className="h-10 rounded-full bg-neutral-950 px-4 flex items-center justify-between text-white text-xs font-medium">
          <span>{config.cta}</span>
          <ChevronsRight className="h-3.5 w-3.5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="pb-20 space-y-16 sm:space-y-24">
      {/* Hero Section: Minimal Copy + Editorial Staggered Phone Gallery */}
      <section className="bg-white border-b border-slate-200/70 pt-12 pb-16 sm:pt-16 sm:pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Minimal Centered Header */}
          <div className="max-w-2xl mx-auto text-center space-y-5">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF2FF] text-xs font-medium text-[#1E45FB]">
              KsTU SRC · iOS &amp; Android
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-display tracking-tight text-slate-900 leading-[1.08]">
              Your KsTU campus life,{' '}
              <span className="text-[#1E45FB]">in one app.</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg mx-auto">
              SRC notices, past questions, dual-campus maps, and student welfare—for Main &amp; Adako Jachie.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <a
                href="#download-stores"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1E45FB] hover:bg-[#1737D6] text-white text-sm font-medium transition-colors"
              >
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                <span>Download the app</span>
              </a>
              <Link
                href="/support"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
              >
                <span>Helpdesk</span>
                <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Editorial Staggered 3-Column Phone Gallery Stage */}
          <div
            className="relative rounded-[32px] bg-[#1E1E20] px-5 sm:px-10 py-10 sm:py-12 overflow-hidden shadow-[0_24px_60px_-20px_rgba(15,23,42,0.3)]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-45deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 28px, transparent 28px, transparent 84px)',
            }}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7 max-w-4xl mx-auto items-center">
              {/* Column 1: Raised Yellow Notices Screen */}
              <div className="md:-translate-y-4 transition-transform duration-500 hover:-translate-y-6">
                <OnboardingScreenCard variant="notices" />
              </div>

              {/* Column 2: Centered Lavender Resources Screen */}
              <div className="md:translate-y-6 transition-transform duration-500 hover:translate-y-4">
                <OnboardingScreenCard variant="resources" />
              </div>

              {/* Column 3: Warm Coral Campus Map Screen */}
              <div className="md:-translate-y-1 transition-transform duration-500 hover:-translate-y-3">
                <OnboardingScreenCard variant="campus" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Bento Showcase — Cropped Device Mockups Ready for Screenshots */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Row 1: Notices & Past Questions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <article
            id="broadcasts"
            className={`${CARD_SURFACE} pt-7 px-6 sm:pt-8 sm:px-8 overflow-hidden flex flex-col justify-between gap-8`}
          >
            <div className="space-y-2 max-w-sm">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E45FB]">
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Campus social &amp; notices</span>
              </div>
              <h2 className="text-2xl font-display text-slate-900 tracking-tight">
                Official SRC broadcasts, even offline.
              </h2>
              <p className="text-sm text-slate-500">
                Faculty &amp; department updates with Key Moments summaries.
              </p>
            </div>

            <div className="-mb-1">
              <IphoneFrame
                src={SCREENSHOTS.notices}
                alt="KsTU SRC Connect Notices feed screen"
                screenLabel="Notices"
                slotHint="screenshots/notices.png"
                cropped
                placeholder={
                  <div className="space-y-2 pt-1">
                    <div className="rounded-xl bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)] space-y-1">
                      <span className="text-[10px] font-medium text-[#1E45FB]">Verified SRC</span>
                      <div className="text-xs font-medium text-slate-900">
                        Mid-Semester Examination Timetable
                      </div>
                    </div>
                    <div className="rounded-xl bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)] space-y-1">
                      <span className="text-[10px] font-medium text-emerald-700">FASTS Faculty</span>
                      <div className="text-xs font-medium text-slate-900">
                        Project Proposal Submission Dates
                      </div>
                    </div>
                  </div>
                }
              />
            </div>
          </article>

          <article
            id="resources"
            className={`${CARD_SURFACE} pt-7 px-6 sm:pt-8 sm:px-8 overflow-hidden flex flex-col justify-between gap-8`}
          >
            <div className="space-y-2 max-w-sm">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Campus resources</span>
              </div>
              <h2 className="text-2xl font-display text-slate-900 tracking-tight">
                Past questions &amp; student documents.
              </h2>
              <p className="text-sm text-slate-500">
                Departmental papers, the SRC Constitution, and official forms.
              </p>
            </div>

            <div className="-mb-1">
              <AndroidFrame
                src={SCREENSHOTS.resources}
                alt="KsTU SRC Connect Past Questions and Resources screen"
                screenLabel="Past Questions"
                slotHint="screenshots/resources.png"
                accentClassName="bg-sky-50 text-sky-700"
                cropped
                placeholder={
                  <div className="space-y-2 pt-1">
                    <div className="rounded-xl bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)] flex items-center justify-between">
                      <div>
                        <div className="text-xs font-medium text-slate-900">BTech Level 300</div>
                        <div className="text-[10px] text-slate-400">Computer Technology</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-medium">
                        14 PDFs
                      </span>
                    </div>
                    <div className="rounded-xl bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)] flex items-center justify-between">
                      <div>
                        <div className="text-xs font-medium text-slate-900">SRC Constitution</div>
                        <div className="text-[10px] text-slate-400">Legal &amp; Governance</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                        Read
                      </span>
                    </div>
                  </div>
                }
              />
            </div>
          </article>
        </div>

        {/* Row 2: Wide Dual-Campus Map Showcase */}
        <article
          id="campus-map"
          className={`${CARD_SURFACE} pt-7 px-6 sm:pt-10 sm:px-10 overflow-hidden`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-5 pb-8 sm:pb-12 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Dual-campus wayfinding</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-display text-slate-900 tracking-tight">
                43 landmarks across Main &amp; Adako Jachie.
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Explore rooms inside buildings and launch one-tap Apple or Google Maps directions.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <span className="px-3 py-1 rounded-full bg-[#F8F9FA] text-xs font-medium text-slate-700">
                  Main Campus
                </span>
                <span className="px-3 py-1 rounded-full bg-[#F8F9FA] text-xs font-medium text-slate-700">
                  Adako Jachie
                </span>
                <span className="px-3 py-1 rounded-full bg-[#F8F9FA] text-xs font-medium text-slate-700">
                  Room directories
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 flex items-end justify-center gap-4 sm:gap-6 -mb-1">
              <div className="w-1/2 max-w-[240px]">
                <IphoneFrame
                  src={SCREENSHOTS.mapMain}
                  alt="Main Campus Map screen"
                  screenLabel="Main Campus"
                  slotHint="screenshots/map-main.png"
                  accentClassName="bg-emerald-50 text-emerald-700"
                  cropped
                  placeholder={
                    <div className="space-y-2 pt-1">
                      <div className="h-24 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                        <MapPin className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                      </div>
                      <div className="rounded-xl bg-white p-2.5 text-xs font-medium text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
                        MP Block · Great Hall
                      </div>
                    </div>
                  }
                />
              </div>
              <div className="w-1/2 max-w-[240px] hidden sm:block translate-y-4">
                <AndroidFrame
                  src={SCREENSHOTS.mapAdako}
                  alt="Adako Jachie Campus Map screen"
                  screenLabel="Adako Jachie"
                  slotHint="screenshots/map-adako.png"
                  accentClassName="bg-emerald-50 text-emerald-700"
                  cropped
                  placeholder={
                    <div className="space-y-2 pt-1">
                      <div className="h-24 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                        <MapPin className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                      </div>
                      <div className="rounded-xl bg-white p-2.5 text-xs font-medium text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.05)]">
                        Automotive Workshop
                      </div>
                    </div>
                  }
                />
              </div>
            </div>
          </div>
        </article>

        {/* Row 3: Welfare & Fast Sign-In */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <article
            id="scholarships-claims"
            className={`${CARD_SURFACE} pt-7 px-6 sm:pt-8 sm:px-8 overflow-hidden flex flex-col justify-between gap-8`}
          >
            <div className="space-y-2 max-w-sm">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Scholarship &amp; claims</span>
              </div>
              <h2 className="text-2xl font-display text-slate-900 tracking-tight">
                Apply &amp; track welfare in-app.
              </h2>
              <p className="text-sm text-slate-500">
                SRC scholarships, medical refunds, and workshop accident cover.
              </p>
            </div>

            <div className="-mb-1">
              <IphoneFrame
                src={SCREENSHOTS.welfare}
                alt="KsTU SRC Connect Scholarships and Claims screen"
                screenLabel="Welfare Hub"
                slotHint="screenshots/welfare.png"
                finish="titanium"
                accentClassName="bg-amber-50 text-amber-700"
                cropped
                placeholder={
                  <div className="space-y-2 pt-1">
                    <div className="rounded-xl bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)] flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-900">SRC Bursary</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-medium">
                        Open
                      </span>
                    </div>
                    <div className="rounded-xl bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)] flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-900">Medical Claim</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#1E45FB] text-[10px] font-medium">
                        In review
                      </span>
                    </div>
                  </div>
                }
              />
            </div>
          </article>

          <article
            className={`${CARD_SURFACE} pt-7 px-6 sm:pt-8 sm:px-8 overflow-hidden flex flex-col justify-between gap-8`}
          >
            <div className="space-y-2 max-w-sm">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E45FB]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Verified @kstu.edu.gh access</span>
              </div>
              <h2 className="text-2xl font-display text-slate-900 tracking-tight">
                Sign in in seconds.
              </h2>
              <p className="text-sm text-slate-500">
                Use your student email and index number—no extra password needed.
              </p>
            </div>

            <div className="-mb-1">
              <IphoneFrame
                src={SCREENSHOTS.login}
                alt="KsTU SRC Connect Student Sign-In screen"
                screenLabel="Student Sign-In"
                slotHint="screenshots/login.png"
                cropped
                placeholder={
                  <div className="space-y-2 pt-1">
                    <div className="rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.05)] flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">student</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#1E45FB] font-medium">
                        @kstu.edu.gh
                      </span>
                    </div>
                    <div className="rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.05)] text-[11px] text-slate-400">
                      Index number
                    </div>
                    <div className="rounded-xl bg-[#1E45FB] py-2 text-center text-[11px] font-medium text-white">
                      Continue
                    </div>
                  </div>
                }
              />
            </div>
          </article>
        </div>
      </section>

      {/* Compact Download CTA */}
      <section id="download-stores" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`${CARD_SURFACE} px-6 py-10 sm:px-12 sm:py-12 text-center space-y-6`}>
          <div className="space-y-2 max-w-md mx-auto">
            <h2 className="text-2xl sm:text-3xl font-display text-slate-900 tracking-tight">
              Get KsTU SRC Connect
            </h2>
            <p className="text-sm text-slate-500">
              Free for all Kumasi Technical University students on iOS and Android.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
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
      </section>
    </div>
  );
}
