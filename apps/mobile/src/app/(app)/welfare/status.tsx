import { StatusBar } from 'expo-status-bar';
import { Download } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  generateFilledApplicationPdf,
  getPrivateDocumentSignedUrl,
} from '@/api/services';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import {
  BottomTabInset,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import {
  useClaimApplications,
  useScholarshipApplications,
} from '@/hooks/use-services';
import { downloadAndSharePdf } from '@/lib/files';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

type StatusFilter = 'all' | 'scholarship' | 'claim';

type UnifiedStatusItem = {
  id: number;
  key: string;
  kind: 'scholarship' | 'claim';
  title: string;
  subtitle?: string | null;
  status: string | null;
  rejectionReason?: string | null;
  createdAt: string;
  generatedPdfPath?: string | null;
};

export default function WelfareStatusScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = isDark
    ? { borderWidth: 1, borderColor: '#2A2C33' }
    : CARD_SHADOW;

  const scholarshipApps = useScholarshipApplications();
  const claimApps = useClaimApplications();

  const { refreshing, onRefresh } = useManualRefresh(() =>
    Promise.all([scholarshipApps.refetch(), claimApps.refetch()]),
  );

  const handleDownloadFilledPdf = async (item: UnifiedStatusItem) => {
    try {
      setDownloadingKey(item.key);
      const storagePath = item.generatedPdfPath;
      const signedUrl = storagePath
        ? await getPrivateDocumentSignedUrl(
            item.kind === 'scholarship'
              ? 'scholarship_documents'
              : 'claim_documents',
            storagePath,
          )
        : (await generateFilledApplicationPdf(item.kind, item.id)).signedUrl;
      const fileName = storagePath?.split('/').pop() || `${item.title}_filled_form`;
      await downloadAndSharePdf(signedUrl, fileName);
      toast.success(
        'Filled PDF Ready',
        'Print or sign this completed form for submission to the Dean of Students.',
      );
    } catch (err) {
      toast.error(
        'PDF Download Failed',
        err instanceof Error ? err.message : 'Could not download filled PDF.',
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  const items = useMemo<UnifiedStatusItem[]>(() => {
    const sch: UnifiedStatusItem[] = (scholarshipApps.data ?? []).map((a) => ({
      id: a.id,
      key: `sch-${a.id}`,
      kind: 'scholarship',
      title: a.scholarship_name ?? 'Scholarship Application',
      subtitle: a.parent_guardian_name
        ? `Guardian: ${a.parent_guardian_name}`
        : null,
      status: a.application_status,
      rejectionReason: a.rejection_reason,
      createdAt: a.created_at,
      generatedPdfPath: a.generated_pdf_path,
    }));

    const clm: UnifiedStatusItem[] = (claimApps.data ?? []).map((c) => ({
      id: c.id,
      key: `clm-${c.id}`,
      kind: 'claim',
      title: c.claim_name ?? 'Insurance Claim',
      subtitle: c.name_of_deceased ? `Deceased: ${c.name_of_deceased}` : null,
      status: c.application_status,
      rejectionReason: c.rejection_reason,
      createdAt: c.created_at,
      generatedPdfPath: c.generated_pdf_path,
    }));

    const merged = [...sch, ...clm].sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || ''),
    );

    if (filter === 'all') return merged;
    return merged.filter((item) => item.kind === filter);
  }, [scholarshipApps.data, claimApps.data, filter]);

  const badgeStyleFor = (raw?: string | null) => {
    const normalized = (raw ?? 'pending').toLowerCase();
    if (normalized.includes('approv')) {
      return { bg: theme.successSurface, text: theme.success, label: raw ?? 'Approved' };
    }
    if (normalized.includes('reject') || normalized.includes('declin')) {
      return { bg: theme.errorSurface, text: theme.error, label: raw ?? 'Rejected' };
    }
    return { bg: theme.gold.surface, text: theme.gold.ink, label: raw ?? 'Pending' };
  };

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: Math.max(insets.top, 16) + 12,
            paddingBottom: BottomTabInset + insets.bottom + 28,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.foreground }]}>
                Application Status
              </Text>
            </View>

            <View style={styles.filterRow}>
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'scholarship', label: 'Scholarships' },
                  { key: 'claim', label: 'Insurance' },
                ] as const
              ).map((opt) => {
                const active = filter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setFilter(opt.key)}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active
                          ? isDark
                            ? '#FFFFFF'
                            : '#141416'
                          : cardBg,
                      },
                      !active && cardBorder,
                    ]}>
                    <Text
                      style={[
                        styles.filterText,
                        {
                          color: active
                            ? isDark
                              ? '#111111'
                              : '#FFFFFF'
                            : theme.secondary,
                        },
                      ]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {scholarshipApps.isError || claimApps.isError ? (
              <ErrorRetryState
                message="Some application statuses could not be loaded."
                onRetry={() => void Promise.all([scholarshipApps.refetch(), claimApps.refetch()])}
              />
            ) : null}
          </View>
        }
        renderItem={({ item }) => {
          const badge = badgeStyleFor(item.status);
          const isScholarship = item.kind === 'scholarship';
          const tone = isScholarship ? theme.personal : theme.sage;
          return (
            <View style={[styles.card, { backgroundColor: cardBg }, cardBorder]}>
              <View style={styles.topRow}>
                <View style={styles.titleCol}>
                  <View style={[styles.kindPill, { backgroundColor: tone.surface }]}>
                    <Text style={[styles.kindText, { color: tone.ink }]}>
                      {isScholarship ? 'Scholarship' : 'Insurance claim'}
                    </Text>
                  </View>
                  <Text style={[styles.itemTitle, { color: theme.foreground }]}>
                    {item.title}
                  </Text>
                </View>

                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.badgeText, { color: badge.text }]}>
                    {badge.label}
                  </Text>
                </View>
              </View>

              {item.subtitle ? (
                <Text style={[styles.subtitle, { color: theme.secondary }]}>
                  {item.subtitle}
                </Text>
              ) : null}

              {item.rejectionReason ? (
                <View
                  style={[
                    styles.reasonBox,
                    { backgroundColor: theme.errorSurface },
                  ]}>
                  <Text style={[styles.reasonText, { color: theme.error }]}>
                    Reason: {item.rejectionReason}
                  </Text>
                </View>
              ) : null}

              {item.createdAt ? (
                <Text style={[styles.dateText, { color: theme.mutedText }]}>
                  Submitted {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              ) : null}

              <Pressable
                disabled={downloadingKey === item.key}
                onPress={() => void handleDownloadFilledPdf(item)}
                style={({ pressed }) => [
                  styles.downloadBtn,
                  {
                    backgroundColor: isDark ? '#252830' : '#F1F5F9',
                  },
                  (pressed || downloadingKey === item.key) && { opacity: 0.75 },
                ]}>
                {downloadingKey === item.key ? (
                  <ActivityIndicator size="small" color={theme.foreground} />
                ) : (
                  <>
                    <Download
                      size={15}
                      color={theme.foreground}
                      strokeWidth={2}
                    />
                    <Text
                      style={[
                        styles.downloadBtnText,
                        { color: theme.foreground },
                      ]}>
                      Download Filled Form (PDF)
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          scholarshipApps.isLoading || claimApps.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : scholarshipApps.isError || claimApps.isError ? (
            <ErrorRetryState
              message="Could not load application status."
              onRetry={() => void Promise.all([scholarshipApps.refetch(), claimApps.refetch()])}
            />
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: cardBg }, cardBorder]}>
              <EmptyState
                compact
                title="No applications yet"
                description="You haven't submitted any applications in this category yet."
              />
            </View>
          )
        }
      />
    </View>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    gap: 14,
  },
  headerBlock: {
    gap: 16,
    marginBottom: 4,
  },
  header: { gap: 4 },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    fontFamily: roofiTypography.fontFamily.display,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
  },
  filterText: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  card: {
    borderRadius: 22,
    padding: 18,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleCol: {
    flex: 1,
    gap: 6,
    alignItems: 'flex-start',
  },
  kindPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: roofiRadii.pill,
  },
  kindText: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  itemTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: roofiTypography.fontFamily.display,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.body,
  },
  reasonBox: {
    padding: 12,
    borderRadius: 14,
  },
  reasonText: {
    fontSize: 12,
    lineHeight: 18,
    fontFamily: roofiTypography.fontFamily.body,
  },
  dateText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.body,
  },
  downloadBtn: {
    marginTop: 4,
    height: 40,
    borderRadius: roofiRadii.pill,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadBtnText: {
    fontSize: 12.5,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyCard: {
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
});
