import type { UseQueryResult } from '@tanstack/react-query';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { useTheme } from '@/theme/useTheme';

export type StatusListItem = {
  id: number;
  title: string;
  subtitle?: string | null;
  status: string | null;
  rejectionReason?: string | null;
  createdAt: string;
};

type Props = {
  title: string;
  subtitle: string;
  emptyMessage: string;
  query: UseQueryResult<StatusListItem[], Error>;
};

export function ApplicationStatusScreen({
  title,
  subtitle,
  emptyMessage,
  query,
}: Props) {
  const theme = useTheme();
  const { refreshing, onRefresh } = useManualRefresh(() => query.refetch());

  const badgeStyleFor = (raw?: string | null) => {
    const normalized = (raw ?? 'pending').toLowerCase();
    if (normalized.includes('approv')) {
      return {
        bg: theme.successSurface,
        text: theme.success,
        label: raw ?? 'Approved',
      };
    }
    if (normalized.includes('reject') || normalized.includes('declin')) {
      return {
        bg: theme.errorSurface,
        text: theme.error,
        label: raw ?? 'Rejected',
      };
    }
    return {
      bg: theme.gold.surface,
      text: theme.gold.ink,
      label: raw ?? 'Pending',
    };
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top']}>
      <TopHeader title={title} subtitle={subtitle} />

      <FlatList
        data={query.data ?? []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: BottomTabInset + 24 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
          />
        }
        renderItem={({ item }) => {
          const badge = badgeStyleFor(item.status);
          return (
            <SurfaceCard style={styles.card}>
              <View style={styles.topRow}>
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
                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text
                    style={[
                      styles.badgeText,
                      {
                        color: badge.text,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    {badge.label.toUpperCase()}
                  </Text>
                </View>
              </View>

              {item.subtitle ? (
                <Text
                  style={[
                    styles.itemSub,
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

              <Text
                style={[
                  styles.dateText,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.mono,
                  },
                ]}>
                Submitted {item.createdAt.slice(0, 10)}
              </Text>
            </SurfaceCard>
          );
        }}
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
                {emptyMessage}
              </Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[2],
    gap: roofiSpacing[3],
  },
  card: { gap: roofiSpacing[2] },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: roofiSpacing[2],
  },
  itemTitle: { fontSize: 17, flex: 1 },
  badge: {
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  badgeText: { fontSize: 10, letterSpacing: 0.5 },
  itemSub: { fontSize: 13 },
  reasonBox: {
    padding: roofiSpacing[3],
    borderRadius: roofiRadii.lg,
  },
  reasonText: { fontSize: 12 },
  dateText: { fontSize: 11, marginTop: 2 },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center' },
});
