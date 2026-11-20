'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import {
  Users,
  Megaphone,
  GraduationCap,
  MapPin,
  ArrowUpRight,
  PlusCircle,
  CheckCircle2,
  Shield,
  Server,
  BellRing,
  Smartphone,
} from 'lucide-react';

export default function DashboardPage() {
  const { profile, user } = useAuth();

  const stats = [
    {
      title: 'Verified Students',
      value: '12,480',
      change: '+140 this week',
      desc: 'Authenticated via Microsoft Entra ID',
      icon: Users,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10 border-sky-500/20',
    },
    {
      title: 'Active Announcements',
      value: '18',
      change: '4 pushed today',
      desc: 'OneSignal Push alerts dispatched',
      icon: Megaphone,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/20',
    },
    {
      title: 'Scholarship & Welfare',
      value: '84',
      change: '26 pending review',
      desc: 'Needy Student Fund & Galamsey claims',
      icon: GraduationCap,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
    },
    {
      title: 'Campus Landmarks',
      value: '42',
      change: 'All locations mapped',
      desc: 'Ashanti Hall & Campus points of interest',
      icon: MapPin,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10 border-purple-500/20',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-stone-900 via-stone-900 to-stone-800 border border-stone-800 p-6 sm:p-8">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-medium mb-3">
            <Shield className="w-3.5 h-3.5" />
            <span>KsTU SRC Executive Administration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-100">
            Welcome, {profile?.full_name || user?.email?.split('@')[0] || 'Executive'}
          </h1>
          <p className="mt-2 text-sm text-stone-400 leading-relaxed">
            Manage official announcements, review welfare and scholarship applications, coordinate campus landmarks,
            and monitor KsTU student body engagements from this unified command center.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/announcements"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-stone-950 transition-colors shadow-sm"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Publish Announcement</span>
            </Link>
            <Link
              href="/scholarships"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors border border-stone-700/60"
            >
              <span>Review Welfare Claims</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 -mt-12 -mr-12 w-96 h-96 rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.title}
              className="bg-stone-900/90 border border-stone-800 rounded-2xl p-5 hover:border-stone-700 transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                  {stat.title}
                </span>
                <div className={`p-2 rounded-xl border ${stat.bg}`}>
                  <Icon className={`w-4 h-4 ${stat.color}`} />
                </div>
              </div>
              <div className="mt-4">
                <span className="text-2xl font-bold text-stone-100">{stat.value}</span>
                <p className="text-xs font-medium text-emerald-400 mt-1">{stat.change}</p>
                <p className="text-[11px] text-stone-500 mt-1">{stat.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Two Column Section: Quick Actions + System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Operations Column (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-stone-100">Executive Portfolios & Workflows</h2>
            <span className="text-xs text-stone-400">2026/2027 Academic Year</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 hover:border-amber-500/30 transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-stone-200">Public Relations Office</h3>
                  <p className="text-xs text-stone-500">Official Releases & Feeds</p>
                </div>
              </div>
              <p className="text-xs text-stone-400 leading-relaxed mb-4">
                Draft and dispatch council press releases with instant push alerts to Android and iOS student devices.
              </p>
              <Link
                href="/announcements"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300"
              >
                <span>Open Announcement Studio</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 hover:border-emerald-500/30 transition-all">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-stone-200">Welfare & Needy Committee</h3>
                  <p className="text-xs text-stone-500">Scholarship Approvals</p>
                </div>
              </div>
              <p className="text-xs text-stone-400 leading-relaxed mb-4">
                Evaluate submitted student claims, verify academic standing, and record executive disbursement decisions.
              </p>
              <Link
                href="/scholarships"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <span>Review Pending Claims</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* System & Architecture Status (1 col) */}
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-stone-800 pb-4">
            <h3 className="text-sm font-bold text-stone-100">Service Infrastructure</h3>
            <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2 py-0.5 rounded-full">
              HEALTHY
            </span>
          </div>

          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-stone-800 text-stone-400 shrink-0">
                <Server className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-stone-200">Supabase Database & Auth</p>
                <p className="text-[11px] text-stone-500">PostgreSQL with Row Level Security</p>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-stone-800 text-stone-400 shrink-0">
                <Smartphone className="w-4 h-4 text-sky-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-stone-200">Microsoft Entra ID (Students)</p>
                <p className="text-[11px] text-stone-500">KsTU Student Single Sign-On</p>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-stone-800 text-stone-400 shrink-0">
                <BellRing className="w-4 h-4 text-amber-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-stone-200">OneSignal Push Dispatcher</p>
                <p className="text-[11px] text-stone-500">Android & iOS Broadcast Channel</p>
              </div>
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            </div>
          </div>

          <div className="pt-4 border-t border-stone-800/80 text-[11px] text-stone-500 leading-relaxed">
            All administrative actions are cryptographically signed and recorded in the audit trail.
          </div>
        </div>
      </div>
    </div>
  );
}
