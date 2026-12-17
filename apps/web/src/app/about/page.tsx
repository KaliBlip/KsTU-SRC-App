import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { UserRound, ArrowRight } from 'lucide-react';

export const metadata: Metadata = {
  title: 'About & SRC Executives — KsTU SRC Connect (src-kstu.com/about)',
  description:
    'Learn about the Students’ Representative Council (SRC) of Kumasi Technical University and meet the SRC Executives.',
};

const CARD_SURFACE =
  'rounded-2xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]';

interface Executive {
  name: string;
  role: string;
  initials: string;
  imageUrl?: string;
}

const SRC_EXECUTIVES: Executive[] = [
  {
    name: 'H.E. NANA ADU ASARE',
    role: 'S.R.C PRESIDENT',
    initials: 'NA',
    imageUrl: '/nana.jpeg',
  },
  {
    name: 'RT. HON. EMPRESS SHADDAI MOLSON GATTOR',
    role: 'First female Speaker of Parliament of KsTU',
    initials: 'EG',
    imageUrl: '/empress.jpeg',
  },
  {
    name: 'H.E. OHENE GYAMERAH EUGENE',
    role: 'S.R.C VICE PRESIDENT',
    initials: 'OG',
    imageUrl: '/ohene.jpeg',
  },
  {
    name: 'HIS LORDSHIP OPOKU ACHEAMPONG NANA',
    role: 'S.R.C CHIEF JUSTICE',
    initials: 'OA',
    imageUrl: '/opoku.jpeg',
  },
];

const COUNCIL_PILLARS = [
  {
    title: 'Student Representation',
    description:
      'Championing student welfare, academic interests, and campus life across all faculties and campuses.',
  },
  {
    title: 'Welfare & Scholarships',
    description:
      'Managing transparent scholarship disbursements, medical insurance claims, and emergency student support.',
  },
  {
    title: 'Digital Campus Hub',
    description:
      'Connecting students to verified notices, past questions, campus wayfinding, and the official SRC library.',
  },
];

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Hero / Overview Card */}
      <section className={`${CARD_SURFACE} p-6 sm:p-10 space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#EEF2FF] text-[#1E45FB] text-xs font-mono font-medium">
            Kumasi Technical University
          </span>
          <span className="text-xs font-mono text-slate-500">
            SRC Complex Building · Main Campus
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-display text-slate-900 tracking-tight">
          About the KsTU Students&apos; Representative Council
        </h1>

        <p className="text-base text-slate-500 leading-relaxed max-w-3xl">
          The Students&apos; Representative Council (SRC) is the official student
          governing body of Kumasi Technical University. Through{' '}
          <strong className="font-medium text-slate-900">
            KsTU SRC Connect
          </strong>
          , we bring transparent governance, campus announcements, academic
          resources, and student welfare services directly to every student.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
          {COUNCIL_PILLARS.map((pillar) => (
            <div
              key={pillar.title}
              className="rounded-xl bg-[#F8F9FA] p-4 space-y-1.5"
            >
              <h2 className="text-sm font-ui text-slate-900">
                {pillar.title}
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                {pillar.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SRC Executives Grid */}
      <section aria-labelledby="executives-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="space-y-1">
            <h2
              id="executives-heading"
              className="text-xl sm:text-2xl font-display text-slate-900 tracking-tight"
            >
              SRC Executives
            </h2>
            <p className="text-sm text-slate-500">
              Leadership serving the Kumasi Technical University student body.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SRC_EXECUTIVES.map((exec) => (
            <article
              key={exec.name}
              className={`${CARD_SURFACE} p-4 flex flex-col gap-4`}
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#F8F9FA] border border-slate-200/70 flex flex-col items-center justify-center gap-2 text-slate-400">
                {exec.imageUrl ? (
                  <img
                    src={exec.imageUrl}
                    alt={`${exec.name} — ${exec.role}`}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <>
                    <div className="h-14 w-14 rounded-full bg-[#EEF2FF] text-[#1E45FB] flex items-center justify-center">
                      <UserRound className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                      {exec.initials} · Portrait pending
                    </span>
                  </>
                )}
              </div>

              <div className="space-y-1.5 px-0.5 pb-1">
                <p className="text-xs font-semibold text-[#1E45FB] leading-snug">
                  {exec.role}
                </p>
                <h3 className="text-sm font-display text-slate-900 leading-snug">
                  {exec.name}
                </h3>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Contact / Support CTA */}
      <section
        className={`${CARD_SURFACE} p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}
      >
        <div className="space-y-1">
          <h2 className="text-base font-display text-slate-900">
            Need to reach the SRC office?
          </h2>
          <p className="text-sm text-slate-500">
            Visit the Support Center for office hours, FAQs, and official
            contact channels.
          </p>
        </div>
        <Link
          href="/support"
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#1E45FB] hover:bg-[#1638D6] text-white text-sm font-semibold active:scale-[0.97] motion-reduce:active:scale-100 transition-[background-color,transform] duration-[160ms] ease-[var(--ease-out)] shrink-0"
        >
          <span>Visit Support</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
