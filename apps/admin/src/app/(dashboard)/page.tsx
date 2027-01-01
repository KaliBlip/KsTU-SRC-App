'use client';

import { StatusBadge } from '@/components/ui/FormControls';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import { getOverviewMetrics, type OverviewMetrics } from '@/lib/overview-api';
import { Loader2, Plus, Search } from '@/components/icons';
import Link from 'next/link';
import { useEffect, useState } from 'react';

type QueueFilter = 'all' | 'scholarships' | 'claims' | 'announcements';

const EMPTY_METRICS: OverviewMetrics = {
  studentCount: 0,
  publishedAnnouncements: 0,
  pushesToday: 0,
  totalScholarships: 0,
  pendingScholarships: 0,
  totalClaims: 0,
  pendingClaims: 0,
  landmarkCount: 0,
  operations: [],
};

const FILTERS: { id: QueueFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'scholarships', label: 'Scholarships' },
  { id: 'claims', label: 'Claims' },
  { id: 'announcements', label: 'Announcements' },
];

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<OverviewMetrics>(EMPTY_METRICS);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<QueueFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    getOverviewMetrics()
      .then((data) => {
        if (active) {
          setMetrics(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const countFor = (id: QueueFilter) =>
    id === 'all'
      ? metrics.operations.length
      : metrics.operations.filter((i) => i.category === id).length;

  const filteredItems = metrics.operations.filter((item) => {
    if (filter !== 'all' && item.category !== filter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return [item.code, item.title, item.subtitle, item.department].some((v) =>
      v.toLowerCase().includes(q),
    );
  });

  const value = (n: number) => (loading ? '—' : n.toLocaleString());

  const stats = [
    {
      href: '/academics',
      label: 'Students',
      value: value(metrics.studentCount),
      note: 'Registered in the app',
    },
    {
      href: '/announcements',
      label: 'Published announcements',
      value: value(metrics.publishedAnnouncements),
      note: `${metrics.pushesToday} push ${metrics.pushesToday === 1 ? 'alert' : 'alerts'} sent today`,
    },
    {
      href: '/scholarships',
      label: 'Scholarship applications',
      value: value(metrics.totalScholarships),
      note: `${metrics.pendingScholarships} waiting for review`,
    },
    {
      href: '/claims',
      label: 'Insurance claims',
      value: value(metrics.totalClaims),
      note: `${metrics.pendingClaims} waiting for review`,
    },
  ];

  return (
    <div className="space-y-8">
      <TopHeader
        title="Overview"
        rightSlot={
          <Link
            href="/announcements/new"
            className="h-10 px-4 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-sm flex items-center gap-2 active:scale-[0.97] motion-reduce:active:scale-100 transition-[background-color,color,border-color,transform] duration-[160ms] ease-[var(--ease-out)]"
          >
            <Plus className="h-4 w-4" />
            <span>New announcement</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Link key={s.href} href={s.href} className="group">
            <SurfaceCard className="h-full transition-colors group-hover:bg-slate-50">
              <p className="text-sm text-slate-500">{s.label}</p>
              <p className="mt-2 text-3xl font-display text-slate-900 tabular-nums">{s.value}</p>
              <p className="mt-1 text-sm text-slate-500">{loading ? '' : s.note}</p>
            </SurfaceCard>
          </Link>
        ))}
      </div>

      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <h2 className="text-lg font-display text-slate-900 mr-2">Needs attention</h2>
          <div role="tablist" aria-label="Filter queue" className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100 self-start">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                  filter === f.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {f.label}
                <span className="ml-1.5 text-slate-400 tabular-nums">{countFor(f.id)}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full lg:max-w-xs lg:ml-auto">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              aria-label="Search the queue"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)]"
            />
          </div>
        </div>

        <SurfaceCard className="!p-0 overflow-hidden">
          {loading ? (
            <div className="py-16 flex justify-center">
              <Loader2 className="h-6 w-6 text-slate-400 animate-spin" aria-label="Loading" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-base font-semibold text-slate-900">Nothing here</p>
              <p className="text-sm text-slate-500 mt-1">
                New applications, claims and drafts will show up here.
              </p>
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-labelledby="ops-table-caption" className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[680px]">
                <caption id="ops-table-caption" className="sr-only">
                  Items that need attention
                </caption>
                <thead className="text-slate-500 border-b border-slate-100">
                  <tr>
                    <th scope="col" className="py-3.5 px-6 font-medium">Item</th>
                    <th scope="col" className="py-3.5 px-4 font-medium">Department</th>
                    <th scope="col" className="py-3.5 px-4 font-medium">Status</th>
                    <th scope="col" className="py-3.5 px-4 font-medium">Date</th>
                    <th scope="col" className="py-3.5 px-6">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <th scope="row" className="py-4 px-6 font-normal max-w-[420px]">
                        <p className="font-semibold text-slate-900 truncate">{item.title}</p>
                        <p className="mt-1 text-slate-500 truncate">{item.subtitle}</p>
                      </th>
                      <td className="py-4 px-4 text-slate-700">{item.department}</td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap text-slate-500">{item.timestamp}</td>
                      <td className="py-4 px-6 text-right">
                        <Link
                          href={item.href}
                          className="font-semibold text-[#1E45FB] hover:underline"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      </section>
    </div>
  );
}
