import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, Eye, Trash2, Mail, MapPin } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy — KsTU SRC Connect (src-kstu.com/privacy)',
  description:
    'Official Privacy Policy for the Kumasi Technical University SRC Mobile App (com.kstu.src) and Executive Portal (admin.src-kstu.com).',
};

const CARD_SURFACE =
  'rounded-2xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]';

const PRIVACY_SECTIONS = [
  {
    id: 'controller',
    title: '1. Data controller & scope',
    body: [
      'This Privacy Policy governs the collection, processing, storage, and protection of personal data across the KsTU SRC Connect Mobile Application (iOS and Android bundle identifier: com.kstu.src), the Public Digital Hub (src-kstu.com), and the SRC Executive Portal (admin.src-kstu.com).',
      'The Data Controller is the Students’ Representative Council (SRC) of Kumasi Technical University (KsTU), located at the SRC Complex Building, Main Campus (Adum / Amakom), P.O. Box 854, Kumasi, Ashanti Region, Republic of Ghana. All privacy and data protection inquiries may be directed to support@src-kstu.com.',
    ],
  },
  {
    id: 'data-collected',
    title: '2. Information we collect & purpose of processing',
    body: [
      'Student Account Verification (@kstu.edu.gh): Students sign in using their official Kumasi Technical University student email address (@kstu.edu.gh) and matching Student Index Number (or institutional Microsoft Entra account when enabled). We do not collect or store external Microsoft passwords.',
      'Academic Profile Information: During initial onboarding, you provide your full name, Faculty, Department, Academic Programme (BTech, HND, or Diploma), and Academic Level (100–400). This information is used strictly to deliver relevant campus announcements, past questions, and verify eligibility for SRC scholarships and student welfare services.',
      'Scholarship & Insurance Claim Supporting Documents: When you voluntarily apply for an SRC scholarship or file a student welfare or medical insurance claim, you may upload supporting PDF or image documents (such as fee statements, academic transcripts, hospital receipts, or medical reports). These files are stored in private, access-controlled cloud storage and viewed exclusively by authorized SRC executives through short-lived, expiring links.',
      'Push Notification Identifiers: With your operating-system permission, the mobile app registers a device push token via OneSignal solely to deliver urgent campus broadcasts and application status updates.',
    ],
  },
  {
    id: 'device-permissions',
    title: '3. Device permissions (location, camera, photos & biometrics)',
    body: [
      'Foreground Location Services (When-In-Use Only): When you open the Campus Map tab to navigate Main Campus (Adum / Amakom) or Adako Jachie Campus, the app requests foreground location permission strictly on-device to show your position relative to lecture blocks, halls, and workshops. Your GPS coordinates are never transmitted to or stored on SRC servers.',
      'Document Picker, Camera & Photo Library: Accessed only when you explicitly choose to attach a profile photo or upload a PDF or image supporting document for a scholarship or insurance claim.',
      'Biometric Authentication (Face ID / Touch ID / Android Biometrics): Used locally via your device secure hardware to lock and unlock your active session. Biometric data never leaves your device.',
    ],
  },
  {
    id: 'sharing-security',
    title: '4. Data sharing, zero advertising & security safeguards',
    body: [
      'Zero Sale of Data & Zero Third-Party Advertising: The KsTU SRC does not sell, rent, or monetize student personal data, and the platform contains no third-party advertising networks or cross-app tracking.',
      'Infrastructure & Service Providers: Platform data is hosted on enterprise cloud infrastructure comprising Supabase (encrypted PostgreSQL database and private document storage), Cloudflare (web hosting and campus resource media delivery), and OneSignal (push notification delivery).',
      'Executive Accountability & Audit Logging: Every administrative action performed on student applications, claims, announcements, or executive roles is permanently logged with the acting executive and timestamp to uphold governance transparency.',
    ],
  },
  {
    id: 'retention-rights',
    title: '5. Data retention, account deletion & student rights (Ghana Act 843)',
    body: [
      'In accordance with the Data Protection Act, 2012 (Act 843) of the Republic of Ghana, Apple App Store Review Guideline 5.1.1(v), and Google Play User Data policies, every student has the right to inspect, rectify, export, or request erasure of their personal profile and uploaded application records.',
      'How to Request Account & Data Deletion: You may request deletion of your SRC Connect profile and associated private documents at any time by using the in-app "Delete Account / Privacy Request" option in Profile Settings or by emailing support@src-kstu.com from your @kstu.edu.gh address. Verified deletion requests are completed within 7 business days, subject only to statutory financial audit retention for disbursed scholarship or insurance funds.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      {/* Header Card */}
      <div className={`${CARD_SURFACE} p-6 sm:p-10 space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] text-[#1E45FB] text-xs font-medium">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Official privacy policy · Ghana Act 843 compliant</span>
          </span>
          <span className="text-xs text-slate-500">Effective date: November 20, 2026</span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-display text-slate-900 tracking-tight">
          Privacy Policy &amp; Student Data Protection
        </h1>

        <p className="text-sm text-slate-600 leading-relaxed">
          Applies to the <strong className="font-medium text-slate-900">KsTU SRC Connect</strong> mobile application (
          <code className="text-xs text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">com.kstu.src</code> on Apple App Store &amp; Google Play),{' '}
          <span className="font-medium text-slate-900">src-kstu.com</span>, and{' '}
          <span className="font-medium text-slate-900">admin.src-kstu.com</span>.
        </p>

        {/* Summary Tiles */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2">
          <div className="rounded-xl bg-[#F8F9FA] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <Lock className="h-4 w-4 text-[#1E45FB]" aria-hidden="true" />
              <span>Zero ad tracking</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              No third-party ad networks, no cross-app tracking, and no sale of student data.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <Eye className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              <span>Private document vault</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Scholarship and claim documents are stored privately and accessed only via expiring links.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
              <Trash2 className="h-4 w-4 text-rose-500" aria-hidden="true" />
              <span>Full erasure rights</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Request account and data deletion anytime in-app or via support@src-kstu.com.
            </p>
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-5">
        {PRIVACY_SECTIONS.map((section) => (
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

      {/* Contact Card */}
      <div className={`${CARD_SURFACE} p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5`}>
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#1E45FB]">Data protection &amp; privacy</p>
          <h2 className="text-lg font-display text-slate-900">
            Need to export or delete your KsTU SRC data?
          </h2>
          <p className="text-sm text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              Email: <strong className="font-medium text-slate-900">support@src-kstu.com</strong>
            </span>
            <span className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              SRC Complex Building, Main Campus, Kumasi
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="mailto:support@src-kstu.com?subject=Privacy%20%26%20Data%20Request%20-%20KsTU%20SRC"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E45FB] hover:bg-[#1737D6] text-white text-sm font-medium transition-colors"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>Email privacy team</span>
          </a>
          <Link
            href="/support"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors"
          >
            <span>Open helpdesk</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
