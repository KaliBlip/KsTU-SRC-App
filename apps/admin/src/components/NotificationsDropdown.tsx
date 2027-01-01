'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  getLiveNotifications,
  type LiveNotificationItem,
} from '@/lib/overview-api';
import {
  Bell,
  AlertTriangle,
  ShieldCheck,
  GraduationCap,
  Info,
  X,
} from '@/components/icons';

export type ExecutiveNotification = LiveNotificationItem;

export const NotificationsDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<ExecutiveNotification[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    getLiveNotifications()
      .then((items) => {
        if (active) setNotifications(items);
      })
      .catch(() => {
        // leave empty on transient offline state
      });
    return () => {
      active = false;
    };
  }, []);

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
        className="relative h-10 w-10 flex items-center justify-center rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1E45FB] px-1 text-[11px] font-bold text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>

      <div
        inert={!isOpen || undefined}
        className={`absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white shadow-xl ring-1 ring-slate-200/70 z-50 overflow-hidden origin-top-right transition-[opacity,transform,visibility] duration-[160ms] ease-[var(--ease-out)] ${
          isOpen
            ? 'opacity-100 scale-100 visible'
            : 'opacity-0 scale-[0.96] pointer-events-none invisible'
        }`}
      >
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">Notifications</span>
              {unreadCount > 0 ? (
                <span className="text-sm text-slate-500">{unreadCount} new</span>
              ) : null}
            </div>

            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-sm font-semibold text-[#1E45FB] hover:underline cursor-pointer"
              >
                Mark all read
              </button>
            ) : null}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                You’re all caught up.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer group ${ notif.read ? 'bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50' : 'bg-[#EEF2FF]/60 dark:bg-blue-950/20 hover:bg-[#EEF2FF] dark:hover:bg-blue-950/40' }`}
                >
                  <span className="inline-flex shrink-0">{getIcon(notif.type)}</span>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <h4
                        className={`text-sm truncate ${ notif.read ? 'font-medium text-slate-800 dark:text-slate-300' : 'font-bold text-slate-900 dark:text-white' }`}
                      >
                        {notif.title}
                      </h4>
                      <span className="text-xs text-slate-500 whitespace-nowrap">
                        {notif.time}
                      </span>
                    </div>

                    <p className="text-sm text-slate-600 leading-snug">
                      {notif.message}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => clearNotification(notif.id, e)}
                    className="opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 focus-visible:opacity-100 text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 transition-opacity duration-150 p-0.5 cursor-pointer"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
    </div>
  );
};

export default NotificationsDropdown;
