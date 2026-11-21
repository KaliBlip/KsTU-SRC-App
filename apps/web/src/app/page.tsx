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
} from 'lucide-react';
import { IphoneFrame, AndroidFrame } from '@/components/DeviceMockup';

/**
 * Drop your real app screenshots into `apps/web/public/screenshots/`
 * and set the paths below (e.g. `home: '/screenshots/home.png'`).
 * Leave `undefined` to show the clean built-in wireframe preview.
 */
const SCREENSHOTS: {
  home?: string;
  notices?: string;
  resources?: string;
  mapMain?: string;
  mapAdako?: string;
  welfare?: string;
  login?: string;
} = {
  home: undefined,
  notices: undefined,
  resources: undefined,
  mapMain: undefined,
  mapAdako: undefined,
  welfare: undefined,
  login: undefined,
};

const CARD_SURFACE =
  'rounded-3xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]';

export default function LandingPage() {
  return (
    <div className="pb-20 space-y-16 sm:space-y-24">
      {/* Hero Section: Minimal Copy + 3-Device Fanned Mockup Showcase */}
      <section className="bg-white border-b border-slate-200/70 pt-12 pb-16 sm:pt-20 sm:pb-24 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Centered minimal copy */}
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

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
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

          {/* 3-Phone Fanned Showcase */}
          <div className="mt-14 sm:mt-16 relative mx-auto max-w-4xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 items-end gap-6 sm:gap-4">
              {/* Left Phone (Campus Map) */}
              <div className="hidden sm:block translate-y-6 -rotate-3 transition-transform duration-500 hover:rotate-0 hover:translate-y-3">
                <AndroidFrame
                  src={SCREENSHOTS.mapMain}
                  alt="KsTU SRC Connect Campus Map screen"
                  screenLabel="Campus Map"
                  slotHint="screenshots/map-main.png"
                  accentClassName="bg-emerald-50 text-emerald-700"
                  placeholder={
                    <div className="space-y-2.5 pt-2">
                      <div className="h-32 rounded-xl bg-emerald-50/90 border border-emerald-100 flex flex-col items-center justify-center gap-1.5">
                        <MapPin className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                        <span className="text-[11px] font-medium text-emerald-800">
                          43 Campus Landmarks
                        </span>
                      </div>
                      <div className="rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.05)] flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-800">SRC Complex</span>
                        <span className="text-[10px] text-slate-400">Main</span>
                      </div>
                    </div>
                  }
                />
              </div>

              {/* Center Hero Phone (Home Feed) */}
              <div className="relative z-10">
                <IphoneFrame
                  src={SCREENSHOTS.home}
                  alt="KsTU SRC Connect Home screen"
                  screenLabel="Home Feed"
                  slotHint="screenshots/home.png"
                  finish="midnight"
                  placeholder={
                    <div className="space-y-2.5 pt-1">
                      <div className="rounded-xl bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)] space-y-1.5">
                        <span className="inline-block px-2 py-0.5 rounded bg-[#EEF2FF] text-[#1E45FB] text-[10px] font-medium">
                          SRC Broadcast
                        </span>
                        <p className="text-xs font-medium text-slate-900 leading-snug">
                          2026 Scholarship Portal Now Open
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.05)] space-y-1">
                          <BookOpen className="h-4 w-4 text-sky-600" aria-hidden="true" />
                          <div className="text-[11px] font-medium text-slate-800">Resources</div>
                        </div>
                        <div className="rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.05)] space-y-1">
                          <HeartHandshake className="h-4 w-4 text-amber-600" aria-hidden="true" />
                          <div className="text-[11px] font-medium text-slate-800">Welfare</div>
                        </div>
                      </div>
                    </div>
                  }
                />
              </div>

              {/* Right Phone (Past Questions & Resources) */}
              <div className="hidden sm:block translate-y-6 rotate-3 transition-transform duration-500 hover:rotate-0 hover:translate-y-3">
                <IphoneFrame
                  src={SCREENSHOTS.resources}
                  alt="KsTU SRC Connect Campus Resources screen"
                  screenLabel="Resources"
                  slotHint="screenshots/resources.png"
                  finish="titanium"
                  accentClassName="bg-sky-50 text-sky-700"
                  placeholder={
                    <div className="space-y-2 pt-2">
                      {['Past Questions', 'SRC Constitution', 'Claim Forms'].map((item) => (
                        <div
                          key={item}
                          className="rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.05)] flex items-center justify-between"
                        >
                          <span className="text-[11px] font-medium text-slate-800">{item}</span>
                          <span className="text-[10px] text-[#1E45FB] font-medium">PDF</span>
                        </div>
                      ))}
                    </div>
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Bento Showcase — Cropped Device Mockups, Minimal Copy */}
      <section id="features" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Row 1: Two equal cards with cropped-bottom mockups */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Notices Card */}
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

          {/* Campus Resources Card */}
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

        {/* Row 3: Two equal cards — Welfare & Fast Sign-In */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Scholarships & Claims */}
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

          {/* Fast Student Sign-In */}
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

      {/* Compact Download & Legal Footer CTA */}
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

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-500">
            <Link href="/privacy" className="hover:text-slate-900 transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-slate-900 transition-colors">
              Terms of Use
            </Link>
            <Link href="/support" className="hover:text-slate-900 transition-colors">
              Support (support@src-kstu.com)
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
