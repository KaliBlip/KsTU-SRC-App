import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowUpRight,
  ChevronRight,
  ClipboardCheck,
  FileText,
  GraduationCap,
  HeartHandshake,
  Inbox,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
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
  useClaimTypes,
  useScholarshipApplications,
  useScholarshipTypes,
} from '@/hooks/use-services';

export default function WelfareHomeScreen() {
  const insets = useSafeAreaInsets();

  const scholarshipTypes = useScholarshipTypes();
  const claimTypes = useClaimTypes();
  const scholarshipApps = useScholarshipApplications();
  const claimApps = useClaimApplications();

  const { refreshing, onRefresh } = useManualRefresh(() =>
    Promise.all([
      scholarshipTypes.refetch(),
      claimTypes.refetch(),
      scholarshipApps.refetch(),
      claimApps.refetch(),
    ]),
  );

  const recentSubmissions = useMemo(() => {
    const sch = (scholarshipApps.data ?? []).map((a) => ({
      key: `sch-${a.id}`,
      kind: 'Scholarship' as const,
      title: a.scholarship_name ?? 'Scholarship Application',
      status: a.application_status ?? 'Pending',
      createdAt: a.created_at,
    }));
    const clm = (claimApps.data ?? []).map((c) => ({
      key: `clm-${c.id}`,
      kind: 'Insurance Claim' as const,
      title: c.claim_name ?? 'Insurance Claim',
      status: c.application_status ?? 'Pending',
      createdAt: c.created_at,
    }));
    return [...sch, ...clm]
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
      .slice(0, 4);
  }, [scholarshipApps.data, claimApps.data]);

  const formsCount =
    (scholarshipTypes.data ?? []).filter((t) => Boolean(t.pdf_file_url)).length +
    (claimTypes.data ?? []).filter((t) => Boolean(t.pdf_file_url)).length;

  const totalSubmissions =
    (scholarshipApps.data?.length ?? 0) + (claimApps.data?.length ?? 0);

  const openScholarshipsCount = scholarshipTypes.data?.length ?? 0;
  const openClaimsCount = claimTypes.data?.length ?? 0;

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

      <ScrollView
        contentContainerStyle={[
          styles.content,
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
        }>
        {/* Editorial Page Header */}
        <View style={styles.header}>
          <Text style={styles.eyebrow}>KsTU SRC · Student Welfare</Text>
          <Text style={styles.title}>Scholarship &amp; Claims</Text>
        </View>

        {/* Primary Visual Action Bento Pair */}
        <View style={styles.heroGrid}>
          {/* Scholarship Tile */}
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/(app)/welfare/apply',
                params: { tab: 'scholarship' },
              } as never)
            }
            style={({ pressed }) => [
              styles.heroTile,
              styles.heroTileBlue,
              pressed && styles.pressed,
            ]}>
            <View style={styles.heroTileTop}>
              <View style={styles.heroIconLight}>
                <GraduationCap size={20} color="#FFFFFF" strokeWidth={2} />
              </View>
              <View style={styles.heroArrowWrap}>
                <ArrowUpRight size={16} color="#FFFFFF" strokeWidth={2.2} />
              </View>
            </View>

            <View style={styles.heroTileBody}>
              <Text style={styles.heroBadgeLight}>
                {openScholarshipsCount}{' '}
                {openScholarshipsCount === 1 ? 'programme' : 'programmes'}
              </Text>
              <Text style={styles.heroTileTitleLight}>
                Apply for{'\n'}Scholarship
              </Text>
            </View>
          </Pressable>

          {/* Insurance Claim Tile */}
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/(app)/welfare/apply',
                params: { tab: 'claim' },
              } as never)
            }
            style={({ pressed }) => [
              styles.heroTile,
              styles.heroTileDark,
              pressed && styles.pressed,
            ]}>
            <View style={styles.heroTileTop}>
              <View style={styles.heroIconDark}>
                <HeartHandshake size={20} color="#F8DF45" strokeWidth={2} />
              </View>
              <View style={styles.heroArrowWrap}>
                <ArrowUpRight size={16} color="#FFFFFF" strokeWidth={2.2} />
              </View>
            </View>

            <View style={styles.heroTileBody}>
              <Text style={styles.heroBadgeDark}>
                {openClaimsCount} {openClaimsCount === 1 ? 'option' : 'options'}
              </Text>
              <Text style={styles.heroTileTitleLight}>
                File Insurance{'\n'}Claim
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Compact Horizontal Metric Tiles */}
        <View style={styles.metricsRow}>
          <Pressable
            onPress={() => router.push('/(app)/welfare/status' as never)}
            style={({ pressed }) => [styles.metricCard, pressed && styles.pressed]}>
            <View style={[styles.metricIcon, { backgroundColor: '#EEF2FF' }]}>
              <ClipboardCheck size={17} color="#1E45FB" strokeWidth={2} />
            </View>
            <View style={styles.metricCopy}>
              <Text style={styles.metricValue}>{totalSubmissions}</Text>
              <Text style={styles.metricLabel}>Applications</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(app)/welfare/forms' as never)}
            style={({ pressed }) => [styles.metricCard, pressed && styles.pressed]}>
            <View style={[styles.metricIcon, { backgroundColor: '#ECFDF5' }]}>
              <FileText size={17} color="#059669" strokeWidth={2} />
            </View>
            <View style={styles.metricCopy}>
              <Text style={styles.metricValue}>{formsCount}</Text>
              <Text style={styles.metricLabel}>PDF Forms</Text>
            </View>
          </Pressable>
        </View>

        {/* Recent Submissions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent submissions</Text>
            <Pressable
              onPress={() => router.push('/(app)/welfare/status' as never)}
              hitSlop={8}
              style={({ pressed }) => [pressed && styles.pressed]}>
              <Text style={styles.seeAllLink}>See all</Text>
            </Pressable>
          </View>

          {scholarshipApps.isLoading || claimApps.isLoading ? (
            <View style={styles.loadingCard}>
              <ActivityIndicator color="#1E45FB" />
            </View>
          ) : recentSubmissions.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Inbox size={20} color="#64748B" strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>No submissions yet</Text>
              <Text style={styles.emptyBody}>
                Your scholarship applications and insurance claims will appear
                here with live review updates.
              </Text>
            </View>
          ) : (
            <View style={styles.listCard}>
              {recentSubmissions.map((item, idx) => {
                const badge = badgeStyleFor(item.status);
                const isLast = idx === recentSubmissions.length - 1;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => router.push('/(app)/welfare/status' as never)}
                    style={({ pressed }) => [
                      styles.listRow,
                      !isLast && styles.listRowDivider,
                      pressed && styles.listRowPressed,
                    ]}>
                    <View style={styles.listRowCopy}>
                      <Text style={styles.listKind}>{item.kind}</Text>
                      <Text numberOfLines={1} style={styles.listTitle}>
                        {item.title}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: badge.bg },
                      ]}>
                      <Text
                        style={[styles.statusText, { color: badge.text }]}>
                        {badge.label}
                      </Text>
                    </View>
                    <ChevronRight size={16} color="#94A3B8" />
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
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
  content: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[5],
  },
  header: {
    gap: 4,
    paddingBottom: 2,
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
  heroGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  heroTile: {
    flex: 1,
    minHeight: 168,
    borderRadius: 24,
    padding: 18,
    justifyContent: 'space-between',
    ...CARD_SHADOW,
  },
  heroTileBlue: {
    backgroundColor: '#1E45FB',
  },
  heroTileDark: {
    backgroundColor: '#141416',
  },
  heroTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroIconLight: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconDark: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroArrowWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTileBody: {
    gap: 4,
  },
  heroBadgeLight: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.78)',
    fontFamily: roofiTypography.fontFamily.body,
  },
  heroBadgeDark: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.68)',
    fontFamily: roofiTypography.fontFamily.body,
  },
  heroTileTitleLight: {
    fontSize: 19,
    lineHeight: 23,
    letterSpacing: -0.3,
    color: '#FFFFFF',
    fontFamily: roofiTypography.fontFamily.display,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 15,
    ...CARD_SHADOW,
  },
  metricIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricCopy: {
    flex: 1,
  },
  metricValue: {
    fontSize: 20,
    lineHeight: 24,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  metricLabel: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.body,
  },
  section: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 17,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  seeAllLink: {
    fontSize: 13,
    color: '#1E45FB',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  loadingCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 32,
    alignItems: 'center',
    ...CARD_SHADOW,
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
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  listRowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  listRowPressed: {
    backgroundColor: '#F8F9FA',
  },
  listRowCopy: {
    flex: 1,
    gap: 2,
  },
  listKind: {
    fontSize: 11,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  listTitle: {
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  statusText: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: {
    opacity: 0.85,
  },
});
