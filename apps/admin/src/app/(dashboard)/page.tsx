'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Sparkline, SegmentedProgressMeter } from '@/components/ui/Sparkline';
import { StatusBadge } from '@/components/ui/FormControls';
import {
  TrendingUp,
  Megaphone,
  GraduationCap,
  HeartHandshake,
  Activity,
  Search,
  List,
  LayoutGrid,
  ArrowUpRight,
  PlusCircle,
  BellRing,
  CheckCircle2,
  MapPin,
} from 'lucide-react';

type QueueFilter = 'all' | 'scholarships' | 'claims' | 'announcements';

interface OperationalItem {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  category: 'scholarships' | 'claims' | 'announcements';
  department: string;
  completionPercent: number;
  status: string;
  href: string;
  timestamp: string;
}

const LIVE_OPERATIONS: OperationalItem[] = [
  {
    id: 'op-1',
    code: 'SCH-401',
    title: 'Kwame Mensah Boateng — SRC Needy Scholarship',
    subtitle: 'Index: 0523410082 • 3 Private Documents Attached',
    category: 'scholarships',
    department: 'Computer Science (BTech AI)',
    completionPercent: 100,
    status: 'Pending',
    href: '/scholarships',
    timestamp: '10m ago',
  },
  {
    id: 'op-2',
    code: 'CLM-701',
    title: 'Yaw Asante Frimpong — SIC Life Group Funeral Claim',
    subtitle: 'Deceased: Emmanuel Asante Frimpong (Father) • KATH Certificate',
    category: 'claims',
    department: 'Mechanical Engineering (Level 300)',
    completionPercent: 100,
    status: 'Pending',
    href: '/claims',
    timestamp: '28m ago',
  },
  {
    id: 'op-3',
    code: 'ANN-1128',
    title: 'End of Semester Examination Timetable & Verification Protocol',
    subtitle: 'Notice Board • OneSignal Push Broadcasted to All Students',
    category: 'announcements',
    department: 'Academic Affairs & Public Relations',
    completionPercent: 95,
    status: 'Published',
    href: '/announcements',
    timestamp: '1h ago',
  },
  {
    id: 'op-4',
    code: 'SCH-402',
    title: 'Abena Serwaa Osei — SRC Needy Scholarship',
    subtitle: 'Index: 0522190341 • Approved by SRC Welfare Chairperson',
    category: 'scholarships',
    department: 'Accountancy & Accounting Info Systems',
    completionPercent: 100,
    status: 'Approved',
    href: '/scholarships',
    timestamp: '3h ago',
  },
  {
    id: 'op-5',
    code: 'CLM-702',
    title: 'Priscilla Adjei-Mensah — SIC Life Insurance Claim',
    subtitle: 'Deceased: Comfort Adjei (Mother) • Suntreso Govt Hospital',
    category: 'claims',
    department: 'Hospitality Management (Level 200)',
    completionPercent: 100,
    status: 'Approved',
    href: '/claims',
    timestamp: '5h ago',
  },
];

export default function DashboardPage() {
  const [activeTabFilter, setActiveTabFilter] = useState<QueueFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const filteredItems = LIVE_OPERATIONS.filter((item) => {
    if (activeTabFilter !== 'all' && item.category !== activeTabFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.code.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* 1. Header & Quick Actions (Conceptzilla Style) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-display text-slate-900 dark:text-white tracking-tight">
              Executive Operations Overview
            </h1>
            <span className="px-2 py-0.5 rounded-full text-xs font-mono font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-2xs">
              12,480 Live
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Real-time monitoring of student announcements, OneSignal push broadcasts, needy
            scholarships, and SIC Life insurance claims.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/scholarships"
            className="px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs border border-slate-200 dark:border-slate-800 shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <GraduationCap className="h-4 w-4 text-slate-400" />
            <span>Review Welfare Queue</span>
          </Link>

          <Link
            href="/announcements/editor"
            className="px-3.5 py-2 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-xs shadow-xs flex items-center gap-2 transition-all cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Publish Communiqué</span>
          </Link>
        </div>
      </div>

      {/* 2. Top Inline KPI Metrics Strip with Neon Green Sparklines (Conceptzilla Style) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
        {/* Metric 1: Verified Students */}
        <Link
          href="/academics"
          className="p-3 sm:px-4 sm:py-1 cursor-pointer group hover:bg-slate-50/50 dark:hover:bg-slate-800/20 rounded-lg transition-colors block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Verified Student Body
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400 flex items-center gap-0.5">
              <TrendingUp className="h-3 w-3" /> +14.2%
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                12,480
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Microsoft Entra @kstu.edu.gh
              </span>
            </div>
            <Sparkline data={[24, 28, 26, 32, 35, 31, 38, 42]} color="#00E96E" />
          </div>
        </Link>

        {/* Metric 2: Active Announcements & Push */}
        <Link
          href="/announcements"
          className="p-3 sm:px-4 sm:py-1 cursor-pointer group hover:bg-slate-50/50 dark:hover:bg-slate-800/20 rounded-lg transition-colors block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Published Notices &amp; News
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400">
              99.4% Push Delivery
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                18
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                4 OneSignal alerts today
              </span>
            </div>
            <Sparkline data={[10, 12, 11, 14, 15, 16, 17, 18]} color="#00E96E" />
          </div>
        </Link>

        {/* Metric 3: Scholarship Applications */}
        <Link
          href="/scholarships"
          className="p-3 sm:px-4 sm:py-1 cursor-pointer group hover:bg-slate-50/50 dark:hover:bg-slate-800/20 rounded-lg transition-colors block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Scholarship Queue
            </span>
            <span className="text-[10px] font-semibold bg-[#FFE600] text-slate-900 px-1.5 py-0.2 rounded-full border border-[#FFE600]/80">
              26 pending
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                84
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                SRC Needy Student Fund
              </span>
            </div>
            <Sparkline data={[42, 48, 55, 61, 68, 74, 79, 84]} color="#1E45FB" />
          </div>
        </Link>

        {/* Metric 4: SIC Life Insurance Claims */}
        <Link
          href="/claims"
          className="p-3 sm:px-4 sm:py-1 cursor-pointer group hover:bg-slate-50/50 dark:hover:bg-slate-800/20 rounded-lg transition-colors block"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              SIC Life Insurance Claims
            </span>
            <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950 px-1.5 py-0.2 rounded-full border border-rose-200 dark:border-rose-800">
              9 awaiting review
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                31
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Group Funeral &amp; Medical
              </span>
            </div>
            <Sparkline data={[12, 15, 18, 20, 23, 25, 29, 31]} color="#00E96E" />
          </div>
        </Link>
      </div>

      {/* Segmented Pill Tab Bar for Active Executive Queue */}
      <div className="w-full overflow-x-auto no-scrollbar py-1">
        <div
          role="tablist"
          aria-label="Executive operations filters"
          className="inline-flex items-center p-1 sm:p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs gap-1 min-w-max"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTabFilter === 'all'}
            onClick={() => setActiveTabFilter('all')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTabFilter === 'all'
                ? 'bg-[#1E45FB] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
            }`}
          >
            <Activity
              className={`h-3.5 w-3.5 ${
                activeTabFilter === 'all' ? 'text-white' : 'text-[#00E96E]'
              }`}
            />
            <span>All Executive Queues</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                activeTabFilter === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {LIVE_OPERATIONS.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTabFilter === 'scholarships'}
            onClick={() => setActiveTabFilter('scholarships')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTabFilter === 'scholarships'
                ? 'bg-[#1E45FB] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
            }`}
          >
            <GraduationCap
              className={`h-3.5 w-3.5 ${
                activeTabFilter === 'scholarships' ? 'text-[#FFE600]' : 'text-amber-500'
              }`}
            />
            <span>Scholarship Queue</span>
            <span
              className={`h-4 px-1.5 rounded-full text-[10px] font-mono font-bold flex items-center justify-center ${
                activeTabFilter === 'scholarships'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#FFE600] text-slate-900'
              }`}
            >
              {LIVE_OPERATIONS.filter((i) => i.category === 'scholarships').length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTabFilter === 'claims'}
            onClick={() => setActiveTabFilter('claims')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTabFilter === 'claims'
                ? 'bg-[#1E45FB] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
            }`}
          >
            <HeartHandshake
              className={`h-3.5 w-3.5 ${
                activeTabFilter === 'claims' ? 'text-white' : 'text-rose-500'
              }`}
            />
            <span>SIC Life Insurance Claims</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTabFilter === 'announcements'}
            onClick={() => setActiveTabFilter('announcements')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTabFilter === 'announcements'
                ? 'bg-[#1E45FB] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
            }`}
          >
            <Megaphone
              className={`h-3.5 w-3.5 ${
                activeTabFilter === 'announcements' ? 'text-white' : 'text-[#1E45FB]'
              }`}
            />
            <span>Notice Broadcasts</span>
          </button>
        </div>
      </div>

      {/* 3. Operational Queue Table Card (Conceptzilla Style) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        {/* Toolbar: Search & View Actions */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by dossier code, student name, department, or notice..."
              className="w-full h-8.5 pl-9 pr-3 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] transition-all"
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
            <div className="h-8.5 flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`h-7.5 w-7.5 flex items-center justify-center rounded-md cursor-pointer transition-all ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Table view"
                aria-label="Table view"
                aria-pressed={viewMode === 'table'}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`h-7.5 w-7.5 flex items-center justify-center rounded-md cursor-pointer transition-all ${
                  viewMode === 'grid'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
                title="Grid/Card view"
                aria-label="Grid/Card view"
                aria-pressed={viewMode === 'grid'}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>

            <Link
              href="/scholarships"
              className="h-8.5 px-3 text-xs font-semibold bg-[#EEF2FF] text-[#1E45FB] dark:bg-blue-950/40 dark:text-blue-300 border border-[#1E45FB]/25 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Scholarships Console</span>
            </Link>

            <Link
              href="/claims"
              className="h-8.5 px-3 text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <HeartHandshake className="h-3.5 w-3.5 text-rose-500" />
              <span>Claims Console</span>
            </Link>
          </div>
        </div>

        {viewMode === 'table' ? (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="ops-table-caption"
            className="overflow-x-auto"
          >
            <table className="w-full text-left text-xs min-w-[760px]">
              <caption id="ops-table-caption" className="sr-only">
                Live KsTU SRC Executive Operations Queue
              </caption>
              <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th scope="col" className="py-3 px-4">
                    Dossier / Item
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Department / Portfolio
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Verification Score
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Timestamp
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Status
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <th scope="row" className="py-3.5 px-4 font-normal">
                      <div className="flex items-center gap-2.5">
                        <div className="h-7 w-7 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/60 border border-[#1E45FB]/25 flex items-center justify-center text-[#1E45FB] dark:text-blue-400 font-mono font-bold text-[10px] shrink-0">
                          {item.code.slice(0, 3)}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white block truncate max-w-md">
                            {item.title}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 block">
                            {item.code} • {item.subtitle}
                          </span>
                        </div>
                      </div>
                    </th>

                    <td className="py-3.5 px-3">
                      <span className="font-medium text-slate-800 dark:text-slate-200 block">
                        {item.department}
                      </span>
                    </td>

                    <td className="py-3.5 px-3">
                      <SegmentedProgressMeter percent={item.completionPercent} />
                    </td>

                    <td className="py-3.5 px-3 font-mono text-[11px] text-slate-400">
                      {item.timestamp}
                    </td>

                    <td className="py-3.5 px-3">
                      <StatusBadge status={item.status} />
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={item.href}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-[#1E45FB] hover:text-white text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        <span>Open</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-blue-950 text-[#1E45FB] dark:text-blue-400 border border-[#1E45FB]/25">
                      {item.code}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>
                  <h3 className="text-sm font-display text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                </div>

                <div className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
                  <SegmentedProgressMeter percent={item.completionPercent} />
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E45FB] dark:text-blue-400 hover:underline"
                  >
                    <span>Inspect</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Secondary Infrastructure & Module Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BellRing className="h-4 w-4 text-[#1E45FB]" />
              OneSignal &amp; R2 Media Pipeline
            </span>
            <span className="h-2 w-2 rounded-full bg-[#00E96E]" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Client-side HTML5 &lt;canvas&gt; resizes posters to &lt;300 KB WebP thumbnails for instant
            WhatsApp OG link cards and mobile caching.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#00E96E]" />
              Private Signed URL Enclave
            </span>
            <span className="text-[10px] font-mono text-[#1E45FB] dark:text-blue-400 font-semibold">
              120s TTL
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Student transcripts, HOD-endorsed forms, and medical certificates are stored in private
            buckets accessible only via 120-second signed tokens.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#1E45FB]" />
              Main &amp; Adako Campus Directory
            </span>
            <span className="text-[10px] font-mono bg-[#CDF22B]/25 text-slate-900 dark:text-[#CDF22B] px-1.5 py-0.5 rounded font-bold">
              42 MAPPED
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Interactive GPS landmarks and nested room directories across Ashanti Hall, faculty
            blocks, and Adako Jachie Campus.
          </p>
        </div>
      </div>
    </div>
  );
}
