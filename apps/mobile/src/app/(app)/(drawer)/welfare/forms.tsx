import { StatusBar } from 'expo-status-bar';
import { Download, FileText } from '@/components/ui/icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ApplicationType } from '@/api/types';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import {
  BottomTabInset,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { useClaimTypes, useScholarshipTypes } from '@/hooks/use-services';
import { downloadAndSharePdf } from '@/lib/files';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

type FormsFilter = 'all' | 'scholarship' | 'claim';

type FormEntry = ApplicationType & {
  kind: 'scholarship' | 'claim';
  uniqueKey: string;
};

export default function WelfareFormsScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<FormsFilter>('all');
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = CARD_SHADOW;

  const scholarshipTypes = useScholarshipTypes();
  const claimTypes = useClaimTypes();

  const { refreshing, onRefresh } = useManualRefresh(() =>
    Promise.all([scholarshipTypes.refetch(), claimTypes.refetch()]),
  );

  const items = useMemo<FormEntry[]>(() => {
    const sch: FormEntry[] = (scholarshipTypes.data ?? []).map((item) => ({
      ...item,
      kind: 'scholarship',
      uniqueKey: `sch-${item.id}`,
    }));
    const clm: FormEntry[] = (claimTypes.data ?? []).map((item) => ({
      ...item,
      kind: 'claim',
      uniqueKey: `clm-${item.id}`,
    }));
    const all = [...sch, ...clm];
    if (filter === 'all') return all;
    return all.filter((item) => item.kind === filter);
  }, [scholarshipTypes.data, claimTypes.data, filter]);

  const handleDownload = async (item: FormEntry) => {
    if (!item.pdf_file_url) {
      toast.warning(
        'No PDF Available',
        'This programme does not have a form attached.',
      );
      return;
    }
    try {
      setDownloadingKey(item.uniqueKey);
      await downloadAndSharePdf(item.pdf_file_url, item.name);
      toast.success('Form Ready', `${item.name} downloaded.`);
    } catch (err) {
      toast.error(
        'Download Failed',
        err instanceof Error ? err.message : 'Could not download PDF.',
      );
    } finally {
      setDownloadingKey(null);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <FlatList
        data={items}
        keyExtractor={(item) => item.uniqueKey}
        contentContainerStyle={[
          styles.listContent,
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
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.foreground }]}>
                Application Forms
              </Text>
            </View>

            <View style={styles.filterRow}>
              {(
                [
                  { key: 'all', label: 'All Forms' },
                  { key: 'scholarship', label: 'Scholarships' },
                  { key: 'claim', label: 'Insurance' },
                ] as const
              ).map((opt) => {
                const active = filter === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setFilter(opt.key)}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active
                          ? isDark
                            ? '#FFFFFF'
                            : '#141416'
                          : cardBg,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.filterText,
                        {
                          color: active
                            ? isDark
                              ? '#111111'
                              : '#FFFFFF'
                            : theme.secondary,
                        },
                      ]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isBusy = downloadingKey === item.uniqueKey;
          const hasPdf = Boolean(item.pdf_file_url);
          const isScholarship = item.kind === 'scholarship';
          const tone = isScholarship ? theme.personal : theme.sage;
          const btnBg = hasPdf
            ? isDark
              ? '#FFFFFF'
              : '#111111'
            : theme.surfaceSubtle;
          const btnFg = hasPdf
            ? isDark
              ? '#111111'
              : '#FFFFFF'
            : theme.mutedText;

          return (
            <View style={[styles.card, { backgroundColor: cardBg }, cardBorder]}>
              <View style={styles.cardTop}>
                <View style={[styles.iconBox, { backgroundColor: tone.surface }]}>
                  <FileText size={20} color={tone.ink} strokeWidth={1.9} />
                </View>

                <View style={styles.info}>
                  <View style={styles.tagRow}>
                    <Text style={[styles.pdfBadge, { color: theme.mutedText }]}>
                      PDF
                    </Text>
                  </View>

                  <Text style={[styles.name, { color: theme.foreground }]}>
                    {item.name}
                  </Text>

                  {item.description ? (
                    <Text style={[styles.desc, { color: theme.secondary }]}>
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
                  { backgroundColor: btnBg },
                  (pressed || isBusy) && styles.pressed,
                ]}>
                {isBusy ? (
                  <ActivityIndicator size="small" color={btnFg} />
                ) : (
                  <>
                    <Download size={16} color={btnFg} strokeWidth={2} />
                    <Text style={[styles.downloadText, { color: btnFg }]}>
                      {hasPdf ? 'Download PDF' : 'PDF unavailable'}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          (filter === 'scholarship'
            ? scholarshipTypes.isLoading
            : filter === 'claim'
              ? claimTypes.isLoading
              : scholarshipTypes.isLoading || claimTypes.isLoading) ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : (filter === 'scholarship'
              ? scholarshipTypes.isError
              : filter === 'claim'
                ? claimTypes.isError
                : scholarshipTypes.isError || claimTypes.isError) ? (
            <ErrorRetryState
              message="Could not load downloadable forms."
              onRetry={() =>
                void (filter === 'scholarship'
                  ? scholarshipTypes.refetch()
                  : filter === 'claim'
                    ? claimTypes.refetch()
                    : Promise.all([scholarshipTypes.refetch(), claimTypes.refetch()]))
              }
            />
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: cardBg }, cardBorder]}>
              <EmptyState
                compact
                title="No forms yet"
                description="Downloadable PDF forms for this category will appear here."
              />
            </View>
          )
        }
      />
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
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    gap: 14,
  },
  headerBlock: {
    gap: 16,
    marginBottom: 4,
  },
  header: { gap: 4 },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    fontFamily: roofiTypography.fontFamily.display,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
  },
  filterText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  card: {
    borderRadius: 22,
    padding: 18,
    gap: 16,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 5 },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  pdfBadge: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.mono,
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: roofiTypography.fontFamily.display,
  },
  desc: {
    fontSize: 14,
    lineHeight: 19,
    fontFamily: roofiTypography.fontFamily.body,
  },
  downloadBtn: {
    minHeight: 48,
    borderRadius: roofiRadii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyCard: {
    borderRadius: 22,
    borderCurve: 'continuous',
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
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  pressed: { opacity: 0.84 },
});
