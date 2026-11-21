import { supabase } from './supabase';
import { ANNOUNCEMENT_CATEGORIES } from '@kstu-src/shared';

export interface OperationalItem {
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
  createdAtMs: number;
}

export interface OverviewMetrics {
  studentCount: number;
  publishedAnnouncements: number;
  pushesToday: number;
  totalScholarships: number;
  pendingScholarships: number;
  totalClaims: number;
  pendingClaims: number;
  landmarkCount: number;
  operations: OperationalItem[];
}

export interface LiveNotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'alert' | 'info' | 'success' | 'warning';
  read: boolean;
}

function formatRelativeTime(isoDate?: string | null): string {
  if (!isoDate) return 'recently';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return 'just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatStatusLabel(raw?: string | number | null): string {
  if (raw === 1 || raw === 'published') return 'Published';
  if (raw === 0 || raw === 'draft') return 'Draft';
  const s = String(raw || 'pending').toLowerCase();
  if (s === 'approved') return 'Approved';
  if (s === 'rejected') return 'Rejected';
  return 'Pending';
}

export async function getShellCounts(): Promise<{
  studentCount: number;
  pendingScholarships: number;
  pendingClaims: number;
}> {
  const [students, scholarships, claims] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supabase
      .from('scholarship_applications')
      .select('id', { count: 'exact', head: true })
      .eq('application_status', 'pending'),
    supabase
      .from('claims')
      .select('id', { count: 'exact', head: true })
      .eq('application_status', 'pending'),
  ]);
  return {
    studentCount: students.count ?? 0,
    pendingScholarships: scholarships.count ?? 0,
    pendingClaims: claims.count ?? 0,
  };
}

export async function getOverviewMetrics(): Promise<OverviewMetrics> {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfTodayIso = startOfToday.toISOString();

  const [
    studentsRes,
    announcementsCountRes,
    pushesTodayRes,
    scholarshipsCountRes,
    pendingScholarshipsRes,
    claimsCountRes,
    pendingClaimsRes,
    landmarksCountRes,
    recentScholarshipsRes,
    recentClaimsRes,
    recentAnnouncementsRes,
  ] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'student'),
    supabase.from('announcements').select('id', { count: 'exact', head: true }).eq('status', 1),
    supabase
      .from('announcements')
      .select('id', { count: 'exact', head: true })
      .gte('push_sent_at', startOfTodayIso),
    supabase.from('scholarship_applications').select('id', { count: 'exact', head: true }),
    supabase
      .from('scholarship_applications')
      .select('id', { count: 'exact', head: true })
      .eq('application_status', 'pending'),
    supabase.from('claims').select('id', { count: 'exact', head: true }),
    supabase
      .from('claims')
      .select('id', { count: 'exact', head: true })
      .eq('application_status', 'pending'),
    supabase.from('campus_landmarks').select('id', { count: 'exact', head: true }),
    supabase
      .from('scholarship_applications')
      .select(
        'id, student_full_name, student_number, student_department, application_status, created_at, scheme:scholarship_types(name)',
      )
      .order('created_at', { ascending: false })
      .limit(8),
    supabase
      .from('claims')
      .select(
        'id, student_full_name, student_number, student_department, name_of_deceased, application_status, created_at, policy:claim_types(name)',
      )
      .order('created_at', { ascending: false })
      .limit(8),
    supabase
      .from('announcements')
      .select('id, title, category_id, status, push_sent_at, created_at')
      .order('created_at', { ascending: false })
      .limit(8),
  ]);

  const operations: OperationalItem[] = [];

  for (const row of (recentScholarshipsRes.data || []) as Array<Record<string, unknown>>) {
    const scheme = (row.scheme || {}) as Record<string, string | null>;
    const createdAt = String(row.created_at || new Date().toISOString());
    const appStatus = String(row.application_status || 'pending');
    operations.push({
      id: `sch-${row.id}`,
      code: `SCH-${row.id}`,
      title: `${String(row.student_full_name || 'Student Applicant')} — ${scheme.name || 'SRC Scholarship'}`,
      subtitle: row.student_number
        ? `Index: ${String(row.student_number)} • Private R2 Vault`
        : 'Private R2 Vault',
      category: 'scholarships',
      department: String(row.student_department || 'KsTU Student Welfare'),
      completionPercent: appStatus === 'approved' || appStatus === 'rejected' ? 100 : 75,
      status: formatStatusLabel(appStatus),
      href: '/scholarships',
      timestamp: formatRelativeTime(createdAt),
      createdAtMs: new Date(createdAt).getTime(),
    });
  }

  for (const row of (recentClaimsRes.data || []) as Array<Record<string, unknown>>) {
    const policy = (row.policy || {}) as Record<string, string | null>;
    const createdAt = String(row.created_at || new Date().toISOString());
    const appStatus = String(row.application_status || 'pending');
    const deceased = row.name_of_deceased
      ? `Deceased: ${String(row.name_of_deceased)}`
      : 'Insurance Claim Dossier';
    operations.push({
      id: `clm-${row.id}`,
      code: `CLM-${row.id}`,
      title: `${String(row.student_full_name || 'Student Claimant')} — ${policy.name || 'SIC Life Insurance Claim'}`,
      subtitle: `${deceased} • Private R2 Vault`,
      category: 'claims',
      department: String(row.student_department || 'KsTU Student Welfare'),
      completionPercent: appStatus === 'approved' || appStatus === 'rejected' ? 100 : 75,
      status: formatStatusLabel(appStatus),
      href: '/claims',
      timestamp: formatRelativeTime(createdAt),
      createdAtMs: new Date(createdAt).getTime(),
    });
  }

  for (const row of (recentAnnouncementsRes.data || []) as Array<Record<string, unknown>>) {
    const createdAt = String(row.created_at || new Date().toISOString());
    const catName =
      ANNOUNCEMENT_CATEGORIES.find((c) => c.id === Number(row.category_id))?.name || 'Notice Board';
    operations.push({
      id: `ann-${row.id}`,
      code: `ANN-${row.id}`,
      title: String(row.title || 'Untitled Notice'),
      subtitle: row.push_sent_at
        ? `${catName} • OneSignal Push Dispatched`
        : `${catName} • ${row.status === 1 ? 'Published to Feed' : 'Draft'}`,
      category: 'announcements',
      department: catName,
      completionPercent: row.status === 1 ? 100 : 50,
      status: formatStatusLabel(row.status as number),
      href: '/announcements',
      timestamp: formatRelativeTime(createdAt),
      createdAtMs: new Date(createdAt).getTime(),
    });
  }

  operations.sort((a, b) => b.createdAtMs - a.createdAtMs);

  return {
    studentCount: studentsRes.count ?? 0,
    publishedAnnouncements: announcementsCountRes.count ?? 0,
    pushesToday: pushesTodayRes.count ?? 0,
    totalScholarships: scholarshipsCountRes.count ?? 0,
    pendingScholarships: pendingScholarshipsRes.count ?? 0,
    totalClaims: claimsCountRes.count ?? 0,
    pendingClaims: pendingClaimsRes.count ?? 0,
    landmarkCount: landmarksCountRes.count ?? 0,
    operations: operations.slice(0, 15),
  };
}

export async function getLiveNotifications(): Promise<LiveNotificationItem[]> {
  const [pendingSchRes, pendingClmRes, recentBroadcastRes] = await Promise.all([
    supabase
      .from('scholarship_applications')
      .select('id, created_at', { count: 'exact' })
      .eq('application_status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('claims')
      .select('id, created_at', { count: 'exact' })
      .eq('application_status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('announcements')
      .select('id, title, push_sent_at')
      .not('push_sent_at', 'is', null)
      .order('push_sent_at', { ascending: false })
      .limit(2),
  ]);

  const items: LiveNotificationItem[] = [];

  const pendingSch = pendingSchRes.count ?? 0;
  if (pendingSch > 0) {
    items.push({
      id: 'live-sch-pending',
      title: `${pendingSch} Scholarship Application${pendingSch === 1 ? '' : 's'} Pending`,
      message: 'Student scholarship submissions are awaiting SRC welfare committee review.',
      time: formatRelativeTime(pendingSchRes.data?.[0]?.created_at),
      type: 'warning',
      read: false,
    });
  }

  const pendingClm = pendingClmRes.count ?? 0;
  if (pendingClm > 0) {
    items.push({
      id: 'live-clm-pending',
      title: `${pendingClm} Insurance Claim${pendingClm === 1 ? '' : 's'} Awaiting Review`,
      message: 'SIC Life student claims with private R2 documents require executive verification.',
      time: formatRelativeTime(pendingClmRes.data?.[0]?.created_at),
      type: 'info',
      read: false,
    });
  }

  for (const ann of recentBroadcastRes.data || []) {
    items.push({
      id: `live-push-${ann.id}`,
      title: 'OneSignal Push Broadcast Dispatched',
      message: ann.title,
      time: formatRelativeTime(ann.push_sent_at),
      type: 'success',
      read: true,
    });
  }

  if (items.length === 0) {
    items.push({
      id: 'live-all-clear',
      title: 'All Executive Queues Clear',
      message: 'No pending scholarship or insurance reviews right now. R2 & OneSignal are online.',
      time: 'just now',
      type: 'alert',
      read: true,
    });
  }

  return items;
}
