'use client';

import React, { useState, useEffect, useRef } from 'react';
import { getAuditLogs } from '@/lib/governance-api';
import { useAuth } from '@/context/AuthContext';
import type { AuditLogEntry } from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { Sparkline } from '@/components/ui/Sparkline';
import { FormSelect, PillButton } from '@/components/ui/FormControls';
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import {
  FileCheck2,
  Search,
  ShieldAlert,
  Eye,
  Loader2,
  X,
  Lock,
} from 'lucide-react';

export default function AuditLogsConsolePage() {
  const { role } = useAuth();
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableFilter, setTableFilter] = useState<string>('all');
  const [actionFilter, setActionFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useViewMode('audit_logs', 'table');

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
        <TopHeader
          title="Security Audit Logs"
          subtitle="Restricted strictly to Super Administrators (role = 'admin')."
        />
        <SurfaceCard className="p-8 text-center space-y-3">
          <ShieldAlert className="h-8 w-8 text-rose-500 mx-auto" />
          <h2 className="text-lg font-display text-slate-900 dark:text-white">
            Super Administrator Clearance Required
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Reading append-only security audit trails from{' '}
            <code className="font-mono">public.audit_logs</code> is gated by Postgres RLS policy{' '}
            <code className="font-mono">admin_read_audit_logs</code> (`public.is_admin()`).
          </p>
        </SurfaceCard>
      </div>
    );
  }

  const updateCount = logs.filter((l) => l.action === 'UPDATE').length;
  const insertCount = logs.filter((l) => l.action === 'INSERT').length;
  const roleChangesCount = logs.filter((l) => l.table_name === 'profiles').length;

  return (
    <div className="space-y-6">
      <TopHeader
        title="Security Audit Logs"
        badge="Append-Only Trigger Enclave"
        subtitle="Tamper-proof PostgreSQL AFTER triggers recording every announcement publication, scholarship/claim decision, and executive role elevation."
        rightSlot={
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/50 border border-[#1E45FB]/25 text-xs font-mono font-semibold text-[#1E45FB] dark:text-blue-400">
            <Lock className="h-3.5 w-3.5 text-[#00E96E]" />
            <span>IMMUTABLE LEDGER</span>
          </div>
        }
      />

      {/* 4-Column Divided KPI Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Recorded Audit Events
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400">
              PostgreSQL Trigger
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {logs.length}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                record_audit_log()
              </span>
            </div>
            <Sparkline data={[14, 18, 22, 25, 29, 34, 38, 42]} color="#00E96E" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Review &amp; Status Updates
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400">
              UPDATE Ops
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {updateCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Scholarships &amp; Claims
              </span>
            </div>
            <Sparkline data={[6, 8, 10, 12, 15, 17, 19, 21]} color="#1E45FB" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              New Publications
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              INSERT Ops
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {insertCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Announcements &amp; Invites
              </span>
            </div>
            <Sparkline data={[3, 4, 5, 6, 8, 9, 10, 12]} color="#00E96E" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Privilege &amp; Role Changes
            </span>
            <span className="text-[10px] font-semibold bg-[#FFE600] text-slate-900 px-1.5 py-0.2 rounded">
              MONITORED
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {roleChangesCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                audit_profile_roles trigger
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Logs Conceptzilla Table Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Search audit logs by actor, table, record ID, or JSON payload"
              placeholder="Search by executive actor, table, record ID, or JSON payload..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8.5 pl-9 pr-3 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FormSelect
              id="audit-table-filter"
              aria-label="Filter by Database Table"
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
            >
              <option value="all">All Audited Tables</option>
              <option value="announcements">announcements</option>
              <option value="scholarship_applications">scholarship_applications</option>
              <option value="claims">claims</option>
              <option value="profiles">profiles (roles)</option>
            </FormSelect>

            <FormSelect
              id="audit-action-filter"
              aria-label="Filter by SQL Operation"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            >
              <option value="all">All Operations</option>
              <option value="INSERT">INSERT</option>
              <option value="UPDATE">UPDATE</option>
              <option value="DELETE">DELETE</option>
            </FormSelect>

            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center">
            <Loader2 className="h-7 w-7 text-[#1E45FB] animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-400">Loading append-only audit trail...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-14 text-center space-y-2">
            <FileCheck2 className="h-7 w-7 text-slate-400 mx-auto" />
            <h3 className="text-base font-display text-slate-900 dark:text-white">
              No Matching Audit Entries
            </h3>
            <p className="text-xs text-slate-500">
              No audit log rows match your current filter selection.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {logs.map((log) => (
              <article
                key={log.id}
                className="data-card rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAFBFB] dark:bg-slate-900/70 p-4 flex flex-col justify-between gap-3 hover:border-[#1E45FB]/40 transition-colors"
              >
                <header className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] ${
                        log.action === 'INSERT'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                          : log.action === 'DELETE'
                            ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'
                            : 'bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400'
                      }`}
                    >
                      {log.action}
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      {log.created_at.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-display text-slate-900 dark:text-white">
                      {log.actor_name}
                    </h3>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {log.actor_email}
                    </p>
                  </div>
                </header>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2.5 flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="text-slate-700 dark:text-slate-200 font-semibold">
                    public.{log.table_name}
                  </span>
                  <span className="text-slate-400 truncate max-w-[120px]">
                    id:{log.record_id}
                  </span>
                </div>

                <footer className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Immutable Entry #{log.id}
                  </span>
                  <PillButton
                    type="button"
                    variant="primary"
                    onClick={() => openDiffModal(log)}
                    className="py-1.5 px-3 text-[11px]"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Inspect Diff</span>
                  </PillButton>
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="audit-logs-table-caption"
            className="overflow-x-auto max-w-full"
          >
            <table className="w-full text-left text-xs min-w-[780px]">
              <caption id="audit-logs-table-caption" className="sr-only">
                KsTU SRC Append-Only Security Audit Logs
              </caption>
              <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 z-10">
                <tr>
                  <th scope="col" className="py-3 px-4">
                    Event ID &amp; Timestamp
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Authenticated Actor (auth.uid)
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Operation
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Target Table &amp; Record
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    JSON Diff
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                {logs.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <th scope="row" className="py-3.5 px-4 font-normal whitespace-nowrap">
                      <span className="font-mono font-bold text-slate-900 dark:text-white block">
                        #{entry.id}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 block">
                        {new Date(entry.created_at).toLocaleString()}
                      </span>
                    </th>

                    <td className="py-3.5 px-3">
                      <span className="font-semibold text-slate-900 dark:text-white block">
                        {entry.actor_name}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 block">
                        {entry.actor_email}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] uppercase ${
                          entry.action === 'INSERT'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : entry.action === 'DELETE'
                              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                              : 'bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 border border-[#1E45FB]/30'
                        }`}
                      >
                        {entry.action}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 font-mono">
                      <span className="font-bold text-slate-900 dark:text-white">
                        public.{entry.table_name}
                      </span>
                      <span className="text-[11px] text-slate-400 block">
                        record_id: {entry.record_id}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <PillButton
                        type="button"
                        variant="subtle"
                        onClick={() => openDiffModal(entry)}
                        className="py-1 px-2.5 text-[11px]"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#1E45FB]" />
                        <span>Inspect JSON Diff</span>
                      </PillButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* NATIVE <dialog> SIDE-BY-SIDE JSON DIFF INSPECTOR */}
      <dialog
        ref={diffDialogRef}
        aria-labelledby="audit-diff-title"
        onClose={() => setSelectedLog(null)}
        className="max-w-3xl w-full m-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-0"
      >
        {selectedLog ? (
          <div>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
              <div>
                <span className="text-[11px] font-mono text-slate-400 block">
                  AUDIT EVENT #{selectedLog.id} • {selectedLog.action} ON public.
                  {selectedLog.table_name}
                </span>
                <h2
                  id="audit-diff-title"
                  className="text-lg font-display text-slate-900 dark:text-white"
                >
                  Actor: {selectedLog.actor_name} ({selectedLog.actor_email})
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDiffModal}
                aria-label="Close audit diff dialog"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[75vh] overflow-y-auto">
              <SurfaceCard subtle className="space-y-2">
                <span className="text-[10px] font-mono font-bold uppercase text-rose-600 dark:text-rose-400 block">
                  OLD_DATA (Before Trigger)
                </span>
                <pre className="text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {selectedLog.old_data
                    ? JSON.stringify(selectedLog.old_data, null, 2)
                    : 'null (New Row Inserted)'}
                </pre>
              </SurfaceCard>

              <SurfaceCard subtle className="space-y-2">
                <span className="text-[10px] font-mono font-bold uppercase text-[#00E96E] block">
                  NEW_DATA (After Trigger)
                </span>
                <pre className="text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
                  {selectedLog.new_data
                    ? JSON.stringify(selectedLog.new_data, null, 2)
                    : 'null (Row Deleted)'}
                </pre>
              </SurfaceCard>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <PillButton type="button" variant="subtle" onClick={closeDiffModal}>
                Close Inspector
              </PillButton>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
