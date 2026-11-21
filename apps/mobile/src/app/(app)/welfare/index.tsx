import { router } from 'expo-router';
import {
  ArrowRight,
  ClipboardCheck,
  FileText,
  GraduationCap,
  HeartHandshake,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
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
  useClaimTypes,
  useScholarshipApplications,
  useScholarshipTypes,
} from '@/hooks/use-services';
import { useTheme } from '@/theme/useTheme';

export default function WelfareHomeScreen() {
  const theme = useTheme();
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
      .slice(0, 3);
  }, [scholarshipApps.data, claimApps.data]);

  const formsCount =
    (scholarshipTypes.data ?? []).filter((t) => Boolean(t.pdf_file_url)).length +
    (claimTypes.data ?? []).filter((t) => Boolean(t.pdf_file_url)).length;

  const totalSubmissions =
    (scholarshipApps.data?.length ?? 0) + (claimApps.data?.length ?? 0);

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
        title="Scholarship & Claims"
        subtitle="KsTU SRC · Student Welfare"
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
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
        }>
        {/* Quick Stats */}
        <View style={styles.statsRow}>
          <Pressable
            onPress={() => router.push('/(app)/welfare/status' as never)}
            style={({ pressed }) => [styles.statWrap, pressed && styles.pressed]}>
            <SurfaceCard style={styles.statCard}>
              <View
                style={[
                  styles.statIcon,
                  { backgroundColor: theme.personal.surface },
                ]}>
                <ClipboardCheck size={16} color={theme.primary} strokeWidth={2} />
              </View>
              <Text
                style={[
                  styles.statNum,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                {totalSubmissions}
              </Text>
              <Text
                style={[
                  styles.statLabel,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                My Applications
              </Text>
            </SurfaceCard>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(app)/welfare/forms' as never)}
            style={({ pressed }) => [styles.statWrap, pressed && styles.pressed]}>
            <SurfaceCard style={styles.statCard}>
              <View
                style={[
                  styles.statIcon,
                  { backgroundColor: theme.sage.surface },
                ]}>
                <FileText size={16} color={theme.sage.ink} strokeWidth={2} />
              </View>
              <Text
                style={[
                  styles.statNum,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                {formsCount}
              </Text>
              <Text
                style={[
                  styles.statLabel,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                PDF Forms
              </Text>
            </SurfaceCard>
          </Pressable>
        </View>

        {/* Primary Action Cards */}
        <View style={styles.section}>
          <Text
            style={[
              styles.sectionTitle,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            Start an Application
          </Text>

          <Pressable
            onPress={() =>
              router.push({
                pathname: '/(app)/welfare/apply',
                params: { tab: 'scholarship' },
              } as never)
            }
            style={({ pressed }) => [pressed && styles.pressed]}>
            <SurfaceCard style={styles.actionCard}>
              <View style={styles.actionHeader}>
                <View
                  style={[
                    styles.actionIcon,
                    { backgroundColor: theme.personal.surface },
                  ]}>
                  <GraduationCap size={22} color={theme.primary} strokeWidth={2} />
                </View>
                <View style={styles.actionInfo}>
                  <Text
                    style={[
                      styles.actionTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.display,
                      },
                    ]}>
                    Apply for Scholarship
                  </Text>
                  <Text
                    style={[
                      styles.actionDesc,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {scholarshipTypes.data?.length ?? 0} active financial aid
                    programmes open for KsTU students.
                  </Text>
                </View>
                <ArrowRight size={18} color={theme.primary} strokeWidth={2} />
              </View>
            </SurfaceCard>
          </Pressable>

          <Pressable
            onPress={() =>
              router.push({
                pathname: '/(app)/welfare/apply',
                params: { tab: 'claim' },
              } as never)
            }
            style={({ pressed }) => [pressed && styles.pressed]}>
            <SurfaceCard style={styles.actionCard}>
              <View style={styles.actionHeader}>
                <View
                  style={[
                    styles.actionIcon,
                    { backgroundColor: theme.company.surface },
                  ]}>
                  <HeartHandshake size={22} color={theme.company.ink} strokeWidth={2} />
                </View>
                <View style={styles.actionInfo}>
                  <Text
                    style={[
                      styles.actionTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.display,
                      },
                    ]}>
                    File Insurance Claim
                  </Text>
                  <Text
                    style={[
                      styles.actionDesc,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {claimTypes.data?.length ?? 0} SIC student welfare & bereavement
                    claim options available.
                  </Text>
                </View>
                <ArrowRight size={18} color={theme.company.ink} strokeWidth={2} />
              </View>
            </SurfaceCard>
          </Pressable>
        </View>

        {/* Recent Applications */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text
              style={[
                styles.sectionTitle,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.display,
                },
              ]}>
              Recent Submissions
            </Text>
            <Pressable
              onPress={() => router.push('/(app)/welfare/status' as never)}
              style={({ pressed }) => [
                styles.seeAllPill,
                {
                  backgroundColor: theme.surfaceSubtle,
                  borderColor: theme.border,
                },
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.seeAllText,
                  {
                    color: theme.primaryText,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                See All
              </Text>
            </Pressable>
          </View>

          {scholarshipApps.isLoading || claimApps.isLoading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : recentSubmissions.length === 0 ? (
            <SurfaceCard style={styles.emptyCard}>
              <Text
                style={[
                  styles.emptyTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                No submissions yet
              </Text>
              <Text
                style={[
                  styles.emptyBody,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Once you apply for a scholarship or file an insurance claim, you can
                track its review status right here.
              </Text>
            </SurfaceCard>
          ) : (
            <View style={styles.stack}>
              {recentSubmissions.map((item) => {
                const badge = badgeStyleFor(item.status);
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => router.push('/(app)/welfare/status' as never)}>
                    <SurfaceCard style={styles.recentCard}>
                      <View style={styles.recentTop}>
                        <View style={styles.recentInfo}>
                          <Text
                            style={[
                              styles.recentKind,
                              {
                                color: theme.primary,
                                fontFamily: roofiTypography.fontFamily.bodyBold,
                              },
                            ]}>
                            {item.kind.toUpperCase()}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.recentTitle,
                              {
                                color: theme.foreground,
                                fontFamily: roofiTypography.fontFamily.display,
                              },
                            ]}>
                            {item.title}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusPill,
                            { backgroundColor: badge.bg },
                          ]}>
                          <Text
                            style={[
                              styles.statusText,
                              {
                                color: badge.text,
                                fontFamily: roofiTypography.fontFamily.bodyBold,
                              },
                            ]}>
                            {badge.label}
                          </Text>
                        </View>
                      </View>
                    </SurfaceCard>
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

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingHorizontal: roofiSpacing[4],
    gap: roofiSpacing[5],
  },
  statsRow: {
    flexDirection: 'row',
    gap: roofiSpacing[3],
  },
  statWrap: { flex: 1 },
  statCard: {
    padding: roofiSpacing[4],
    gap: 6,
  },
  statIcon: {
    width: 34,
    height: 34,
    borderRadius: roofiRadii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statNum: { fontSize: 22 },
  statLabel: { fontSize: 12 },
  section: { gap: roofiSpacing[3] },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 17 },
  seeAllPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  seeAllText: { fontSize: 12 },
  actionCard: { padding: roofiSpacing[4] },
  actionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  actionIcon: {
    width: 46,
    height: 46,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionInfo: { flex: 1, gap: 3 },
  actionTitle: { fontSize: 16 },
  actionDesc: { fontSize: 12, lineHeight: 17 },
  stack: { gap: roofiSpacing[2] },
  recentCard: { padding: roofiSpacing[4] },
  recentTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: roofiSpacing[3],
  },
  recentInfo: { flex: 1, gap: 2 },
  recentKind: { fontSize: 10, letterSpacing: 0.6 },
  recentTitle: { fontSize: 15 },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  statusText: { fontSize: 11 },
  centered: { paddingVertical: roofiSpacing[6], alignItems: 'center' },
  emptyCard: {
    padding: roofiSpacing[5],
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15 },
  emptyBody: { fontSize: 13, textAlign: 'center', lineHeight: 18 },
  pressed: { opacity: 0.78 },
});
