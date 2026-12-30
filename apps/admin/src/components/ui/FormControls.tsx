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
        className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
      >
        {label}
        {required ? ' *' : ''}
      </label>
      <input
        id={id}
        required={required}
        {...inputProps}
        className="w-full h-10 px-3 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400/90 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)] disabled:opacity-60"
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
          className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
        >
          {label}
          {required ? ' *' : ''}
        </label>
      ) : null}
      <select
        id={id}
        required={required}
        {...selectProps}
        className="w-full h-10 px-3 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)] cursor-pointer disabled:opacity-60"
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
        className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
      >
        {label}
        {required ? ' *' : ''}
      </label>
      <textarea
        id={id}
        required={required}
        {...textareaProps}
        className="w-full px-3 py-2.5 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400/90 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)] min-h-[84px] disabled:opacity-60"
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
      <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
        {label}
      </span>
      <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 gap-1">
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
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold active:scale-[0.97] disabled:active:scale-100 motion-reduce:active:scale-100 transition-[background-color,color,border-color,box-shadow,transform] duration-[160ms] ease-[var(--ease-out)] cursor-pointer ${
                active
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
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
  const label = status ?? 'Pending';
  const s = label.toLowerCase();

  let tone = 'bg-[#FFE600]/40 text-slate-900';
  let dot = 'bg-amber-500';
  if (/reject|declin|inactive|revoked/.test(s)) {
    tone = 'bg-rose-50 text-rose-700';
    dot = 'bg-rose-500';
  } else if (/closed|paused|hidden|dismiss/.test(s)) {
    tone = 'bg-slate-100 text-slate-600';
    dot = 'bg-slate-400';
  } else if (/approv|publish|active|open|visible|action/.test(s)) {
    tone = 'bg-emerald-50 text-emerald-700';
    dot = 'bg-emerald-500';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${tone}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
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
      'bg-[#1E45FB] hover:bg-[#1538D4] text-white',
    gold: 'bg-[#FFE600] hover:bg-[#FFE600]/90 text-slate-900',
    subtle:
      'bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100',
    danger:
      'bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300',
    success:
      'bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
  };

  return (
    <button
      {...btnProps}
      className={`inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-sm font-semibold active:scale-[0.97] disabled:active:scale-100 motion-reduce:active:scale-100 transition-[background-color,color,border-color,box-shadow,transform] duration-[160ms] ease-[var(--ease-out)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
