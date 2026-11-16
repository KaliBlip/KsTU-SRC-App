import { router } from 'expo-router';
import {
  Flame,
  GraduationCap,
  HeartHandshake,
  MapPin,
  Megaphone,
} from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnnouncementCard } from '@/components/AnnouncementCard';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useNoticeBoard, useTrendingNews } from '@/hooks/use-announcements';
import { firstName, formatIndexNumber } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const QUICK_ACTIONS = [
  {
    label: 'Notice Board',
    href: '/(app)/(hub)/notices',
    icon: Megaphone,
    tone: 'personal' as const,
  },
  {
    label: 'Trending',
    href: '/(app)/(hub)/trending',
    icon: Flame,
    tone: 'gold' as const,
  },
  {
    label: 'Campus Map',
    href: '/(app)/(hub)/map',
    icon: MapPin,
    tone: 'sage' as const,
  },
  {
    label: 'Scholarships',
    href: '/(app)/scholarships',
    icon: GraduationCap,
    tone: 'personal' as const,
  },
  {
    label: 'Claims',
    href: '/(app)/claims',
    icon: HeartHandshake,
    tone: 'company' as const,
  },
];

export default function HubHomeScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const user = useAuthStore((s) => s.user);
  const noticesQuery = useNoticeBoard();
  const trendingQuery = useTrendingNews();

  const latestNotices = (noticesQuery.data?.pages[0]?.data ?? []).slice(0, 2);
  const latestTrending = (trendingQuery.data?.pages[0]?.data ?? []).slice(0, 2);

  const refreshing = noticesQuery.isRefetching || trendingQuery.isRefetching;
  const handleRefresh = () => {
    void noticesQuery.refetch();
    void trendingQuery.refetch();
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top']}>
      <TopHeader
        title={`Hi, ${firstName(user?.name) || 'Student'}`}
        subtitle="KsTU SRC · Campus Hub"
        rightSlot={
          <Pressable
            onPress={() => router.push('/(app)/profile')}
            style={[
              styles.levelPill,
              { backgroundColor: brandPalette.golden },
            ]}>
            <Text
              style={[
                styles.levelPillText,
                {
                  color: brandPalette.chineseBlack,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              {user?.current_level ? `L${user.current_level}` : 'SRC'}
            </Text>
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: BottomTabInset + 24 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.primary}
          />
        }
        showsVerticalScrollIndicator={false}>
        {/* Hero Student Banner */}
        <View style={styles.paddedSection}>
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: isDark
                  ? brandPalette.ultramarineBlue
                  : brandPalette.chineseBlack,
              },
            ]}>
            <Text
              style={[
                styles.heroLabel,
                { fontFamily: roofiTypography.fontFamily.bodyBold },
              ]}>
              STUDENT PORTAL PASS
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.heroName,
                { fontFamily: roofiTypography.fontFamily.display },
              ]}>
              {user?.name?.trim() || 'KsTU Student'}
            </Text>
            <Text
              style={[
                styles.heroProgram,
                {
                  color: isDark ? '#EBF1FF' : '#B4B6BE',
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              {user?.program_name || 'Kumasi Technical University'}
            </Text>
            <View style={styles.heroFooter}>
              <Text
                style={[
                  styles.heroIndex,
                  { fontFamily: roofiTypography.fontFamily.mono },
                ]}>
                {formatIndexNumber(user?.index_no) || user?.email || '—'}
              </Text>
              <View
                style={[
                  styles.activeChip,
                  {
                    backgroundColor: isDark
                      ? brandPalette.chineseBlack
                      : brandPalette.ultramarineBlue,
                  },
                ]}>
                <Text
                  style={[
                    styles.activeChipText,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  ACTIVE
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Horizontal Quick Access Strip */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickStrip}>
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            const palette = theme[action.tone];
            return (
              <Pressable
                key={action.href}
                onPress={() => router.push(action.href as never)}
                style={({ pressed }) => [pressed && styles.pressed]}>
                <SurfaceCard style={styles.quickPill}>
                  <View
                    style={[
                      styles.iconWrap,
                      {
                        backgroundColor: palette.surface,
                        borderColor: palette.edge,
                      },
                    ]}>
                    <Icon size={17} color={palette.ink} strokeWidth={1.8} />
                  </View>
                  <Text
                    style={[
                      styles.quickLabel,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    {action.label}
                  </Text>
                </SurfaceCard>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Latest Notice Board (continuous edge-to-edge feed) */}
        <View style={styles.feedSection}>
          <View style={styles.sectionHeaderRow}>
            <Text
              style={[
                styles.sectionTitle,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.display,
                },
              ]}>
              Latest Notices
            </Text>
            <Pressable onPress={() => router.push('/(app)/(hub)/notices')}>
              <Text
                style={[
                  styles.seeAll,
                  {
                    color: theme.primary,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                See All
              </Text>
            </Pressable>
          </View>

          {noticesQuery.isLoading ? (
            <ActivityIndicator color={theme.primary} />
          ) : (
            latestNotices.map((item) => (
              <AnnouncementCard key={item.id} item={item} />
            ))
          )}
        </View>

        {/* Trending News (continuous edge-to-edge feed) */}
        <View style={styles.feedSection}>
          <View style={styles.sectionHeaderRow}>
            <Text
              style={[
                styles.sectionTitle,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.display,
                },
              ]}>
              Trending News
            </Text>
            <Pressable onPress={() => router.push('/(app)/(hub)/trending')}>
              <Text
                style={[
                  styles.seeAll,
                  {
                    color: theme.primary,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                See All
              </Text>
            </Pressable>
          </View>

          {trendingQuery.isLoading ? (
            <ActivityIndicator color={theme.primary} />
          ) : (
            latestTrending.map((item) => (
              <AnnouncementCard key={item.id} item={item} />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    paddingTop: roofiSpacing[2],
    gap: roofiSpacing[4],
  },
  paddedSection: {
    paddingHorizontal: roofiSpacing[5],
  },
  levelPill: {
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
  },
  levelPillText: {
    fontSize: 12,
    letterSpacing: 0.4,
  },
  heroCard: {
    borderRadius: roofiRadii['2xl'],
    padding: roofiSpacing[5],
    gap: roofiSpacing[1],
  },
  heroLabel: {
    color: brandPalette.golden,
    fontSize: 11,
    letterSpacing: 1,
  },
  heroName: {
    color: '#FFFFFF',
    fontSize: 24,
    lineHeight: 30,
    marginTop: 2,
  },
  heroProgram: {
    color: '#B4B6BE',
    fontSize: 13,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: roofiSpacing[4],
  },
  heroIndex: {
    color: '#EFEFEF',
    fontSize: 13,
  },
  activeChip: {
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  activeChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    letterSpacing: 0.6,
  },
  quickStrip: {
    paddingHorizontal: roofiSpacing[5],
    gap: roofiSpacing[2],
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: roofiSpacing[2],
    borderRadius: roofiRadii.pill,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: { fontSize: 13 },
  feedSection: {
    gap: 0,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: roofiSpacing[2],
  },
  sectionTitle: { fontSize: 20 },
  seeAll: { fontSize: 13 },
  pressed: { opacity: 0.78 },
});
