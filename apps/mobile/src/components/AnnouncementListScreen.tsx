import { useMemo } from 'react';
import type { UseInfiniteQueryResult, InfiniteData } from '@tanstack/react-query';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Announcement, Paginator } from '@/api/types';
import { AnnouncementCard } from '@/components/AnnouncementCard';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
import { BottomTabInset, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { useTheme } from '@/theme/useTheme';

type Props = {
  title: string;
  subtitle: string;
  query: UseInfiniteQueryResult<InfiniteData<Paginator<Announcement>>, Error>;
};

export function AnnouncementListScreen({ title, subtitle, query }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { refreshing, onRefresh } = useManualRefresh(() => query.refetch());
  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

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
      <TopHeader floating title={title} subtitle={subtitle} />

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => <AnnouncementCard item={item} />}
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
            <View style={styles.center}>
              <Text
                style={[
                  styles.emptyText,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                No announcements found.
              </Text>
            </View>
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
