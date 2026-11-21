import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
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
import { useTheme } from '@/theme/useTheme';

type StatusFilter = 'all' | 'scholarship' | 'claim';

type UnifiedStatusItem = {
  key: string;
  kind: 'scholarship' | 'claim';
  title: string;
  subtitle?: string | null;
  status: string | null;
  rejectionReason?: string | null;
  createdAt: string;
};

export default function WelfareStatusScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<StatusFilter>('all');

  const scholarshipApps = useScholarshipApplications();
  const claimApps = useClaimApplications();

  const { refreshing, onRefresh } = useManualRefresh(() =>
    Promise.all([scholarshipApps.refetch(), claimApps.refetch()]),
  );

  const items = useMemo<UnifiedStatusItem[]>(() => {
    const sch: UnifiedStatusItem[] = (scholarshipApps.data ?? []).map((a) => ({
      key: `sch-${a.id}`,
      kind: 'scholarship',
      title: a.scholarship_name ?? 'Scholarship Application',
      subtitle: a.parent_guardian_name
        ? `Guardian: ${a.parent_guardian_name}`
        : null,
      status: a.application_status,
      rejectionReason: a.rejection_reason,
      createdAt: a.created_at,
    }));

    const clm: UnifiedStatusItem[] = (claimApps.data ?? []).map((c) => ({
      key: `clm-${c.id}`,
      kind: 'claim',
      title: c.claim_name ?? 'Insurance Claim',
      subtitle: c.name_of_deceased ? `Deceased: ${c.name_of_deceased}` : null,
      status: c.application_status,
      rejectionReason: c.rejection_reason,
      createdAt: c.created_at,
    }));

    const merged = [...sch, ...clm].sort((a, b) =>
      (b.createdAt || '').localeCompare(a.createdAt || ''),
    );

    if (filter === 'all') return merged;
    return merged.filter((item) => item.kind === filter);
  }, [scholarshipApps.data, claimApps.data, filter]);

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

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
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title="Application Status"
        subtitle="Scholarships & Claims · Tracking"
      />

      <FlatList
        data={items}
        keyExtractor={(item) => item.key}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: topInset, paddingBottom: BottomTabInset + insets.bottom + 24 },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            progressViewOffset={topInset}
            tintColor={theme.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.filterRow}>
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'scholarship', label: 'Scholarships' },
                { key: 'claim', label: 'Insurance Claims' },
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
                      backgroundColor: active ? theme.primary : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.filterText,
                      {
                        color: active ? '#FFFFFF' : theme.foreground,
                        fontFamily: active
                          ? roofiTypography.fontFamily.bodyBold
                          : roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        }
        renderItem={({ item }) => {
          const badge = badgeStyleFor(item.status);
          return (
            <SurfaceCard style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.titleCol}>
                  <Text
                    style={[
                      styles.kindTag,
                      {
                        color:
                          item.kind === 'scholarship'
                            ? theme.primary
                            : theme.company.ink,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    {item.kind === 'scholarship' ? 'SCHOLARSHIP' : 'INSURANCE CLAIM'}
                  </Text>
                  <Text
                    style={[
                      styles.itemTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.display,
                      },
                    ]}>
                    {item.title}
                  </Text>
                </View>
                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text
                    style={[
                      styles.badgeText,
                      {
                        color: badge.text,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    {badge.label}
                  </Text>
                </View>
              </View>

              {item.subtitle ? (
                <Text
                  style={[
                    styles.subtitle,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  {item.subtitle}
                </Text>
              ) : null}

              {item.rejectionReason ? (
                <View
                  style={[
                    styles.reasonBox,
                    { backgroundColor: theme.errorSurface },
                  ]}>
                  <Text
                    style={[
                      styles.reasonText,
                      {
                        color: theme.error,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    Reason: {item.rejectionReason}
                  </Text>
                </View>
              ) : null}

              {item.createdAt ? (
                <Text
                  style={[
                    styles.dateText,
                    {
                      color: theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Submitted {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              ) : null}
            </SurfaceCard>
          );
        }}
        ListEmptyComponent={
          scholarshipApps.isLoading || claimApps.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : (
            <SurfaceCard style={styles.emptyCard}>
              <Text
                style={[
                  styles.emptyText,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                You haven&apos;t submitted any applications in this category yet.
              </Text>
            </SurfaceCard>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingHorizontal: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: roofiSpacing[1],
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  filterText: { fontSize: 12 },
  card: { padding: roofiSpacing[4], gap: roofiSpacing[2] },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: roofiSpacing[3],
  },
  titleCol: { flex: 1, gap: 2 },
  kindTag: { fontSize: 10, letterSpacing: 0.6 },
  itemTitle: { fontSize: 16, lineHeight: 21 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  badgeText: { fontSize: 11 },
  subtitle: { fontSize: 13 },
  reasonBox: {
    padding: roofiSpacing[3],
    borderRadius: roofiRadii.lg,
  },
  reasonText: { fontSize: 12, lineHeight: 17 },
  dateText: { fontSize: 11 },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyCard: { padding: roofiSpacing[6], alignItems: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center' },
});
