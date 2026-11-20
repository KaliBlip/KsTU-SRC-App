'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import {
  Mail,
  MapPin,
  Clock,
  HelpCircle,
  Send,
  Copy,
  Check,
  ShieldCheck,
  KeyRound,
  FileQuestion,
} from 'lucide-react';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const SUPPORT_FAQS: FaqItem[] = [
  {
    id: 'faq-microsoft-sso',
    question: 'How do I sign into the KsTU SRC Connect mobile app?',
    answer:
      'Tap "Continue with KsTU Microsoft Account" on the login screen and enter your official @kstu.edu.gh student email address and Microsoft password. If you have forgotten your @kstu.edu.gh password or have not activated your student email, visit the KsTU ICT Directorate Helpdesk (MP Block, Main Campus) or email support@src-kstu.com with your Student Index Number.',
  },
  {
    id: 'faq-onboarding-profile',
    question: 'Can I update my Faculty, Department, Programme, or Academic Level after onboarding?',
    answer:
      'Yes. Open the Profile tab in the mobile app and select "Academic Profile Details" to update your current academic level (100–400) at the start of a new academic year. If you changed programmes or need a correction to your Student Index Number, submit a request to support@src-kstu.com.',
  },
  {
    id: 'faq-scholarship-docs',
    question: 'What file format is required for SRC Scholarship and Insurance Claim uploads?',
    answer:
      'Supporting documents (fee statements, academic transcripts, recommendation letters, hospital receipts, and medical reports) must be uploaded as PDF or high-resolution image files under 10 MB per document. All files are encrypted in private Supabase Storage buckets and reviewed only via 120-second expiring signed URLs.',
  },
  {
    id: 'faq-campus-map',
    question: 'Does the Campus Map cover both Main Campus (Adum / Amakom) and Adako Jachie Campus?',
    answer:
      'Yes. Use the Campus Switcher pill at the top of the Campus Map tab to toggle between Main Campus (15 landmarks including Ashanti Hall, MP Block, Great Hall, and SRC Complex) and Adako Jachie Campus (9 landmarks including the Automotive Engineering Workshop, Agricultural Farm Complex, and Lecture Theatre Complex). Tap any landmark to view nested rooms, floors, and 1-tap Apple/Google Maps directions.',
  },
  {
    id: 'faq-account-deletion',
    question: 'How do I request deletion of my account and personal data?',
    answer:
      'You can initiate account deletion directly inside the mobile app under Profile → Privacy & Security → Delete Account, or by emailing support@src-kstu.com from your @kstu.edu.gh address with the subject "Account Deletion Request". Verified erasure requests are processed within 7 business days in compliance with Ghana Act 843 and Apple/Google store policies.',
  },
  {
    id: 'faq-exec-portal',
    question: 'How do newly elected SRC Executives gain access to admin.src-kstu.com?',
    answer:
      'The SRC Executive Portal (admin.src-kstu.com) is strictly invite-only. During the annual Executive Handover, the outgoing Super Admin invites incoming executives via the Executive Handover Console (/handover), triggering an official Supabase Auth invitation link and TOTP MFA setup.',
  },
];

export default function SupportHelpdeskPage() {
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [indexNumber, setIndexNumber] = useState('');
  const [category, setCategory] = useState('Microsoft @kstu.edu.gh Sign-In Issue');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [allExpanded, setAllExpanded] = useState(false);
  const accordionRef = useRef<HTMLElement>(null);

  const buildTicketBody = () => {
    return [
      `Category: ${category}`,
      `Student Name: ${studentName || 'Not provided'}`,
      `Institutional Email: ${studentEmail || 'Not provided'}`,
      `KsTU Index Number: ${indexNumber || 'Not provided'}`,
      '',
      'Inquiry / Issue Description:',
      message || '(Please describe your issue)',
    ].join('\n');
  };

  const handleCopyTicket = async () => {
    try {
      await navigator.clipboard.writeText(buildTicketBody());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleToggleAllFaqs = () => {
    const nextExpand = !allExpanded;
    if (accordionRef.current) {
      const detailsList = accordionRef.current.querySelectorAll<HTMLDetailsElement>(':scope > div > details');
      detailsList.forEach((el) => {
        el.open = nextExpand;
      });
    }
    setAllExpanded(nextExpand);
  };

  const handleDetailsToggle = () => {
    if (!accordionRef.current) return;
    const detailsList = Array.from(
      accordionRef.current.querySelectorAll<HTMLDetailsElement>(':scope > div > details')
    );
    const everyOpen = detailsList.length > 0 && detailsList.every((d) => d.open);
    setAllExpanded(everyOpen);
  };

  const mailtoHref = `mailto:support@src-kstu.com?subject=${encodeURIComponent(
    `[KsTU SRC Support] ${category}${indexNumber ? ` (${indexNumber})` : ''}`
  )}&body=${encodeURIComponent(buildTicketBody())}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
      {/* Support Hero Header */}
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-2xs space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEF2FF] dark:bg-blue-950 text-[#1E45FB] dark:text-blue-300 font-mono text-xs font-bold">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>OFFICIAL STUDENT &amp; APP REVIEW HELPDESK</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00E96E]/15 text-slate-900 dark:text-[#00E96E] font-mono text-xs font-bold">
            <span className="h-2 w-2 rounded-full bg-[#00E96E]" aria-hidden="true" />
            Helpdesk Active · Mon–Fri 08:00–17:00 GMT
          </span>
        </div>

        <div className="max-w-3xl space-y-2">
          <h1 className="text-2xl sm:text-4xl font-display text-slate-900 dark:text-white tracking-tight">
            KsTU SRC Support &amp; Technical Helpdesk
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Need help with your <code className="font-mono text-xs">@kstu.edu.gh</code> Microsoft Single Sign-On, scholarship application PDF upload, student insurance claim status, or data privacy rights? Reach the SRC Secretariat directly at{' '}
            <a
              href="mailto:support@src-kstu.com"
              className="font-body-bold text-[#1E45FB] dark:text-blue-400 underline"
            >
              support@src-kstu.com
            </a>
            .
          </p>
        </div>

        {/* 3 Direct Contact Channel Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-950/70 p-5 space-y-2">
            <div className="h-9 w-9 rounded-xl bg-[#EEF2FF] dark:bg-blue-950 text-[#1E45FB] dark:text-blue-400 flex items-center justify-center">
              <Mail className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-display text-slate-900 dark:text-white">
              Official Email Helpdesk
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Primary support channel for all student, executive, and App Store review inquiries:
            </p>
            <a
              href="mailto:support@src-kstu.com"
              className="inline-block font-mono text-xs font-bold text-[#1E45FB] dark:text-blue-400 hover:underline"
            >
              support@src-kstu.com
            </a>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-950/70 p-5 space-y-2">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-[#00E96E] flex items-center justify-center">
              <MapPin className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-display text-slate-900 dark:text-white">
              SRC Secretariat Walk-In Desk
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Top Floor, SRC Complex Building (Room SRC-201), Main Campus (Adum / Amakom), Kumasi.
            </p>
            <span className="inline-block font-mono text-[11px] text-slate-500 dark:text-slate-400">
              GPS: 6.6915° N, -1.6285° W
            </span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-950/70 p-5 space-y-2">
            <div className="h-9 w-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-[#FFE600] flex items-center justify-center">
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-display text-slate-900 dark:text-white">
              KsTU ICT Directorate SSO Desk
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              For institutional <code className="font-mono text-[11px]">@kstu.edu.gh</code> Microsoft password resets &amp; MFA activation:
            </p>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-700 dark:text-slate-300">
              <Clock className="h-3.5 w-3.5 text-[#1E45FB]" aria-hidden="true" />
              <span>ICT Directorate, MP Block (Mon–Fri)</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid: Ticket Composer + Native <details> FAQ Accordion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Support Ticket Composer */}
        <section
          aria-labelledby="ticket-composer-heading"
          className="lg:col-span-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xs space-y-5"
        >
          <div className="space-y-1">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#1E45FB] dark:text-blue-400">
              Direct Support Dispatch
            </span>
            <h2 id="ticket-composer-heading" className="text-lg font-display text-slate-900 dark:text-white">
              Submit a Support Inquiry
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Fill in your details below to launch a pre-formatted support ticket to{' '}
              <code className="font-mono text-[11px]">support@src-kstu.com</code>.
            </p>
          </div>

          <div className="space-y-3.5">
            <div>
              <label
                htmlFor="support-category"
                className="block text-xs font-body-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                Inquiry Category
              </label>
              <select
                id="support-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E45FB]"
              >
                <option value="Microsoft @kstu.edu.gh Sign-In Issue">
                  Microsoft @kstu.edu.gh Sign-In Issue
                </option>
                <option value="SRC Scholarship Application Support">
                  SRC Scholarship Application Support
                </option>
                <option value="Student Welfare / Medical Insurance Claim">
                  Student Welfare / Medical Insurance Claim
                </option>
                <option value="Academic Profile / Index Number Update">
                  Academic Profile / Index Number Update
                </option>
                <option value="Account Deletion / Data Privacy Request (Act 843)">
                  Account Deletion / Data Privacy Request (Act 843)
                </option>
                <option value="Campus Map Landmark / Room Correction">
                  Campus Map Landmark / Room Correction
                </option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="support-name"
                  className="block text-xs font-body-bold text-slate-700 dark:text-slate-300 mb-1"
                >
                  Full Name
                </label>
                <input
                  id="support-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Kwame Mensah"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E45FB]"
                />
              </div>

              <div>
                <label
                  htmlFor="support-index"
                  className="block text-xs font-body-bold text-slate-700 dark:text-slate-300 mb-1"
                >
                  KsTU Index Number
                </label>
                <input
                  id="support-index"
                  type="text"
                  placeholder="e.g. 052241360042"
                  value={indexNumber}
                  onChange={(e) => setIndexNumber(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E45FB]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="support-email"
                className="block text-xs font-body-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                Institutional Email (@kstu.edu.gh)
              </label>
              <input
                id="support-email"
                type="email"
                autoComplete="email"
                placeholder="student@kstu.edu.gh"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E45FB]"
              />
            </div>

            <div>
              <label
                htmlFor="support-message"
                className="block text-xs font-body-bold text-slate-700 dark:text-slate-300 mb-1"
              >
                Issue Description
              </label>
              <textarea
                id="support-message"
                rows={4}
                placeholder="Describe what you need assistance with..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1E45FB]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={mailtoHref}
                className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#1E45FB] hover:bg-[#1538D4] text-white text-xs font-body-bold transition-colors shadow-xs"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Send to support@src-kstu.com</span>
              </a>

              <button
                type="button"
                onClick={handleCopyTicket}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-body-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#00E96E]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Ticket</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Native <details> / <summary> FAQ Accordion following modern-web-guidance */}
        <section
          ref={accordionRef}
          aria-labelledby="faq-heading"
          className="accordion lg:col-span-7 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-2xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#1E45FB] dark:text-blue-400">
                Knowledge Base
              </span>
              <h2 id="faq-heading" className="text-lg sm:text-xl font-display text-slate-900 dark:text-white">
                Frequently Asked Questions
              </h2>
            </div>

            <button
              type="button"
              onClick={handleToggleAllFaqs}
              aria-expanded={allExpanded}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-body-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <FileQuestion className="h-3.5 w-3.5 text-[#1E45FB]" aria-hidden="true" />
              <span>{allExpanded ? 'Collapse all' : 'Expand all'}</span>
            </button>
          </div>

          <div className="space-y-3">
            {SUPPORT_FAQS.map((faq, index) => (
              <details
                key={faq.id}
                open={index === 0}
                onToggle={handleDetailsToggle}
                className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-950/60 open:bg-white dark:open:bg-slate-900 open:border-[#1E45FB]/40 dark:open:border-blue-500/40 transition-colors"
              >
                <summary className="px-4 py-3.5 text-xs sm:text-sm font-body-bold text-slate-900 dark:text-white select-none rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB]">
                  {faq.question}
                </summary>
                <div className="px-4 pb-4 pt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800/80">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <div className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#00E96E]" aria-hidden="true" />
              <span>Need legal documentation?</span>
            </div>
            <div className="flex items-center gap-4 font-body-bold">
              <Link href="/privacy" className="text-[#1E45FB] dark:text-blue-400 hover:underline">
                Privacy Policy (/privacy)
              </Link>
              <Link href="/terms" className="text-[#1E45FB] dark:text-blue-400 hover:underline">
                Terms of Use (/terms)
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
