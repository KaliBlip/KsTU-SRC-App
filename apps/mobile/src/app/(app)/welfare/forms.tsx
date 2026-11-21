import { StatusBar } from 'expo-status-bar';
import { Download, FileText, FolderOpen } from 'lucide-react-native';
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

type FormsFilter = 'all' | 'scholarship' | 'claim';

type FormEntry = ApplicationType & {
  kind: 'scholarship' | 'claim';
  uniqueKey: string;
};

export default function WelfareFormsScreen() {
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
    <View style={styles.root}>
      <StatusBar style="dark" />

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
            tintColor="#1E45FB"
          />
        }
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>Scholarships &amp; Claims · PDFs</Text>
              <Text style={styles.title}>Application Forms</Text>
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
                      active && styles.filterPillActive,
                    ]}>
                    <Text
                      style={[
                        styles.filterText,
                        active && styles.filterTextActive,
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
          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: isScholarship ? '#EEF2FF' : '#ECFDF5',
                    },
                  ]}>
                  <FileText
                    size={20}
                    color={isScholarship ? '#1E45FB' : '#059669'}
                    strokeWidth={1.9}
                  />
                </View>

                <View style={styles.info}>
                  <View style={styles.tagRow}>
                    <View
                      style={[
                        styles.kindPill,
                        {
                          backgroundColor: isScholarship ? '#EEF2FF' : '#ECFDF5',
                        },
                      ]}>
                      <Text
                        style={[
                          styles.kindText,
                          { color: isScholarship ? '#1E45FB' : '#059669' },
                        ]}>
                        {isScholarship ? 'Scholarship form' : 'Insurance form'}
                      </Text>
                    </View>
                    <Text style={styles.pdfBadge}>PDF</Text>
                  </View>

                  <Text style={styles.name}>{item.name}</Text>

                  {item.description ? (
                    <Text style={styles.desc}>{item.description}</Text>
                  ) : null}
                </View>
              </View>

              <Pressable
                disabled={!hasPdf || isBusy}
                onPress={() => void handleDownload(item)}
                style={({ pressed }) => [
                  styles.downloadBtn,
                  !hasPdf && styles.downloadBtnDisabled,
                  (pressed || isBusy) && styles.pressed,
                ]}>
                {isBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Download
                      size={16}
                      color={hasPdf ? '#FFFFFF' : '#94A3B8'}
                      strokeWidth={2}
                    />
                    <Text
                      style={[
                        styles.downloadText,
                        !hasPdf && styles.downloadTextDisabled,
                      ]}>
                      {hasPdf ? 'Download PDF Form' : 'No PDF Attached'}
                    </Text>
                  </>
                )}
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          scholarshipTypes.isLoading || claimTypes.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color="#1E45FB" />
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <FolderOpen size={20} color="#64748B" strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>No forms yet</Text>
              <Text style={styles.emptyText}>
                Downloadable PDF forms for this category will appear here.
              </Text>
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
  root: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    gap: 14,
  },
  headerBlock: {
    gap: 16,
    marginBottom: 4,
  },
  header: {
    gap: 4,
  },
  eyebrow: {
    fontSize: 12,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    color: '#0F172A',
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
    backgroundColor: '#FFFFFF',
    ...CARD_SHADOW,
  },
  filterPillActive: {
    backgroundColor: '#141416',
  },
  filterText: {
    fontSize: 13,
    color: '#475569',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    gap: 16,
    ...CARD_SHADOW,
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 5,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kindPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: roofiRadii.pill,
  },
  kindText: {
    fontSize: 11,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pdfBadge: {
    fontSize: 11,
    color: '#94A3B8',
    fontFamily: roofiTypography.fontFamily.mono,
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.body,
  },
  downloadBtn: {
    height: 46,
    borderRadius: roofiRadii.pill,
    backgroundColor: '#111111',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadBtnDisabled: {
    backgroundColor: '#F1F5F9',
  },
  downloadText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  downloadTextDisabled: {
    color: '#94A3B8',
  },
  center: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 8,
    ...CARD_SHADOW,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  pressed: {
    opacity: 0.84,
  },
});
