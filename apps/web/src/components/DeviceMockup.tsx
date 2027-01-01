import React from 'react';
import { ImageIcon } from '@/components/icons';

export interface DeviceFrameProps {
  /** Path to screenshot in /public/screenshots/... (e.g. "/screenshots/home.png") */
  src?: string;
  /** Accessible description for the screenshot */
  alt: string;
  /** Short label shown in the placeholder screen until a screenshot is added */
  screenLabel: string;
  /** Suggested filename shown subtly in the placeholder */
  slotHint?: string;
  /** Optional accent tint for the placeholder header */
  accentClassName?: string;
  /** Optional custom placeholder preview content */
  placeholder?: React.ReactNode;
  /** Frame finish */
  finish?: 'midnight' | 'titanium';
  /** Crop the bottom half of the device for bento showcase cards */
  cropped?: boolean;
  className?: string;
}

function PlaceholderScreen({
  screenLabel,
  slotHint,
  accentClassName = 'bg-[#EEF2FF] text-[#1E45FB]',
  children,
}: {
  screenLabel: string;
  slotHint?: string;
  accentClassName?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="w-full h-full bg-[#F8F9FA] flex flex-col justify-between p-4 pt-11 select-none">
      {/* Top minimal app bar placeholder */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-medium ${accentClassName}`}>
            {screenLabel}
          </span>
          <span className="h-6 w-6 rounded-full bg-slate-200/80" />
        </div>

        {children ? (
          children
        ) : (
          <div className="space-y-2.5 pt-2">
            <div className="rounded-xl bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)] space-y-2">
              <div className="h-2.5 w-20 rounded-full bg-slate-200" />
              <div className="h-3 w-full rounded-full bg-slate-900/10" />
              <div className="h-2.5 w-4/5 rounded-full bg-slate-200/80" />
            </div>
            <div className="rounded-xl bg-white p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05)] space-y-2">
              <div className="h-2.5 w-16 rounded-full bg-slate-200" />
              <div className="h-3 w-11/12 rounded-full bg-slate-900/10" />
            </div>
          </div>
        )}
      </div>

      {/* Bottom screenshot drop hint */}
      <div className="mt-4 rounded-xl border border-dashed border-slate-300/90 bg-white/80 px-3 py-2.5 flex items-center justify-center gap-2 text-[11px] font-mono text-slate-400">
        <ImageIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="truncate">{slotHint || `${screenLabel} screenshot`}</span>
      </div>
    </div>
  );
}

/**
 * Realistic iPhone 16 Pro CSS/SVG device frame with Dynamic Island and side buttons.
 * Drop a real screenshot into `src` (e.g. `/screenshots/home.png`) to replace the placeholder.
 */
export function IphoneFrame({
  src,
  alt,
  screenLabel,
  slotHint,
  accentClassName,
  placeholder,
  finish = 'midnight',
  cropped = false,
  className = '',
}: DeviceFrameProps) {
  const bezelColor =
    finish === 'titanium'
      ? 'bg-gradient-to-b from-slate-300 via-slate-200 to-slate-300 p-[3px]'
      : 'bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 p-[3px]';

  const buttonColor = finish === 'titanium' ? 'bg-slate-300' : 'bg-slate-700';

  return (
    <div
      className={`relative mx-auto w-full max-w-[270px] ${className}`}
      aria-label={alt}
    >
      {/* Left hardware buttons (Action + Volume) */}
      <span
        aria-hidden="true"
        className={`absolute -left-[3px] top-[76px] h-6 w-[3px] rounded-l-sm ${buttonColor}`}
      />
      <span
        aria-hidden="true"
        className={`absolute -left-[3px] top-[116px] h-11 w-[3px] rounded-l-sm ${buttonColor}`}
      />
      <span
        aria-hidden="true"
        className={`absolute -left-[3px] top-[168px] h-11 w-[3px] rounded-l-sm ${buttonColor}`}
      />
      {/* Right hardware button (Power) */}
      <span
        aria-hidden="true"
        className={`absolute -right-[3px] top-[134px] h-14 w-[3px] rounded-r-sm ${buttonColor}`}
      />

      {/* Outer metallic frame */}
      <div
        className={`${bezelColor} ${
          cropped ? 'rounded-t-[44px] pb-0' : 'rounded-[44px]'
        } shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22),0_4px_12px_rgba(15,23,42,0.08)]`}
      >
        {/* Inner black glass bezel */}
        <div
          className={`relative bg-slate-950 p-[9px] ${
            cropped ? 'rounded-t-[41px] pb-0' : 'rounded-[41px]'
          }`}
        >
          {/* Screen viewport */}
          <div
            className={`relative overflow-hidden bg-[#F8F9FA] ${
              cropped
                ? 'rounded-t-[33px] aspect-[9/11.5]'
                : 'rounded-[33px] aspect-[9/19.2]'
            }`}
          >
            {/* Dynamic Island */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 h-[22px] w-[78px] rounded-full bg-slate-950 flex items-center justify-end pr-2"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-slate-800 ring-1 ring-slate-700/70" />
            </div>

            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={src}
                alt={alt}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <PlaceholderScreen
                screenLabel={screenLabel}
                slotHint={slotHint}
                accentClassName={accentClassName}
              >
                {placeholder}
              </PlaceholderScreen>
            )}

            {/* Home indicator (only on full frames) */}
            {!cropped && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 z-20 h-1 w-24 rounded-full bg-slate-900/20"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Clean modern Android (Pixel-style) device frame with subtle punch-hole camera.
 */
export function AndroidFrame({
  src,
  alt,
  screenLabel,
  slotHint,
  accentClassName,
  placeholder,
  cropped = false,
  className = '',
}: Omit<DeviceFrameProps, 'finish'>) {
  return (
    <div
      className={`relative mx-auto w-full max-w-[264px] ${className}`}
      aria-label={alt}
    >
      {/* Right hardware buttons */}
      <span
        aria-hidden="true"
        className="absolute -right-[3px] top-[98px] h-9 w-[3px] rounded-r-sm bg-slate-600"
      />
      <span
        aria-hidden="true"
        className="absolute -right-[3px] top-[148px] h-14 w-[3px] rounded-r-sm bg-slate-600"
      />

      <div
        className={`bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 p-[3px] ${
          cropped ? 'rounded-t-[34px] pb-0' : 'rounded-[34px]'
        } shadow-[0_24px_60px_-15px_rgba(15,23,42,0.2),0_4px_12px_rgba(15,23,42,0.08)]`}
      >
        <div
          className={`relative bg-slate-950 p-[8px] ${
            cropped ? 'rounded-t-[31px] pb-0' : 'rounded-[31px]'
          }`}
        >
          <div
            className={`relative overflow-hidden bg-[#F8F9FA] ${
              cropped
                ? 'rounded-t-[24px] aspect-[9/11.5]'
                : 'rounded-[24px] aspect-[9/19.2]'
            }`}
          >
            {/* Punch-hole camera */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 h-3 w-3 rounded-full bg-slate-950 ring-1 ring-slate-800"
            />

            {src ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={src}
                alt={alt}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <PlaceholderScreen
                screenLabel={screenLabel}
                slotHint={slotHint}
                accentClassName={accentClassName}
              >
                {placeholder}
              </PlaceholderScreen>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
