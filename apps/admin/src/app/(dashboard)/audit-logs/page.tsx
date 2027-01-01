'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getAuditLogs } from '@/lib/governance-api';
import { useAuth } from '@/context/AuthContext';
import type { AuditLogEntry } from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { FormSelect } from '@/components/ui/FormControls';
import {
  Search,
  Loader2,
  X,
} from '@/components/icons';

export default function AuditLogsConsolePage() {
  const { role } = useAuth();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableFilter, setTableFilter] = useState<string>('all');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);
  const diffDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      const data = await getAuditLogs({
        table: tableFilter,
        action: actionFilter,
        query: searchQuery,
      });
      if (active) {
        setLogs(data);
        setLoading(false);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, [tableFilter, actionFilter, searchQuery]);

  const openDiffModal = (entry: AuditLogEntry) => {
    setSelectedLog(entry);
    setTimeout(() => {
      diffDialogRef.current?.showModal();
    }, 0);
  };

  const closeDiffModal = () => {
    diffDialogRef.current?.close();
    setSelectedLog(null);
  };

  if (role !== 'admin') {
    return (
      <div className="space-y-6">
        <TopHeader title="Audit log" />
        <SurfaceCard className="py-16 text-center">
          <p className="text-base font-semibold text-slate-900">Only super admins can view the audit log</p>
        </SurfaceCard>
      </div>
    );
  }

  const AREA: Record<string, string> = {
    announcements: 'an announcement',
    scholarship_applications: 'a scholarship application',
    claims: 'a claim',
    profiles: "someone's role",
  };
  const VERB: Record<string, string> = { INSERT: 'Created', UPDATE: 'Updated', DELETE: 'Deleted' };
  const describe = (e: AuditLogEntry) =>
    e.table_name === 'profiles' && e.action === 'UPDATE'
      ? `Changed ${String((e.new_data as Record<string, unknown> | null)?.name ?? 'someone')}'s role`
      : `${VERB[e.action] ?? e.action} ${AREA[e.table_name] ?? e.table_name}`;
  const formatWhen = (iso: string) =>
    new Date(iso).toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  const show = (v: unknown) =>
    v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);

  const changedFields = (e: AuditLogEntry) => {
    const before = (e.old_data ?? {}) as Record<string, unknown>;
    const after = (e.new_data ?? {}) as Record<string, unknown>;
    return Object.keys({ ...before, ...after }).filter(
      (k) => k !== 'updated_at' && JSON.stringify(before[k]) !== JSON.stringify(after[k]),
    );
  };

  return (
    <div className="space-y-6">
      <TopHeader title="Audit log" />

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="search"
            aria-label="Search the audit log"
            placeholder="Search by person or record"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          <FormSelect
            id="audit-table-filter"
            aria-label="Filter by area"
            value={tableFilter}
            onChange={(e) => setTableFilter(e.target.value)}
          >
            <option value="all">All areas</option>
            <option value="announcements">Announcements</option>
            <option value="scholarship_applications">Scholarships</option>
            <option value="claims">Claims</option>
            <option value="profiles">Roles</option>
          </FormSelect>
          <FormSelect
            id="audit-action-filter"
            aria-label="Filter by action"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <option value="all">Any action</option>
            <option value="INSERT">Created</option>
            <option value="UPDATE">Updated</option>
            <option value="DELETE">Deleted</option>
          </FormSelect>
        </div>
      </div>

      {loading ? (
        <SurfaceCard className="py-16 flex justify-center">
          <Loader2 className="h-6 w-6 text-slate-400 animate-spin" aria-label="Loading" />
        </SurfaceCard>
      ) : logs.length === 0 ? (
        <SurfaceCard className="py-16 text-center">
          <p className="text-base font-semibold text-slate-900">Nothing matches</p>
          <p className="text-sm text-slate-500 mt-1">Try a different search or filter.</p>
        </SurfaceCard>
      ) : (
        <SurfaceCard className="!p-0 overflow-hidden">
          <div tabIndex={0} role="region" aria-labelledby="audit-logs-table-caption" className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[680px]">
              <caption id="audit-logs-table-caption" className="sr-only">
                Audit log
              </caption>
              <thead className="text-slate-500 border-b border-slate-100">
                <tr>
                  <th scope="col" className="py-3.5 px-6 font-medium">What happened</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Who</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">When</th>
                  <th scope="col" className="py-3.5 px-6">
                    <span className="sr-only">Details</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                    <th scope="row" className="py-4 px-6 font-normal">
                      <p className="font-semibold text-slate-900">{describe(entry)}</p>
                    </th>
                    <td className="py-4 px-4">
                      <p className="text-slate-900">{entry.actor_name}</p>
                      {entry.actor_email ? <p className="mt-1 text-slate-500">{entry.actor_email}</p> : null}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap text-slate-500">{formatWhen(entry.created_at)}</td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => openDiffModal(entry)}
                        className="font-semibold text-[#1E45FB] hover:underline cursor-pointer"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      )}

      <dialog
        ref={diffDialogRef}
        aria-labelledby="audit-diff-title"
        onClose={() => setSelectedLog(null)}
        className="max-w-2xl w-[calc(100%-2rem)] m-auto rounded-2xl bg-white text-slate-900 shadow-2xl p-0"
      >
        {selectedLog ? (
          <div className="flex flex-col max-h-[90vh]">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-100">
              <div>
                <h2 id="audit-diff-title" className="text-lg font-display text-slate-900">
                  {describe(selectedLog)}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {selectedLog.actor_name} · {formatWhen(selectedLog.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={closeDiffModal}
                aria-label="Close"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {selectedLog.action === 'UPDATE' ? (
                changedFields(selectedLog).length === 0 ? (
                  <p className="text-sm text-slate-500">No fields changed.</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead className="text-slate-500">
                      <tr>
                        <th scope="col" className="py-2 pr-4 text-left font-medium">Field</th>
                        <th scope="col" className="py-2 pr-4 text-left font-medium">Before</th>
                        <th scope="col" className="py-2 text-left font-medium">After</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {changedFields(selectedLog).map((k) => (
                        <tr key={k} className="align-top">
                          <th scope="row" className="py-2.5 pr-4 text-left font-normal text-slate-500">
                            {k.replace(/_/g, ' ')}
                          </th>
                          <td className="py-2.5 pr-4 text-slate-500 line-through decoration-slate-300 break-words">
                            {show((selectedLog.old_data as Record<string, unknown> | null)?.[k])}
                          </td>
                          <td className="py-2.5 text-slate-900 break-words">
                            {show((selectedLog.new_data as Record<string, unknown> | null)?.[k])}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              ) : (
                <dl className="text-sm divide-y divide-slate-100">
                  {Object.entries(
                    ((selectedLog.action === 'DELETE' ? selectedLog.old_data : selectedLog.new_data) ?? {}) as Record<
                      string,
                      unknown
                    >,
                  ).map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-2.5">
                      <dt className="text-slate-500">{k.replace(/_/g, ' ')}</dt>
                      <dd className="text-slate-900 break-words">{show(v)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
