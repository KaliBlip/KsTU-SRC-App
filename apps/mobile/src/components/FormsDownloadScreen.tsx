import type { UseQueryResult } from '@tanstack/react-query';
import { Download, FileText } from '@/components/ui/icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ApplicationType } from '@/api/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { downloadAndSharePdf } from '@/lib/files';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

type Props = {
  title: string;
  subtitle: string;
  query: UseQueryResult<ApplicationType[], Error>;
};

export function FormsDownloadScreen({ title, subtitle, query }: Props) {
  const theme = useTheme();
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const { refreshing, onRefresh } = useManualRefresh(() => query.refetch());

  const handleDownload = async (item: ApplicationType) => {
    if (!item.pdf_file_url) {
      toast.warning('No PDF Available', 'This programme does not have a form attached.');
      return;
    }
    try {
      setDownloadingId(item.id);
      await downloadAndSharePdf(item.pdf_file_url, item.name);
      toast.success('Form Ready', `${item.name} downloaded.`);
    } catch (err) {
      toast.error(
        'Download Failed',
        err instanceof Error ? err.message : 'Could not download PDF.',
      );
    } finally {
      setDownloadingId(null);
    }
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
          const isBusy = downloadingId === item.id;
          const hasPdf = Boolean(item.pdf_file_url);
          const buttonColor = hasPdf ? theme.foreground : theme.surfaceSubtle;
          const contentColor = hasPdf ? theme.background : theme.mutedText;

          return (
            <SurfaceCard style={styles.card}>
              <View style={styles.row}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: theme.personal.surface },
                  ]}>
                  <FileText size={20} color={theme.primary} strokeWidth={1.8} />
                </View>
                <View style={styles.info}>
                  <Text
                    style={[
                      styles.name,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.display,
                      },
                    ]}>
                    {item.name}
                  </Text>
                  {item.description ? (
                    <Text
                      style={[
                        styles.desc,
                        {
                          color: theme.secondary,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  isBusy
                    ? 'Preparing PDF'
                    : hasPdf
                      ? `Download ${item.name} PDF`
                      : 'PDF unavailable'
                }
                disabled={!hasPdf || isBusy}
                onPress={() => void handleDownload(item)}
                style={({ pressed }) => [
                  styles.downloadBtn,
                  {
                    backgroundColor: buttonColor,
                  },
                  (pressed || isBusy) && styles.pressed,
                ]}>
                {isBusy ? (
                  <ActivityIndicator size="small" color={contentColor} />
                ) : (
                  <>
                    <Download
                      size={16}
                      color={contentColor}
                      strokeWidth={2}
                    />
                    <Text
                      style={[
                        styles.btnText,
                        {
                          color: contentColor,
                          fontFamily: roofiTypography.fontFamily.bodyBold,
                        },
                      ]}>
                      {hasPdf ? 'Download PDF' : 'PDF unavailable'}
                    </Text>
                  </>
                )}
              </Pressable>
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
            <EmptyState
              title="No downloadable forms yet"
              description="Official SRC scholarship and insurance PDF forms will appear here once published."
            />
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
  card: { gap: roofiSpacing[4] },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: roofiSpacing[3],
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 4 },
  name: { fontSize: 17, lineHeight: 22 },
  desc: { fontSize: 14, lineHeight: 20 },
  downloadBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: roofiRadii.xl,
  },
  btnText: { fontSize: 14 },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyText: { fontSize: 14 },
  pressed: { opacity: 0.78 },
});
