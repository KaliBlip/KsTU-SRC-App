import { LinearGradient } from 'expo-linear-gradient';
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
} from '@/components/ui/icons';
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
import { SeeAllButton } from '@/components/ui/SeeAllButton';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { PressableScale } from '@/components/ui/PressableScale';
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
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();

  const canvasBg = theme.background;
  const cardBg = theme.surface;
  const cardBorder = isDark
    ? { borderWidth: StyleSheet.hairlineWidth, borderColor: theme.border }
    : CARD_SHADOW;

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
      return { bg: theme.successSurface, text: theme.success, label: raw ?? 'Approved' };
    }
    if (normalized.includes('reject') || normalized.includes('declin')) {
      return { bg: theme.errorSurface, text: theme.error, label: raw ?? 'Rejected' };
    }
    return { bg: 'transparent', text: theme.gold.ink, label: raw ?? 'Pending' };
  };

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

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
            tintColor={theme.primary}
          />
        }>
        {/* Editorial Page Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.foreground }]}>
            Scholarship &amp; Claims
          </Text>
        </View>

        {/* Primary Visual Action Bento Pair */}
        <View style={styles.heroGrid}>
          <PressableScale
            pressedScale={0.975}
            accessibilityRole="button"
            accessibilityLabel={`Apply for Scholarship, ${openScholarshipsCount} ${openScholarshipsCount === 1 ? 'programme' : 'programmes'}`}
            onPress={() =>
              router.push({
                pathname: '/welfare/apply',
                params: { tab: 'scholarship' },
              } as never)
            }
            style={styles.heroTileWrap}>
            <LinearGradient
              colors={['#2563EB', '#1D4ED8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroTile}>
              <View pointerEvents="none" style={styles.heroGlowOrb} />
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
            </LinearGradient>
          </PressableScale>

          <PressableScale
            pressedScale={0.975}
            accessibilityRole="button"
            accessibilityLabel={`File Insurance Claim, ${openClaimsCount} ${openClaimsCount === 1 ? 'option' : 'options'}`}
            onPress={() =>
              router.push({
                pathname: '/welfare/apply',
                params: { tab: 'claim' },
              } as never)
            }
            style={styles.heroTileWrap}>
            <LinearGradient
              colors={['#059669', '#047857']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroTile}>
              <View pointerEvents="none" style={styles.heroGlowOrb} />
              <View style={styles.heroTileTop}>
                <View style={styles.heroIconLight}>
                  <HeartHandshake size={20} color="#FFFFFF" strokeWidth={2} />
                </View>
                <View style={styles.heroArrowWrap}>
                  <ArrowUpRight size={16} color="#FFFFFF" strokeWidth={2.2} />
                </View>
              </View>

              <View style={styles.heroTileBody}>
                <Text style={styles.heroBadgeLight}>
                  {openClaimsCount} {openClaimsCount === 1 ? 'option' : 'options'}
                </Text>
                <Text style={styles.heroTileTitleLight}>
                  File Insurance{'\n'}Claim
                </Text>
              </View>
            </LinearGradient>
          </PressableScale>
        </View>

        {/* Compact Horizontal Metric Tiles */}
        <View style={styles.metricsRow}>
          <Pressable
            onPress={() => router.navigate('/welfare/status')}
            style={({ pressed }) => [
              styles.metricCard,
              { backgroundColor: cardBg },
              cardBorder,
              pressed && styles.pressed,
            ]}>
            <View
              style={[
                styles.metricIcon,
                { backgroundColor: theme.personal.surface },
              ]}>
              <ClipboardCheck size={17} color={theme.personal.ink} strokeWidth={2} />
            </View>
            <View style={styles.metricCopy}>
              <Text style={[styles.metricValue, { color: theme.foreground }]}>
                {totalSubmissions}
              </Text>
              <Text style={[styles.metricLabel, { color: theme.mutedText }]}>
                Applications
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.navigate('/welfare/forms')}
            style={({ pressed }) => [
              styles.metricCard,
              { backgroundColor: cardBg },
              cardBorder,
              pressed && styles.pressed,
            ]}>
            <View
              style={[
                styles.metricIcon,
                { backgroundColor: theme.sage.surface },
              ]}>
              <FileText size={17} color={theme.sage.ink} strokeWidth={2} />
            </View>
            <View style={styles.metricCopy}>
              <Text style={[styles.metricValue, { color: theme.foreground }]}>
                {formsCount}
              </Text>
              <Text style={[styles.metricLabel, { color: theme.mutedText }]}>
                PDF Forms
              </Text>
            </View>
          </Pressable>
        </View>

        {/* Recent Submissions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.foreground }]}>
              Recent submissions
            </Text>
            <SeeAllButton
              onPress={() => router.navigate('/welfare/status')}
              accessibilityLabel="See all applications"
              label="See all"
            />
          </View>

          {scholarshipApps.isLoading || claimApps.isLoading ? (
            <View style={[styles.loadingCard, { backgroundColor: cardBg }, cardBorder]}>
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : scholarshipApps.isError || claimApps.isError ? (
            <ErrorRetryState
              message="Could not load recent submissions."
              onRetry={() => void Promise.all([scholarshipApps.refetch(), claimApps.refetch()])}
            />
          ) : recentSubmissions.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: cardBg }, cardBorder]}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <Inbox size={20} color={theme.mutedText} strokeWidth={1.8} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.foreground }]}>
                No submissions yet
              </Text>
              <Text style={[styles.emptyBody, { color: theme.secondary }]}>
                Your scholarship applications and insurance claims will appear
                here with live review updates.
              </Text>
            </View>
          ) : (
            <View style={[styles.listCard, { backgroundColor: cardBg }, cardBorder]}>
              {recentSubmissions.map((item, idx) => {
                const badge = badgeStyleFor(item.status);
                const isLast = idx === recentSubmissions.length - 1;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => router.navigate('/welfare/status')}
                    style={({ pressed }) => [
                      styles.listRow,
                      !isLast && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.divider,
                      },
                      pressed && { backgroundColor: theme.surfaceSubtle },
                    ]}>
                    <View style={styles.listRowCopy}>
                      <Text
                        numberOfLines={1}
                        style={[styles.listTitle, { color: theme.foreground }]}>
                        {item.title}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusPill,
                        { backgroundColor: badge.bg },
                      ]}>
                      <Text style={[styles.statusText, { color: badge.text }]}>
                        {badge.label}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={theme.mutedText} />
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
  root: { flex: 1 },
  content: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[5],
  },
  header: {
    gap: 4,
    paddingBottom: 2,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    fontFamily: roofiTypography.fontFamily.display,
  },
  heroGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  heroTileWrap: {
    flex: 1,
    borderRadius: 24,
    borderCurve: 'continuous',
    ...CARD_SHADOW,
  },
  heroTile: {
    flex: 1,
    minHeight: 168,
    borderRadius: 24,
    borderCurve: 'continuous',
    padding: 16,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  heroGlowOrb: {
    position: 'absolute',
    top: -28,
    right: -28,
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroIconLight: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderCurve: 'continuous',
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroArrowWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTileBody: { gap: 4 },
  heroBadgeLight: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.82)',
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
    borderRadius: 20,
    borderCurve: 'continuous',
    padding: 14,
  },
  metricIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricCopy: { flex: 1 },
  metricValue: {
    fontSize: 20,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
    fontFamily: roofiTypography.fontFamily.display,
  },
  metricLabel: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.body,
  },
  section: { gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: roofiTypography.fontFamily.display,
  },
  loadingCard: {
    borderRadius: 22,
    paddingVertical: 32,
    alignItems: 'center',
  },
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
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  listCard: {
    borderRadius: 22,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  listRowCopy: { flex: 1, gap: 2 },
  listTitle: {
    fontSize: 16,
    fontFamily: roofiTypography.fontFamily.display,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  statusText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: { opacity: 0.85 },
});
