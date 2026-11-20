import type { Metadata } from 'next';
import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, Eye, Trash2, Mail, Server, MapPin } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy — KsTU SRC Connect (src-kstu.com/privacy)',
  description:
    'Official Privacy Policy for the Kumasi Technical University SRC Mobile App (com.kstu.src) and Executive Portal (admin.src-kstu.com).',
};

const PRIVACY_SECTIONS = [
  {
    id: 'controller',
    title: '1. Data Controller & Scope',
    body: [
      'This Privacy Policy governs the collection, processing, storage, and protection of personal data across the KsTU SRC Connect Mobile Application (iOS and Android bundle identifier: com.kstu.src), the Public Digital Hub (src-kstu.com), and the SRC Executive Portal (admin.src-kstu.com).',
      'The Data Controller is the Students’ Representative Council (SRC) of Kumasi Technical University (KsTU), located at the SRC Complex Building, Main Campus (Adum / Amakom), P.O. Box 854, Kumasi, Ashanti Region, Republic of Ghana. All privacy and data protection inquiries may be directed to support@src-kstu.com.',
    ],
  },
  {
    id: 'data-collected',
    title: '2. Information We Collect & Purpose of Processing',
    body: [
      'Institutional Single Sign-On (Microsoft Entra ID / @kstu.edu.gh): Students authenticate via OAuth 2.0 PKCE against the Kumasi Technical University Microsoft Entra directory. We receive your verified full name, institutional email address (@kstu.edu.gh), and immutable Azure subject identifier. We do not receive or store your Microsoft password.',
      'Academic Profile Information: During initial onboarding, you confirm your KsTU Student Index Number, Faculty, Department, Academic Programme (BTech, HND, or Diploma), and Academic Level (100–400). This information is used strictly to deliver targeted academic announcements and verify eligibility for SRC scholarships and student welfare services.',
      'Scholarship & Insurance Claim Supporting Documents: When you voluntarily apply for an SRC scholarship or file a student welfare/medical insurance claim, you may upload supporting PDF documents (such as fee statements, academic transcripts, hospital receipts, or medical reports). These files are stored in private encrypted Supabase Storage buckets (scholarship_documents and claim_documents) protected by Row-Level Security (RLS) and accessed exclusively by authorized SRC executives using 120-second expiring signed URLs.',
      'Push Notification Identifiers: With your explicit operating-system permission, the mobile app registers a device push token via OneSignal (App ID: a8a3a92a-86cd-41b5-8efe-2e5badaf01d0) solely to deliver urgent campus broadcasts and application status updates.',
    ],
  },
  {
    id: 'device-permissions',
    title: '3. Device Permissions (Location, Camera, Photos & Biometrics)',
    body: [
      'Foreground Location Services (When-In-Use Only): When you open the Campus Map tab to navigate Main Campus (Adum / Amakom) or Adako Jachie Campus, the app requests foreground location permission strictly on-device to display your relative position to lecture blocks, halls, and workshops. Your GPS coordinates are never transmitted to or stored on SRC servers.',
      'Document Picker, Camera & Photo Library: Accessed only when you explicitly choose to attach a profile avatar or upload a PDF/image supporting document for a scholarship or insurance claim.',
      'Biometric Authentication (Face ID / Touch ID / Android Biometrics): Used locally via your device Secure Enclave / Keystore (expo-local-authentication & expo-secure-store) to lock and unlock your active session. Biometric templates never leave your device.',
    ],
  },
  {
    id: 'sharing-security',
    title: '4. Data Sharing, Zero Advertising & Security Architecture',
    body: [
      'Zero Sale of Data & Zero Third-Party Advertising: The KsTU SRC does not sell, rent, or monetize student personal data, and the platform contains zero third-party advertising SDKs or cross-app tracking.',
      'Sub-Processors & Infrastructure: Platform data is hosted on enterprise cloud infrastructure comprising Supabase (PostgreSQL database with Row-Level Security and private storage in EU-West), Cloudflare (Workers, Pages, and zero-egress R2 media CDN), Microsoft Entra ID (institutional SSO), and OneSignal (push notification delivery).',
      'Append-Only Executive Audit Trail: Every administrative action performed on student applications, claims, announcements, or executive roles is permanently recorded in an append-only security ledger (public.audit_logs) capturing the acting executive, timestamp, and before/after JSON state.',
    ],
  },
  {
    id: 'retention-rights',
    title: '5. Data Retention, Account Deletion & Student Rights (Ghana Act 843)',
    body: [
      'In accordance with the Data Protection Act, 2012 (Act 843) of the Republic of Ghana, Apple App Store Review Guideline 5.1.1(v), and Google Play User Data policies, every student has the right to inspect, rectify, export, or request erasure of their personal profile and uploaded application records.',
      'How to Request Account & Data Deletion: You may request deletion of your SRC Connect profile and associated private documents at any time by using the in-app "Delete Account / Privacy Request" option in Profile Settings or by emailing support@src-kstu.com from your @kstu.edu.gh address. Verified deletion requests are completed within 7 business days, subject only to statutory financial audit retention for disbursed scholarship or insurance funds.',
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Header Banner */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] dark:bg-blue-950 text-[#1E45FB] dark:text-blue-300 font-mono text-xs font-bold">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>OFFICIAL PRIVACY POLICY · ACT 843 &amp; APP STORE COMPLIANT</span>
          </span>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Effective Date: November 20, 2026
          </span>
        </div>

        <h1 className="text-2xl sm:text-4xl font-display text-slate-900 dark:text-white tracking-tight">
          Privacy Policy &amp; Student Data Protection Disclosure
        </h1>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Applies to the <strong>KsTU SRC Connect</strong> mobile application (<code className="font-mono text-xs">com.kstu.src</code> on Apple App Store &amp; Google Play), <code className="font-mono text-xs">src-kstu.com</code>, and <code className="font-mono text-xs">admin.src-kstu.com</code>.
        </p>

        {/* Quick Privacy Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <div className="rounded-xl bg-[#F8F9FA] dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-body-bold text-slate-900 dark:text-white">
              <Lock className="h-4 w-4 text-[#1E45FB]" aria-hidden="true" />
              <span>Zero Ad Tracking</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              No third-party ad networks, no cross-app tracking, and no sale of student data.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-body-bold text-slate-900 dark:text-white">
              <Eye className="h-4 w-4 text-[#00E96E]" aria-hidden="true" />
              <span>120s Ephemeral Vault</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Scholarship &amp; claim PDFs use private RLS buckets with 120-second expiring links.
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-body-bold text-slate-900 dark:text-white">
              <Trash2 className="h-4 w-4 text-rose-500" aria-hidden="true" />
              <span>Full Erasure Rights</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              Request full account &amp; data deletion anytime in-app or via support@src-kstu.com.
            </p>
          </div>
        </div>
      </div>

      {/* Detailed Sections */}
      <div className="space-y-6">
        {PRIVACY_SECTIONS.map((section) => (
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

      {/* Data Protection Contact Card */}
      <div className="rounded-2xl border border-[#1E45FB]/30 bg-[#EEF2FF]/70 dark:bg-blue-950/40 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase text-[#1E45FB] dark:text-blue-400">
            <Server className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Data Protection &amp; Privacy Officer</span>
          </div>
          <h2 className="text-base sm:text-lg font-display text-slate-900 dark:text-white">
            Need to export or delete your KsTU SRC data?
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-3">
            <span>Email: <strong>support@src-kstu.com</strong></span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#1E45FB]" aria-hidden="true" />
              SRC Complex Building, Main Campus, Kumasi
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="mailto:support@src-kstu.com?subject=Privacy%20%26%20Data%20Request%20-%20KsTU%20SRC"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E45FB] hover:bg-[#1538D4] text-white text-xs font-body-bold transition-colors"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Email Privacy Team</span>
          </a>
          <Link
            href="/support"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-body-bold"
          >
            <span>Open Helpdesk</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
