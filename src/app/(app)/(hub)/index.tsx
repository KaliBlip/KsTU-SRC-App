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
import { NoticeStoriesStrip } from '@/components/NoticeStoriesStrip';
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
import { firstName } from '@/lib/format';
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
  const user = useAuthStore((s) => s.user);
  const noticesQuery = useNoticeBoard();
  const trendingQuery = useTrendingNews();

  const noticeStories = noticesQuery.data?.pages[0]?.data ?? [];
  const latestTrending = trendingQuery.data?.pages[0]?.data ?? [];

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
        {/* WhatsApp Status-style Notices Strip */}
        <NoticeStoriesStrip
          notices={noticeStories}
          isLoading={noticesQuery.isLoading}
        />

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

        {/* Continuous Instagram-style Trending News Feed */}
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
  levelPill: {
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
  },
  levelPillText: {
    fontSize: 12,
    letterSpacing: 0.4,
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
    paddingHorizontal: roofiSpacing[5],
    paddingVertical: roofiSpacing[2],
  },
  sectionTitle: { fontSize: 20 },
  seeAll: { fontSize: 13 },
  pressed: { opacity: 0.78 },
});
