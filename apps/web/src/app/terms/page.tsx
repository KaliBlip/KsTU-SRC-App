import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { FileText, ShieldAlert, CheckCircle2, Scale, Mail } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Use — KsTU SRC Connect (src-kstu.com/terms)',
  description:
    'Terms of Use and Student Welfare Governance Rules for the Kumasi Technical University SRC Mobile App and Digital Platform.',
};

const CARD_SURFACE =
  'rounded-2xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]';

const TERMS_SECTIONS = [
  {
    id: 'acceptance',
    title: '1. Acceptance of terms & institutional eligibility',
    body: [
      'By signing into or using the KsTU SRC Connect Mobile App (com.kstu.src), Public Hub (src-kstu.com), or Executive Portal (admin.src-kstu.com), you agree to be bound by these Terms of Use and the Constitution of the Students’ Representative Council of Kumasi Technical University.',
      'Access to authenticated student services is restricted to duly matriculated students of Kumasi Technical University holding an active @kstu.edu.gh student email and index number, and to sworn SRC Executives or authorized staff.',
    ],
  },
  {
    id: 'account-security',
    title: '2. Institutional account integrity & security',
    body: [
      'Your @kstu.edu.gh student account session is personal and non-transferable. You must not share your session, device PIN, or student index number to allow another person to submit welfare applications or view restricted notices on your behalf.',
      'Executive Portal accounts for SRC, faculty, and departmental officers are strictly invite-only and subject to annual Executive Handover revocation. Unauthorized attempts to access administrative systems are logged and referred to the University Disciplinary Committee.',
    ],
  },
  {
    id: 'scholarships-claims',
    title: '3. Accuracy of scholarship & welfare insurance declarations',
    body: [
      'All information and supporting documents submitted for the SRC Needy-But-Brilliant Scholarship, Women in STEM & TVET Grant, Physically Challenged Support Bursary, Medical Emergency Refund, Accidental Injury Claim, or Bereavement Welfare Benefit must be authentic, unaltered, and verifiable.',
      'Submission of forged hospital receipts, altered fee statements, or fabricated medical reports constitutes a major disciplinary offense under Kumasi Technical University Student Handbook regulations and results in immediate application disqualification, recovery of disbursed funds, and formal disciplinary referral.',
    ],
  },
  {
    id: 'campus-map-notices',
    title: '4. Official broadcasts, resources & campus wayfinding',
    body: [
      'Announcements published as official SRC broadcasts represent communications from the SRC Executive Council and authorized faculty or departmental executives. While recent notices are cached on your device for offline reading, students should connect to campus Wi-Fi or mobile data periodically to receive the latest updates.',
      'Campus map coordinates, building directories, and study resources for Main Campus (Adum / Amakom) and Adako Jachie Campus are provided as a student aid. During examinations or timetable changes, always cross-check your departmental noticeboard or official examination schedule.',
    ],
  },
  {
    id: 'governing-law',
    title: '5. Intellectual property, availability & governing law',
    body: [
      'The KsTU SRC emblem, platform software, and official broadcast content remain the property of the Students’ Representative Council, Kumasi Technical University.',
      'These Terms of Use are governed by the laws of the Republic of Ghana and the statutes of Kumasi Technical University. Any disputes arising from student welfare applications or platform usage shall first be addressed through the SRC Judicial Council and the Office of the Dean of Students.',
    ],
  },
];

export default function TermsOfUsePage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      {/* Header Card */}
      <div className={`${CARD_SURFACE} p-6 sm:p-10 space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#1E45FB] text-xs font-medium">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Terms of use &amp; student welfare rules</span>
          </span>
          <span className="text-xs text-slate-500">Last updated: November 20, 2026</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-display text-slate-900 tracking-tight">
          Terms of Use &amp; Digital Services Policy
        </h1>

        <p className="text-sm text-slate-600 leading-relaxed">
          Governing student and executive usage of the <strong className="font-medium text-slate-900">KsTU SRC Connect</strong> mobile application, campus resources, campus map, scholarship portal, and student insurance claims system.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
          <div className="rounded-xl bg-[#F8F9FA] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>@kstu.edu.gh students</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Exclusively for enrolled Kumasi Technical University students and authorized SRC officers.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <ShieldAlert className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>Authentic documents</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              All scholarship and medical claim receipts must be genuine and verifiable.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <Scale className="h-4 w-4 text-[#1E45FB]" aria-hidden="true" />
              <span>SRC Constitution</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Operated under the KsTU SRC Constitution and the laws of the Republic of Ghana.
            </p>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-5">
        {TERMS_SECTIONS.map((section) => (
          <section key={section.id} id={section.id} className={`${CARD_SURFACE} p-6 sm:p-8 space-y-3`}>
            <h2 className="text-lg sm:text-xl font-display text-slate-900">{section.title}</h2>
            <div className="space-y-3">
              {section.body.map((paragraph, idx) => (
                <p key={idx} className="text-sm text-slate-600 leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Footer Contact Card */}
      <div className={`${CARD_SURFACE} p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4`}>
        <div className="space-y-1">
          <h2 className="text-lg font-display text-slate-900">
            Questions regarding these terms or welfare eligibility?
          </h2>
          <p className="text-sm text-slate-600">
            Contact the SRC Secretariat Helpdesk at{' '}
            <strong className="font-medium text-slate-900">support@src-kstu.com</strong> or review our{' '}
            <Link href="/privacy" className="text-[#1E45FB] hover:underline font-medium">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
        <a
          href="mailto:support@src-kstu.com?subject=Terms%20of%20Use%20Inquiry%20-%20KsTU%20SRC"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E45FB] hover:bg-[#1737D6] text-white text-sm font-medium transition-colors shrink-0"
        >
          <Mail className="h-4 w-4" aria-hidden="true" />
          <span>Contact support</span>
        </a>
      </div>
    </div>
  );
}
