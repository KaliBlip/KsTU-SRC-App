import { useCallback, useMemo, useRef } from 'react';
import type { UseInfiniteQueryResult, InfiniteData } from '@tanstack/react-query';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Announcement, Paginator } from '@/api/types';
import { AnnouncementCard } from '@/components/AnnouncementCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { TopHeader } from '@/components/ui/TopHeader';
import { BottomTabInset, roofiSpacing } from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { useScrollHeader } from '@/hooks/use-scroll-header';
import { useTabScrollToTop } from '@/lib/tab-scroll-top';
import { useTheme } from '@/theme/useTheme';

type Props = {
  title: string;
  subtitle?: string;
  leftMode?: 'menu' | 'back' | 'none';
  scrollTopTabName?: string;
  query: UseInfiniteQueryResult<InfiniteData<Paginator<Announcement>>, Error>;
};

export function AnnouncementListScreen({
  title,
  subtitle,
  leftMode = 'menu',
  scrollTopTabName,
  query,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const listRef = useRef<{ scrollToOffset: (opts: { offset: number; animated?: boolean }) => void } | null>(null);
  const { refreshing, onRefresh } = useManualRefresh(() => query.refetch());
  const { topInset, onScroll, animatedStyle: headerAnimatedStyle } =
    useScrollHeader();

  useTabScrollToTop(
    scrollTopTabName,
    useCallback(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
    }, []),
  );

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
        ref={(node) => {
          listRef.current = node as unknown as {
            scrollToOffset: (opts: { offset: number; animated?: boolean }) => void;
          } | null;
        }}
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <AnnouncementCard item={item} />}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingTop: topInset,
            paddingBottom:
              leftMode === 'back'
                ? Math.max(insets.bottom, 16) + 24
                : BottomTabInset + 24,
          },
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
