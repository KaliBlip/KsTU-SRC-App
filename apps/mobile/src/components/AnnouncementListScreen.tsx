import { useMemo } from 'react';
import type { UseInfiniteQueryResult, InfiniteData } from '@tanstack/react-query';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Announcement, Paginator } from '@/api/types';
import { AnnouncementCard } from '@/components/AnnouncementCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
import { BottomTabInset, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { useTheme } from '@/theme/useTheme';

type Props = {
  title: string;
  subtitle: string;
  leftMode?: 'menu' | 'back' | 'none';
  query: UseInfiniteQueryResult<InfiniteData<Paginator<Announcement>>, Error>;
};

const HIDE_SCROLL_THRESHOLD = 18;
const SHOW_SCROLL_THRESHOLD = 12;

export function AnnouncementListScreen({
  title,
  subtitle,
  leftMode = 'menu',
  query,
}: Props) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { refreshing, onRefresh } = useManualRefresh(() => query.refetch());
  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;
  const headerHideOffset = topInset + 16;

  const lastScrollY = useSharedValue(0);
  const accumulatedDy = useSharedValue(0);
  const isHeaderHidden = useSharedValue(0);
  const headerProgress = useSharedValue(1);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      if (reduceMotion) {
        if (isHeaderHidden.value !== 0) {
          isHeaderHidden.value = 0;
          headerProgress.value = 1;
        }
        return;
      }
      const currentY = Math.max(0, event.contentOffset.y);
      const dy = currentY - lastScrollY.value;
      lastScrollY.value = currentY;

      // Always keep the header visible near the top (including pull-to-refresh bounce)
      if (currentY <= 20) {
        accumulatedDy.value = 0;
        if (isHeaderHidden.value === 1) {
          isHeaderHidden.value = 0;
          headerProgress.value = withTiming(1, {
            duration: 220,
            easing: Easing.out(Easing.cubic),
          });
        }
        return;
      }

      // Ignore bottom overscroll bounce so the header does not flicker at list end
      const maxScrollY = Math.max(
        0,
        event.contentSize.height - event.layoutMeasurement.height,
      );
      if (maxScrollY > 0 && currentY >= maxScrollY - 4) {
        return;
      }

      if (
        (dy > 0 && accumulatedDy.value < 0) ||
        (dy < 0 && accumulatedDy.value > 0)
      ) {
        accumulatedDy.value = dy;
      } else {
        accumulatedDy.value += dy;
      }

      if (
        accumulatedDy.value > HIDE_SCROLL_THRESHOLD &&
        isHeaderHidden.value === 0
      ) {
        isHeaderHidden.value = 1;
        accumulatedDy.value = 0;
        headerProgress.value = withTiming(0, {
          duration: 240,
          easing: Easing.out(Easing.cubic),
        });
      } else if (
        accumulatedDy.value < -SHOW_SCROLL_THRESHOLD &&
        isHeaderHidden.value === 1
      ) {
        isHeaderHidden.value = 0;
        accumulatedDy.value = 0;
        headerProgress.value = withTiming(1, {
          duration: 220,
          easing: Easing.out(Easing.cubic),
        });
      }
    },
  });

  const headerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          headerProgress.value,
          [0, 1],
          [-headerHideOffset, 0],
        ),
      },
    ],
    opacity: interpolate(headerProgress.value, [0, 0.35, 1], [0, 0.25, 1]),
  }));

  const items = useMemo(() => {
    const raw = query.data?.pages.flatMap((page) => page.data) ?? [];
    const seen = new Set<number>();
    return raw.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [query.data?.pages]);

  const handleEndReached = () => {
    if (query.hasNextPage && !query.isFetchingNextPage) {
      void query.fetchNextPage();
    }
  };

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title={title}
        subtitle={subtitle}
        leftMode={leftMode}
        animatedStyle={headerAnimatedStyle}
      />

      <Animated.FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <AnnouncementCard item={item} />}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: topInset, paddingBottom: BottomTabInset + 24 },
        ]}
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            progressViewOffset={topInset}
          />
        }
        ListEmptyComponent={
          query.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : query.isError ? (
            <ErrorRetryState
              message={query.error.message}
              onRetry={() => void query.refetch()}
            />
          ) : (
            <EmptyState
              title="No announcements yet"
              description="New SRC notices and campus updates will show up here as soon as they are published."
              mascotState="empty"
            />
          )
        }
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <View style={styles.footer}>
              <ActivityIndicator color={theme.primary} />
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingTop: 0,
    gap: 0,
  },
  center: {
    paddingVertical: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  footer: {
    paddingVertical: roofiSpacing[4],
    alignItems: 'center',
  },
});
