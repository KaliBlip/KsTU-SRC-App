import { Download, FileText } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ApplicationType } from '@/api/types';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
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
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<FormsFilter>('all');
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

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
      toast.warning('No PDF Available', 'This programme does not have a form attached.');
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

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title="Application Forms"
        subtitle="Scholarships & Claims · PDF Downloads"
      />

      <FlatList
        data={items}
        keyExtractor={(item) => item.uniqueKey}
        contentContainerStyle={[
          styles.listContent,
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
        }
        ListHeaderComponent={
          <View style={styles.filterRow}>
            {(
              [
                { key: 'all', label: 'All Forms' },
                { key: 'scholarship', label: 'Scholarships' },
                { key: 'claim', label: 'Insurance Claims' },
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
                      backgroundColor: active ? theme.primary : theme.surface,
                      borderColor: active ? theme.primary : theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.filterText,
                      {
                        color: active ? '#FFFFFF' : theme.foreground,
                        fontFamily: active
                          ? roofiTypography.fontFamily.bodyBold
                          : roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        }
        renderItem={({ item }) => {
          const isBusy = downloadingKey === item.uniqueKey;
          const hasPdf = Boolean(item.pdf_file_url);
          return (
            <SurfaceCard style={styles.card}>
              <View style={styles.row}>
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor:
                        item.kind === 'scholarship'
                          ? theme.personal.surface
                          : theme.company.surface,
                    },
                  ]}>
                  <FileText
                    size={20}
                    color={
                      item.kind === 'scholarship' ? theme.primary : theme.company.ink
                    }
                    strokeWidth={1.8}
                  />
                </View>
                <View style={styles.info}>
                  <Text
                    style={[
                      styles.kindTag,
                      {
                        color:
                          item.kind === 'scholarship'
                            ? theme.primary
                            : theme.company.ink,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    {item.kind === 'scholarship' ? 'SCHOLARSHIP FORM' : 'INSURANCE FORM'}
                  </Text>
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
                disabled={!hasPdf || isBusy}
                onPress={() => void handleDownload(item)}
                style={({ pressed }) => [
                  styles.downloadBtn,
                  {
                    backgroundColor: hasPdf ? theme.primary : theme.surfaceSubtle,
                  },
                  (pressed || isBusy) && styles.pressed,
                ]}>
                {isBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Download
                      size={16}
                      color={hasPdf ? '#FFFFFF' : theme.mutedText}
                      strokeWidth={2}
                    />
                    <Text
                      style={[
                        styles.downloadText,
                        {
                          color: hasPdf ? '#FFFFFF' : theme.mutedText,
                          fontFamily: roofiTypography.fontFamily.bodyBold,
                        },
                      ]}>
                      {hasPdf ? 'Download PDF Form' : 'No PDF Attached'}
                    </Text>
                  </>
                )}
              </Pressable>
            </SurfaceCard>
          );
        }}
        ListEmptyComponent={
          scholarshipTypes.isLoading || claimTypes.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : (
            <SurfaceCard style={styles.emptyCard}>
              <Text
                style={[
                  styles.emptyText,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                No downloadable forms available yet.
              </Text>
            </SurfaceCard>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  listContent: {
    paddingHorizontal: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: roofiSpacing[1],
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  filterText: { fontSize: 12 },
  card: { padding: roofiSpacing[4], gap: roofiSpacing[4] },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: roofiSpacing[3] },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1, gap: 3 },
  kindTag: { fontSize: 10, letterSpacing: 0.6 },
  name: { fontSize: 16, lineHeight: 21 },
  desc: { fontSize: 13, lineHeight: 18 },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: roofiRadii.pill,
  },
  downloadText: { fontSize: 13 },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyCard: { padding: roofiSpacing[6], alignItems: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center' },
  pressed: { opacity: 0.78 },
});
