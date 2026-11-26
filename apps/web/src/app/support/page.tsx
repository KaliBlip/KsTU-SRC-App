'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { toast } from '@/lib/toast';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const CARD_SURFACE =
  'rounded-2xl bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)]';

const INPUT_CLASS =
  'w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/15 transition-colors';

const SUPPORT_FAQS: FaqItem[] = [
  {
    id: 'faq-student-login',
    question: 'How do I sign into the KsTU SRC Connect mobile app?',
    answer:
      'Enter the username part of your official @kstu.edu.gh student email address along with your KsTU Student Index Number on the login screen. If you have not received your student email or need help verifying your index number, visit the KsTU ICT Directorate Helpdesk (MP Block, Main Campus) or email support@src-kstu.com.',
  },
  {
    id: 'faq-onboarding-profile',
    question: 'Can I update my Faculty, Department, Programme, or Academic Level later?',
    answer:
      'Yes. During your first sign-in, your full name and faculty are required, and you can skip selecting a programme if it is not yet listed (you will be prompted again on your next sign-in until it is recorded). You can also update your academic level or profile details from the Profile tab at any time.',
  },
  {
    id: 'faq-scholarship-docs',
    question: 'What file format is required for SRC Scholarship and Insurance Claim uploads?',
    answer:
      'Supporting documents (fee statements, academic transcripts, recommendation letters, hospital receipts, and medical reports) can be uploaded as PDF or clear image files under 10 MB per document. All files are stored privately and reviewed only by authorized SRC executives.',
  },
  {
    id: 'faq-campus-map',
    question: 'Does the Campus Map cover both Main Campus (Adum / Amakom) and Adako Jachie Campus?',
    answer:
      'Yes. Use the campus switcher at the top of the Campus Map tab to move between Main Campus and Adako Jachie Campus (43 mapped landmarks in total). Tap any building to browse rooms and offices inside, or launch one-tap walking and driving directions in Apple Maps or Google Maps.',
  },
  {
    id: 'faq-account-deletion',
    question: 'How do I request deletion of my account and personal data?',
    answer:
      'You can initiate account deletion directly inside the mobile app under Profile → Privacy & Security → Delete Account, or by emailing support@src-kstu.com from your @kstu.edu.gh address with the subject "Account Deletion Request". Verified requests are completed within 7 business days in compliance with Ghana Act 843 and app store policies.',
  },
  {
    id: 'faq-exec-portal',
    question: 'How do newly elected SRC Executives gain access to admin.src-kstu.com?',
    answer:
      'The SRC Executive Portal (admin.src-kstu.com) is strictly invite-only. During the annual Executive Handover, the outgoing Super Admin invites incoming SRC, faculty, and departmental executives through the Executive Handover console.',
  },
];

export default function SupportHelpdeskPage() {
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [indexNumber, setIndexNumber] = useState('');
  const [category, setCategory] = useState('Student @kstu.edu.gh Sign-In Issue');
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
      toast.success(
        'Ticket copied',
        'Formatted support inquiry copied to your clipboard.',
      );
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error(
        'Copy failed',
        'Could not access clipboard. Use Send inquiry instead.',
      );
    }
  };

  const handleToggleAllFaqs = () => {
    const nextExpand = !allExpanded;
    if (accordionRef.current) {
      const detailsList = accordionRef.current.querySelectorAll<HTMLDetailsElement>(
        ':scope > div > details'
      );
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Header Card */}
      <div className={`${CARD_SURFACE} p-6 sm:p-10 space-y-6`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">Mon–Fri · 08:00–17:00 GMT</span>
        </div>

<div className="max-w-3xl space-y-2">
          <h1 className="text-2xl sm:text-4xl font-display text-slate-900 tracking-tight">
            KsTU SRC Support &amp; Helpdesk
          </h1>
          <p className="text-base text-slate-500 leading-relaxed">
            Need help signing in with your <span className="font-medium text-slate-900">@kstu.edu.gh</span> email, uploading scholarship or claim documents, or managing your privacy rights? Reach the SRC Secretariat directly at{' '}
            <a href="mailto:support@src-kstu.com" className="font-medium text-[#1E45FB] hover:underline">
              support@src-kstu.com
            </a>
            .
          </p>
        </div>

        {/* 3 Direct Contact Channels */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div className="rounded-xl bg-[#F8F9FA] p-5 space-y-2">
            <h2 className="text-base font-display text-slate-900">Email helpdesk</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Primary support channel for students, executives, and app store verification:
            </p>
            <a
              href="mailto:support@src-kstu.com"
              className="inline-block text-sm font-medium text-[#1E45FB] hover:underline"
            >
              support@src-kstu.com
            </a>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] p-5 space-y-2">
            <h2 className="text-base font-display text-slate-900">SRC Secretariat desk</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Top Floor, SRC Complex Building (Room SRC-201), Main Campus (Adum / Amakom), Kumasi.
            </p>
            <span className="inline-block text-xs text-slate-500">Main Campus · Kumasi</span>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] p-5 space-y-2">
            <h2 className="text-base font-display text-slate-900">KsTU ICT Directorate</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              For student <span className="font-medium text-slate-700">@kstu.edu.gh</span> email activation or institutional account recovery:
            </p>
            <span className="text-xs text-slate-600">ICT Directorate, MP Block (Mon–Fri)</span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid: Ticket Composer + Native <details> FAQ Accordion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Support Ticket Composer */}
        <section
          aria-labelledby="ticket-composer-heading"
          className={`lg:col-span-5 ${CARD_SURFACE} p-6 sm:p-7 space-y-5`}
        >
          <div className="space-y-1">
            <h2 id="ticket-composer-heading" className="text-xl font-display text-slate-900">
              Submit a support inquiry
            </h2>
            <p className="text-base text-slate-500">
              Fill in your details below to open a pre-formatted email to{' '}
              <span className="font-medium text-slate-900">support@src-kstu.com</span>.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="support-category"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Inquiry category
              </label>
              <select
                id="support-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={INPUT_CLASS}
              >
                <option value="Student @kstu.edu.gh Sign-In Issue">
                  Student @kstu.edu.gh Sign-In Issue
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
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="support-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Kwame Mensah"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="support-index"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  KsTU index number
                </label>
                <input
                  id="support-index"
                  type="text"
                  placeholder="e.g. 052241360042"
                  value={indexNumber}
                  onChange={(e) => setIndexNumber(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="support-email"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Institutional email (@kstu.edu.gh)
              </label>
              <input
                id="support-email"
                type="email"
                autoComplete="email"
                placeholder="student@kstu.edu.gh"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="support-message"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Issue description
              </label>
              <textarea
                id="support-message"
                rows={4}
                placeholder="Describe what you need assistance with..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/15 transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={mailtoHref}
                onClick={() =>
                  toast.info(
                    'Opening email client',
                    'Pre-addressed inquiry to support@src-kstu.com.',
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#1E45FB] hover:bg-[#1737D6] text-white text-sm font-medium active:scale-[0.97] motion-reduce:active:scale-100 transition-[background-color,color,border-color,transform] duration-[160ms] ease-[var(--ease-out)]"
              >
                <span>Send inquiry</span>
              </a>

              <button
                type="button"
                onClick={handleCopyTicket}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 active:scale-[0.97] motion-reduce:active:scale-100 transition-[background-color,color,border-color,transform] duration-[160ms] ease-[var(--ease-out)] cursor-pointer"
              >
                <span className="inline-grid [grid-template-areas:'stack'] place-items-center">
                  <span
                    aria-hidden={copied}
                    className={`[grid-area:stack] transition-[opacity,filter,transform] duration-[160ms] ease-[var(--ease-out)] ${
                      copied ? 'opacity-0 blur-[2px] scale-95' : 'opacity-100 blur-none scale-100'
                    }`}
                  >
                    Copy
                  </span>
                  <span
                    aria-hidden={!copied}
                    className={`[grid-area:stack] transition-[opacity,filter,transform] duration-[160ms] ease-[var(--ease-out)] ${
                      copied ? 'opacity-100 blur-none scale-100' : 'opacity-0 blur-[2px] scale-95'
                    }`}
                  >
                    Copied
                  </span>
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Native <details> / <summary> FAQ Accordion */}
        <section
          ref={accordionRef}
          aria-labelledby="faq-heading"
          className={`accordion lg:col-span-7 ${CARD_SURFACE} p-6 sm:p-7 space-y-5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="space-y-1">
              <h2 id="faq-heading" className="text-xl font-display text-slate-900">
                Frequently asked questions
              </h2>
            </div>

            <button
              type="button"
              onClick={handleToggleAllFaqs}
              aria-expanded={allExpanded}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 active:scale-[0.97] motion-reduce:active:scale-100 transition-[background-color,color,border-color,transform] duration-[160ms] ease-[var(--ease-out)] cursor-pointer"
            >
              <span className="inline-grid [grid-template-areas:'stack'] place-items-center">
                <span
                  aria-hidden={allExpanded}
                  className={`[grid-area:stack] transition-[opacity,filter,transform] duration-[160ms] ease-[var(--ease-out)] ${
                    allExpanded ? 'opacity-0 blur-[2px] scale-95' : 'opacity-100 blur-none scale-100'
                  }`}
                >
                  Expand all
                </span>
                <span
                  aria-hidden={!allExpanded}
                  className={`[grid-area:stack] transition-[opacity,filter,transform] duration-[160ms] ease-[var(--ease-out)] ${
                    allExpanded ? 'opacity-100 blur-none scale-100' : 'opacity-0 blur-[2px] scale-95'
                  }`}
                >
                  Collapse all
                </span>
              </span>
            </button>
          </div>

          <div className="space-y-2.5">
            {SUPPORT_FAQS.map((faq, index) => (
              <details
                key={faq.id}
                open={index === 0}
                onToggle={handleDetailsToggle}
                className="rounded-xl bg-[#F8F9FA] open:bg-white open:ring-1 open:ring-slate-200/90 transition-colors"
              >
                <summary className="px-4 py-3.5 text-sm font-medium text-slate-900 select-none rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E45FB]">
                  {faq.question}
                </summary>
                <div className="px-4 pb-4 pt-1 text-base text-slate-500 leading-relaxed border-t border-slate-100">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <div className="inline-flex items-center gap-1.5">
              <span>Need legal documentation?</span>
            </div>
            <div className="flex items-center gap-4 font-medium">
              <Link href="/privacy" className="text-[#1E45FB] hover:underline">
                Privacy Policy
              </Link>
              <Link href="/terms" className="text-[#1E45FB] hover:underline">
                Terms of Use
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
