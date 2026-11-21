import { StatusBar } from 'expo-status-bar';
import {
  Download,
  ExternalLink,
  FileText,
  FolderDown,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatResourceSize } from '@/api/resources';
import type { ApplicationType } from '@/api/types';
import { ResourceCard } from '@/components/ResourceCard';
import {
  BottomTabInset,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import {
  useCampusResources,
  useIncrementResourceDownload,
  useOfflineResources,
} from '@/hooks/use-resources';
import { useClaimTypes, useScholarshipTypes } from '@/hooks/use-services';
import { downloadAndSharePdf } from '@/lib/files';
import {
  openOfflineEntry,
  type SavedOfflineResource,
} from '@/lib/resource-cache';
import { toast } from '@/lib/toast';

type LibrarySegment = 'campus' | 'forms' | 'offline';

type WelfareFormEntry = ApplicationType & {
  kind: 'scholarship' | 'claim';
  uniqueKey: string;
};

export default function ResourceLibraryScreen() {
  const insets = useSafeAreaInsets();
  const [segment, setSegment] = useState<LibrarySegment>('campus');
  const [search, setSearch] = useState('');
  const [downloadingFormKey, setDownloadingFormKey] = useState<string | null>(
    null,
  );

  const resourcesQuery = useCampusResources({
    categories: ['timetables', 'other'],
    search: search.trim() || undefined,
  });
  const scholarshipTypes = useScholarshipTypes();
  const claimTypes = useClaimTypes();
  const offline = useOfflineResources();
  const incrementDownload = useIncrementResourceDownload();

  const { refreshing, onRefresh } = useManualRefresh(() =>
    Promise.all([
      resourcesQuery.refetch(),
      scholarshipTypes.refetch(),
      claimTypes.refetch(),
      offline.refetch(),
    ]),
  );

  const campusItems = resourcesQuery.data ?? [];
  const offlineMap = useMemo(
    () => new Map(offline.items.map((item) => [item.id, item])),
    [offline.items],
  );

  const welfareForms = useMemo<WelfareFormEntry[]>(() => {
    const sch: WelfareFormEntry[] = (scholarshipTypes.data ?? []).map(
      (item) => ({
        ...item,
        kind: 'scholarship',
        uniqueKey: `sch-${item.id}`,
      }),
    );
    const clm: WelfareFormEntry[] = (claimTypes.data ?? []).map((item) => ({
      ...item,
      kind: 'claim',
      uniqueKey: `clm-${item.id}`,
    }));
    const all = [...sch, ...clm];
    if (!search.trim()) return all;
    const q = search.trim().toLowerCase();
    return all.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.description ?? '').toLowerCase().includes(q),
    );
  }, [scholarshipTypes.data, claimTypes.data, search]);

  const filteredOffline = useMemo(() => {
    if (!search.trim()) return offline.items;
    const q = search.trim().toLowerCase();
    return offline.items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.course_code ?? '').toLowerCase().includes(q) ||
        item.file_name.toLowerCase().includes(q),
    );
  }, [offline.items, search]);

  const handleOpenSaved = async (entry: SavedOfflineResource) => {
    try {
      await openOfflineEntry(entry);
    } catch (err) {
      Alert.alert(
        'Could not open saved file',
        err instanceof Error ? err.message : 'Please try again.',
      );
    }
  };

  const handleDownloadForm = async (item: WelfareFormEntry) => {
    if (!item.pdf_file_url) {
      toast.warning(
        'No PDF Available',
        'This programme does not have a form attached.',
      );
      return;
    }
    try {
      setDownloadingFormKey(item.uniqueKey);
      await downloadAndSharePdf(item.pdf_file_url, item.name);
      toast.success('Form Ready', `${item.name} downloaded.`);
    } catch (err) {
      toast.error(
        'Download Failed',
        err instanceof Error ? err.message : 'Could not download PDF.',
      );
    } finally {
      setDownloadingFormKey(null);
    }
  };

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Timetables, Forms &amp; Saved Offline</Text>
        <Text style={styles.title}>Library</Text>
      </View>

      {/* Segmented Switch */}
      <View style={styles.segmented}>
        {(
          [
            { key: 'campus', label: `Docs (${campusItems.length})` },
            { key: 'forms', label: `Forms (${welfareForms.length})` },
            { key: 'offline', label: `Saved (${offline.items.length})` },
          ] as const
        ).map((tab) => {
          const active = segment === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setSegment(tab.key)}
              style={[styles.segmentBtn, active && styles.segmentBtnActive]}>
              <Text
                style={[
                  styles.segmentLabel,
                  active && styles.segmentLabelActive,
                ]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Search */}
      <View style={styles.searchBox}>
        <Search size={18} color="#94A3B8" strokeWidth={1.9} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={
            segment === 'campus'
              ? 'Search timetables, calendars, guides...'
              : segment === 'forms'
                ? 'Search scholarship & insurance claim forms...'
                : 'Search your offline downloads...'
          }
          placeholderTextColor="#94A3B8"
          style={styles.searchInput}
          returnKeyType="search"
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <X size={16} color="#94A3B8" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const listPadding = {
    paddingTop: Math.max(insets.top, 16) + 12,
    paddingBottom: BottomTabInset + insets.bottom + 28,
  };

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />

      {segment === 'campus' ? (
        <FlatList
          data={campusItems}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[styles.content, listPadding]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#1E45FB"
            />
          }
          ListHeaderComponent={renderHeader}
          renderItem={({ item }) => (
            <ResourceCard
              resource={item}
              offlineEntry={offlineMap.get(item.id)}
              isSaving={offline.savingId === item.id}
              onSaveOffline={offline.saveResource}
              onRemoveOffline={offline.removeResource}
              onOpened={(id) => incrementDownload.mutate(id)}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            resourcesQuery.isLoading ? (
              <View style={styles.centered}>
                <ActivityIndicator color="#1E45FB" />
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <FileText size={20} color="#64748B" strokeWidth={1.8} />
                </View>
                <Text style={styles.emptyTitle}>
                  No timetables or guides yet
                </Text>
                <Text style={styles.emptyBody}>
                  Academic calendars, exam timetables, and general campus guides
                  will appear here.
                </Text>
              </View>
            )
          }
        />
      ) : segment === 'forms' ? (
        <FlatList
          data={welfareForms}
          keyExtractor={(item) => item.uniqueKey}
          contentContainerStyle={[styles.content, listPadding]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#1E45FB"
            />
          }
          ListHeaderComponent={renderHeader}
          renderItem={({ item }) => {
            const isBusy = downloadingFormKey === item.uniqueKey;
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
                      size={19}
                      color={isScholarship ? '#1E45FB' : '#059669'}
                      strokeWidth={1.9}
                    />
                  </View>
                  <View style={styles.cardInfo}>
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
                    <Text numberOfLines={2} style={styles.cardTitle}>
                      {item.name}
                    </Text>
                    {item.description ? (
                      <Text numberOfLines={2} style={styles.cardMeta}>
                        {item.description}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <Pressable
                  disabled={!hasPdf || isBusy}
                  onPress={() => void handleDownloadForm(item)}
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
                        size={15}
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
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            scholarshipTypes.isLoading || claimTypes.isLoading ? (
              <View style={styles.centered}>
                <ActivityIndicator color="#1E45FB" />
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <FileText size={20} color="#64748B" strokeWidth={1.8} />
                </View>
                <Text style={styles.emptyTitle}>No application forms yet</Text>
                <Text style={styles.emptyBody}>
                  Scholarship and SIC insurance claim PDF forms will appear here
                  once published.
                </Text>
              </View>
            )
          }
        />
      ) : (
        <FlatList
          data={filteredOffline}
          keyExtractor={(item) => `offline-${item.id}`}
          contentContainerStyle={[styles.content, listPadding]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#1E45FB"
            />
          }
          ListHeaderComponent={renderHeader}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <View style={[styles.iconBox, { backgroundColor: '#ECFDF5' }]}>
                  <FolderDown size={19} color="#059669" strokeWidth={1.9} />
                </View>
                <View style={styles.cardInfo}>
                  <Text numberOfLines={2} style={styles.cardTitle}>
                    {item.title}
                  </Text>
                  <Text style={styles.cardMeta}>
                    {[
                      item.course_code,
                      item.level ? `L${item.level}` : null,
                      formatResourceSize(item.file_size),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
              </View>

              <View style={styles.offlineActions}>
                <Pressable
                  onPress={() => void offline.removeResource(item.id)}
                  style={({ pressed }) => [
                    styles.removeBtn,
                    pressed && styles.pressed,
                  ]}>
                  <Trash2 size={14} color="#DC2626" strokeWidth={2} />
                  <Text style={styles.removeText}>Remove</Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleOpenSaved(item)}
                  style={({ pressed }) => [
                    styles.openBtn,
                    pressed && styles.pressed,
                  ]}>
                  <ExternalLink size={14} color="#FFFFFF" strokeWidth={2} />
                  <Text style={styles.openText}>Open Offline</Text>
                </Pressable>
              </View>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <FolderDown size={20} color="#64748B" strokeWidth={1.8} />
              </View>
              <Text style={styles.emptyTitle}>No offline downloads yet</Text>
              <Text style={styles.emptyBody}>
                Tap &ldquo;Save&rdquo; on any past question or legal document to
                keep a copy on your phone for offline reading.
              </Text>
            </View>
          }
        />
      )}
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
  content: {
    paddingHorizontal: roofiSpacing[5],
  },
  headerBlock: {
    gap: 14,
    marginBottom: 16,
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
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: roofiRadii.pill,
    backgroundColor: '#FFFFFF',
    gap: 4,
    ...CARD_SHADOW,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#141416',
  },
  segmentLabel: {
    fontSize: 12,
    color: '#475569',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  segmentLabelActive: {
    color: '#FFFFFF',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    ...CARD_SHADOW,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  separator: {
    height: 12,
  },
  centered: {
    paddingVertical: 48,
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
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    gap: 14,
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
  cardInfo: {
    flex: 1,
    gap: 5,
    alignItems: 'flex-start',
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
  cardTitle: {
    fontSize: 16,
    lineHeight: 22,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  cardMeta: {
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
  offlineActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
    backgroundColor: '#FEF2F2',
  },
  removeText: {
    fontSize: 12,
    color: '#DC2626',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
    backgroundColor: '#111111',
  },
  openText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: {
    opacity: 0.84,
  },
});
