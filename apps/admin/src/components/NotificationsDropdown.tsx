'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  ShieldCheck,
  GraduationCap,
  Info,
  X,
} from 'lucide-react';

export interface ExecutiveNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'alert' | 'info' | 'success' | 'warning';
  read: boolean;
}

const INITIAL_NOTIFICATIONS: ExecutiveNotification[] = [
  {
    id: 'notif_1',
    title: '26 Needy Scholarship Applications Pending',
    message: 'Students from FAST and Engineering have uploaded signed HOD forms awaiting committee review.',
    time: '8m ago',
    type: 'warning',
    read: false,
  },
  {
    id: 'notif_2',
    title: 'OneSignal Push Broadcast Delivered',
    message: 'Exam Verification Protocol notice delivered to 12,480 verified student devices.',
    time: '24m ago',
    type: 'success',
    read: false,
  },
  {
    id: 'notif_3',
    title: 'New SIC Life Insurance Claim Filed',
    message: 'Level 300 Automotive Engineering student uploaded KATH medical certificate and burial permit.',
    time: '1h ago',
    type: 'info',
    read: false,
  },
  {
    id: 'notif_4',
    title: 'Supabase RLS & Audit Enclave Verified',
    message: 'Append-only audit triggers and 120-second private storage signed URLs active.',
    time: '3h ago',
    type: 'alert',
    read: true,
  },
];

export const NotificationsDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] =
    useState<ExecutiveNotification[]>(INITIAL_NOTIFICATIONS);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
    );
  };

  const clearNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const getIcon = (type: ExecutiveNotification['type']) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />;
      case 'success':
        return <ShieldCheck className="h-4 w-4 text-[#00E96E] shrink-0 mt-0.5" />;
      case 'info':
        return <GraduationCap className="h-4 w-4 text-[#1E45FB] shrink-0 mt-0.5" />;
      case 'alert':
        return <Info className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label="View notifications"
        className="relative h-8.5 w-8.5 sm:h-9 sm:w-9 flex items-center justify-center rounded-lg border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-all cursor-pointer shadow-2xs group shrink-0"
      >
        <Bell className="h-4 w-4 transition-transform group-hover:scale-110 group-hover:rotate-6" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1E45FB] px-1 text-[10px] font-bold font-mono text-white shadow-xs">
            {unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tracking-tight text-slate-900 dark:text-white">
                Executive Alerts
              </span>
              {unreadCount > 0 ? (
                <span className="text-[10px] font-mono font-semibold bg-[#FFE600] text-slate-900 px-1.5 py-0.2 rounded border border-[#FFE600]/80">
                  {unreadCount} new
                </span>
              ) : null}
            </div>

            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[11px] font-medium text-[#1E45FB] dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="h-3 w-3" />
                <span>Mark all read</span>
              </button>
            ) : null}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No active executive notifications.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer group ${
                    notif.read
                      ? 'bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      : 'bg-[#EEF2FF]/60 dark:bg-blue-950/20 hover:bg-[#EEF2FF] dark:hover:bg-blue-950/40'
                  }`}
                >
                  <span className="inline-flex shrink-0">{getIcon(notif.type)}</span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <h4
                        className={`text-xs truncate ${
                          notif.read
                            ? 'font-medium text-slate-800 dark:text-slate-300'
                            : 'font-bold text-slate-900 dark:text-white'
                        }`}
                      >
                        {notif.title}
                      </h4>
                      <span className="text-[10px] font-mono text-slate-400 whitespace-nowrap">
                        {notif.time}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                      {notif.message}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => clearNotification(notif.id, e)}
                    className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-opacity p-0.5 cursor-pointer"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 text-center">
            <span className="text-[10px] font-mono text-slate-400">
              KsTU SRC Real-Time Operations Telemetry
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default NotificationsDropdown;
