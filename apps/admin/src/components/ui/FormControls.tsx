'use client';

import React from 'react';

export function FormField({
  id,
  label,
  required,
  ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
      >
        {label}
        {required ? ' *' : ''}
      </label>
      <input
        id={id}
        required={required}
        {...inputProps}
        className="w-full h-9 px-3 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 shadow-2xs transition-all disabled:opacity-60"
      />
    </div>
  );
}

export function FormSelect({
  id,
  label,
  required,
  children,
  ...selectProps
}: React.SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  label?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
        >
          {label}
          {required ? ' *' : ''}
        </label>
      ) : null}
      <select
        id={id}
        required={required}
        {...selectProps}
        className="w-full h-9 px-3 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 shadow-2xs transition-all cursor-pointer disabled:opacity-60"
      >
        {children}
      </select>
    </div>
  );
}

export function FormTextarea({
  id,
  label,
  required,
  ...textareaProps
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
      >
        {label}
        {required ? ' *' : ''}
      </label>
      <textarea
        id={id}
        required={required}
        {...textareaProps}
        className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 shadow-2xs transition-all min-h-[84px] disabled:opacity-60"
      />
    </div>
  );
}

export function BooleanPillSelector({
  label,
  value,
  onChange,
  yesLabel = 'Yes',
  noLabel = 'No',
}: {
  label: string;
  value: boolean;
  onChange: (val: boolean) => void;
  yesLabel?: string;
  noLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
        {label}
      </span>
      <div className="inline-flex items-center p-1 rounded-xl border bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/70 gap-1">
        {[
          { text: yesLabel, val: true },
          { text: noLabel, val: false },
        ].map((opt) => {
          const active = value === opt.val;
          return (
            <button
              key={opt.text}
              type="button"
              onClick={() => onChange(opt.val)}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-[#1E45FB] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function StatusBadge({ status }: { status?: string | null }) {
  const normalized = (status ?? 'pending').toLowerCase();

  if (
    normalized.includes('approv') ||
    normalized.includes('publish') ||
    normalized.includes('active')
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-[#00E96E]" />
        {status ?? 'Approved'}
      </span>
    );
  }

  if (
    normalized.includes('reject') ||
    normalized.includes('declin') ||
    normalized.includes('inactive')
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 whitespace-nowrap">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        {status ?? 'Rejected'}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-[#FFE600] text-slate-900 border border-[#FFE600]/80 whitespace-nowrap">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-900" />
      {status ?? 'Pending'}
    </span>
  );
}

export function PillButton({
  children,
  variant = 'primary',
  className = '',
  ...btnProps
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'gold' | 'subtle' | 'danger' | 'success';
}) {
  const variantClasses: Record<string, string> = {
    primary:
      'bg-[#1E45FB] hover:bg-[#1538D4] text-white border border-[#1E45FB] shadow-xs',
    gold: 'bg-[#FFE600] hover:bg-[#FFE600]/90 text-slate-900 border border-[#FFE600]/80 shadow-2xs',
    subtle:
      'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 shadow-2xs',
    danger:
      'bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60',
    success:
      'bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60',
  };

  return (
    <button
      {...btnProps}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
