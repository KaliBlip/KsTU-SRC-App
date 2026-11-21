import { StatusBar } from 'expo-status-bar';
import { Inbox } from 'lucide-react-native';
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

  const badgeStyleFor = (raw?: string | null) => {
    const normalized = (raw ?? 'pending').toLowerCase();
    if (normalized.includes('approv')) {
      return { bg: '#ECFDF5', text: '#047857', label: raw ?? 'Approved' };
    }
    if (normalized.includes('reject') || normalized.includes('declin')) {
      return { bg: '#FEF2F2', text: '#B91C1C', label: raw ?? 'Rejected' };
    }
    return { bg: '#FEF3C7', text: '#B45309', label: raw ?? 'Pending' };
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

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
            tintColor="#1E45FB"
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>Scholarships &amp; Claims · Tracking</Text>
              <Text style={styles.title}>Application Status</Text>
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
                      active && styles.filterPillActive,
                    ]}>
                    <Text
                      style={[
                        styles.filterText,
                        active && styles.filterTextActive,
                      ]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const badge = badgeStyleFor(item.status);
          const isScholarship = item.kind === 'scholarship';
          return (
            <View style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.titleCol}>
                  <View
                    style={[
                      styles.kindPill,
                      {
                        backgroundColor: isScholarship ? '#EEF2FF' : '#ECFDF5',
                      },
                    ]}>
                    <Text
                      style={[
                        styles.kindText,
                        { color: isScholarship ? '#1E45FB' : '#059669' },
                      ]}>
                      {isScholarship ? 'Scholarship' : 'Insurance claim'}
                    </Text>
                  </View>
                  <Text style={styles.itemTitle}>{item.title}</Text>
                </View>

                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.badgeText, { color: badge.text }]}>
                    {badge.label}
                  </Text>
                </View>
              </View>

              {item.subtitle ? (
                <Text style={styles.subtitle}>{item.subtitle}</Text>
              ) : null}

              {item.rejectionReason ? (
                <View style={styles.reasonBox}>
                  <Text style={styles.reasonText}>
                    Reason: {item.rejectionReason}
                  </Text>
                </View>
              ) : null}

              {item.createdAt ? (
                <Text style={styles.dateText}>
                  Submitted {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              ) : null}
            </View>
          );
        }}
        ListEmptyComponent={
          scholarshipApps.isLoading || claimApps.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#1E45FB" />
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Inbox size={20} color="#64748B" strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>No applications yet</Text>
              <Text style={styles.emptyText}>
                You haven&apos;t submitted any applications in this category yet.
              </Text>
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
  root: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    gap: 14,
  },
  headerBlock: {
    gap: 16,
    marginBottom: 4,
  },
  header: {
    gap: 4,
  },
  eyebrow: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    color: '#0F172A',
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
    backgroundColor: '#FFFFFF',
    ...CARD_SHADOW,
  },
  filterPillActive: {
    backgroundColor: '#141416',
  },
  filterText: {
    fontSize: 13,
    color: '#475569',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    gap: 10,
    ...CARD_SHADOW,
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
    color: '#0F172A',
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
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.body,
  },
  reasonBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#FEF2F2',
  },
  reasonText: {
    fontSize: 12,
    lineHeight: 18,
    color: '#B91C1C',
    fontFamily: roofiTypography.fontFamily.body,
  },
  dateText: {
    fontSize: 12,
    color: '#94A3B8',
    fontFamily: roofiTypography.fontFamily.body,
  },
  center: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
    ...CARD_SHADOW,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
});
