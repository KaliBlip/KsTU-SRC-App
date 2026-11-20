import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { FileText, ShieldAlert, CheckCircle2, Scale, Mail } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Use — KsTU SRC Connect (src-kstu.com/terms)',
  description:
    'Terms of Use and Student Welfare Governance Rules for the Kumasi Technical University SRC Mobile App and Digital Platform.',
};

const TERMS_SECTIONS = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms & Institutional Eligibility',
    body: [
      'By signing into or using the KsTU SRC Connect Mobile App (com.kstu.src), Public Hub (src-kstu.com), or Executive Portal (admin.src-kstu.com), you agree to be bound by these Terms of Use and the Constitution of the Students’ Representative Council of Kumasi Technical University.',
      'Access to authenticated student services is restricted to duly matriculated students of Kumasi Technical University holding an active @kstu.edu.gh Microsoft Entra account issued by the KsTU ICT Directorate, and to sworn SRC Executives or authorized staff.',
    ],
  },
  {
    id: 'account-security',
    title: '2. Institutional Account Integrity & Biometric Security',
    body: [
      'Your @kstu.edu.gh Single Sign-On session is personal and non-transferable. You must not share your session, device PIN, or student index number to allow another person to submit welfare applications or view restricted notices on your behalf.',
      'Executive Portal accounts (role IN (\'exec\', \'admin\')) are strictly invite-only and subject to annual Executive Handover revocation. Unauthorized attempts to access administrative endpoints are logged and referred to the University Disciplinary Committee.',
    ],
  },
  {
    id: 'scholarships-claims',
    title: '3. Accuracy of Scholarship & Welfare Insurance Declarations',
    body: [
      'All information and supporting PDF documents submitted for the SRC Needy-But-Brilliant Scholarship, Women in STEM & TVET Grant, Physically Challenged Support Bursary, Medical Emergency Refund, Accidental Injury Claim, or Bereavement Welfare Benefit must be authentic, unaltered, and verifiable.',
      'Submission of forged hospital receipts, altered fee statements, or fabricated medical reports constitutes a major disciplinary offense under Kumasi Technical University Student Handbook regulations and results in immediate application disqualification, recovery of disbursed funds, and formal disciplinary referral.',
    ],
  },
  {
    id: 'campus-map-notices',
    title: '4. Official Broadcasts & Campus Wayfinding Disclaimer',
    body: [
      'Announcements published with the "Verified SRC Broadcast" badge represent official communications from the SRC Executive Council. While the 20-item offline cache preserves recent notices on your device, students should connect to campus Wi-Fi or mobile data periodically to receive real-time updates.',
      'GPS coordinates and room directories for Main Campus (Adum / Amakom) and Adako Jachie Campus are provided as a student wayfinding aid. During examinations or academic timetables changes, always cross-check your departmental noticeboard or official examination schedule.',
    ],
  },
  {
    id: 'governing-law',
    title: '5. Intellectual Property, Availability & Governing Law',
    body: [
      'The KsTU SRC emblem, platform software, and official broadcast content remain the property of the Students’ Representative Council, Kumasi Technical University.',
      'These Terms of Use are governed by the laws of the Republic of Ghana and the statutes of Kumasi Technical University. Any disputes arising from student welfare applications or platform usage shall first be addressed through the SRC Judicial Council and the Office of the Dean of Students.',
    ],
  },
];

export default function TermsOfUsePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Header Card */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] dark:bg-blue-950 text-[#1E45FB] dark:text-blue-300 font-mono text-xs font-bold">
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>TERMS OF USE &amp; STUDENT WELFARE RULES</span>
          </span>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Last Updated: November 20, 2026
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-display text-slate-900 dark:text-white tracking-tight">
          Terms of Use &amp; Digital Services Policy
        </h1>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Governing student and executive usage of the <strong>KsTU SRC Connect</strong> mobile application, campus map, scholarship portal, and student insurance claims system.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="rounded-xl bg-[#F8F9FA] dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-body-bold text-slate-900 dark:text-white">
              <CheckCircle2 className="h-4 w-4 text-[#00E96E]" aria-hidden="true" />
              <span>@kstu.edu.gh Students</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Exclusively for enrolled Kumasi Technical University students &amp; authorized SRC officers.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-body-bold text-slate-900 dark:text-white">
              <ShieldAlert className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <span>Authentic Documents</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              All scholarship and medical claim receipts must be genuine and verifiable.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-body-bold text-slate-900 dark:text-white">
              <Scale className="h-4 w-4 text-[#1E45FB]" aria-hidden="true" />
              <span>SRC Constitution</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Operated under the KsTU SRC Constitution and laws of the Republic of Ghana.
            </p>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-6">
        {TERMS_SECTIONS.map((section) => (
          <section
            key={section.id}
            id={section.id}
            className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-3 shadow-2xs"
          >
            <h2 className="text-lg sm:text-xl font-display text-slate-900 dark:text-white">
              {section.title}
            </h2>
            <div className="space-y-3">
              {section.body.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                >
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Footer Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-display text-slate-900 dark:text-white">
            Questions regarding these Terms or Welfare Eligibility?
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Contact the SRC Secretariat Helpdesk at <strong>support@src-kstu.com</strong> or review our{' '}
            <Link href="/privacy" className="text-[#1E45FB] dark:text-blue-400 underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
        <a
          href="mailto:support@src-kstu.com?subject=Terms%20of%20Use%20Inquiry%20-%20KsTU%20SRC"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E45FB] hover:bg-[#1538D4] text-white text-xs font-body-bold transition-colors shrink-0"
        >
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Contact support@src-kstu.com</span>
        </a>
      </div>
    </div>
  );
}
