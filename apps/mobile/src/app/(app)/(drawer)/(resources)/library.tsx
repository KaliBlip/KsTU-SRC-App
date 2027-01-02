import { useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  Download,
  ExternalLink,
  FileText,
  FolderDown,
  Search,
  Trash2,
  X,
} from '@/components/ui/icons';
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
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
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
import { useTheme } from '@/theme/useTheme';

type LibrarySegment = 'campus' | 'forms' | 'offline';

type WelfareFormEntry = ApplicationType & {
  kind: 'scholarship' | 'claim';
  uniqueKey: string;
};

export default function ResourceLibraryScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [segment, setSegment] = useState<LibrarySegment>(
    params.tab === 'forms' || params.tab === 'offline' ? params.tab : 'campus',
  );
  const [prevTabParam, setPrevTabParam] = useState(params.tab);
  if (prevTabParam !== params.tab) {
    setPrevTabParam(params.tab);
    if (params.tab === 'campus' || params.tab === 'forms' || params.tab === 'offline') {
      setSegment(params.tab);
    }
  }
  const [search, setSearch] = useState('');
  const [downloadingFormKey, setDownloadingFormKey] = useState<string | null>(
    null,
  );

  const canvasBg = isDark ? '#111214' : '#F8F9FA';
  const cardBg = isDark ? '#1C1D21' : '#FFFFFF';
  const cardBorder = CARD_SHADOW;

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
        <Text style={[styles.title, { color: theme.foreground }]}>Library</Text>
      </View>

      <View style={[styles.segmented, { backgroundColor: cardBg }, cardBorder]}>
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
              style={[
                styles.segmentBtn,
                active && {
                  backgroundColor: isDark ? '#FFFFFF' : '#141416',
                },
              ]}>
              <Text
                style={[
                  styles.segmentLabel,
                  {
                    color: active
                      ? isDark
                        ? '#111111'
                        : '#FFFFFF'
                      : theme.secondary,
                  },
                ]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.searchBox, { backgroundColor: cardBg }, cardBorder]}>
        <Search size={18} color={theme.mutedText} strokeWidth={1.9} />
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
          placeholderTextColor={theme.mutedText}
          style={[styles.searchInput, { color: theme.foreground }]}
          returnKeyType="search"
        />
        {search ? (
          <Pressable onPress={() => setSearch('')} hitSlop={8}>
            <X size={16} color={theme.mutedText} />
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
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {segment === 'campus' ? (
        <FlatList
          data={campusItems}
          keyExtractor={(item) => String(item.id)}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, listPadding]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
            />
          }
          ListHeaderComponent={renderHeader()}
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
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : resourcesQuery.isError ? (
              <ErrorRetryState
                message="Could not load library documents."
                onRetry={() => void resourcesQuery.refetch()}
              />
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: cardBg }, cardBorder]}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}>
                  <FileText size={20} color={theme.mutedText} strokeWidth={1.8} />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.foreground }]}>
                  No timetables or guides yet
                </Text>
                <Text style={[styles.emptyBody, { color: theme.secondary }]}>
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
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, listPadding]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
            />
          }
          ListHeaderComponent={renderHeader()}
          renderItem={({ item }) => {
            const isBusy = downloadingFormKey === item.uniqueKey;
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
                    <FileText size={19} color={tone.ink} strokeWidth={1.9} />
                  </View>
                  <View style={styles.cardInfo}>
                    <View
                      style={[styles.kindPill, { backgroundColor: tone.surface }]}>
                      <Text style={[styles.kindText, { color: tone.ink }]}>
                        {isScholarship ? 'Scholarship form' : 'Insurance form'}
                      </Text>
                    </View>
                    <Text
                      numberOfLines={2}
                      style={[styles.cardTitle, { color: theme.foreground }]}>
                      {item.name}
                    </Text>
                    {item.description ? (
                      <Text
                        numberOfLines={2}
                        style={[styles.cardMeta, { color: theme.secondary }]}>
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
                    { backgroundColor: btnBg },
                    (pressed || isBusy) && styles.pressed,
                  ]}>
                  {isBusy ? (
                    <ActivityIndicator size="small" color={btnFg} />
                  ) : (
                    <>
                      <Download size={15} color={btnFg} strokeWidth={2} />
                      <Text style={[styles.downloadText, { color: btnFg }]}>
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
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : scholarshipTypes.isError || claimTypes.isError ? (
              <ErrorRetryState
                message="Could not load application forms."
                onRetry={() =>
                  void Promise.all([scholarshipTypes.refetch(), claimTypes.refetch()])
                }
              />
            ) : (
              <View style={[styles.emptyCard, { backgroundColor: cardBg }, cardBorder]}>
                <View
                  style={[
                    styles.emptyIconCircle,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}>
                  <FileText size={20} color={theme.mutedText} strokeWidth={1.8} />
                </View>
                <Text style={[styles.emptyTitle, { color: theme.foreground }]}>
                  No application forms yet
                </Text>
                <Text style={[styles.emptyBody, { color: theme.secondary }]}>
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
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, listPadding]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.primary}
            />
          }
          ListHeaderComponent={renderHeader()}
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: cardBg }, cardBorder]}>
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: theme.sage.surface },
                  ]}>
                  <FolderDown size={19} color={theme.sage.ink} strokeWidth={1.9} />
                </View>
                <View style={styles.cardInfo}>
                  <Text
                    numberOfLines={2}
                    style={[styles.cardTitle, { color: theme.foreground }]}>
                    {item.title}
                  </Text>
                  <Text style={[styles.cardMeta, { color: theme.secondary }]}>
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

              <View
                style={[
                  styles.offlineActions,
                  { borderTopColor: theme.divider },
                ]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.title} from offline library`}
                  onPress={() => {
                    Alert.alert(
                      'Remove offline copy?',
                      `Remove "${item.title}" from your device storage? You can download it again anytime.`,
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Remove',
                          style: 'destructive',
                          onPress: () => void offline.removeResource(item.id),
                        },
                      ],
                    );
                  }}
                  style={({ pressed }) => [
                    styles.removeBtn,
                    { backgroundColor: theme.errorSurface },
                    pressed && styles.pressed,
                  ]}>
                  <Trash2 size={14} color={theme.error} strokeWidth={2} />
                  <Text style={[styles.removeText, { color: theme.error }]}>
                    Remove
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${item.title} offline`}
                  onPress={() => void handleOpenSaved(item)}
                  style={({ pressed }) => [
                    styles.openBtn,
                    { backgroundColor: isDark ? '#FFFFFF' : '#111111' },
                    pressed && styles.pressed,
                  ]}>
                  <ExternalLink
                    size={14}
                    color={isDark ? '#111111' : '#FFFFFF'}
                    strokeWidth={2}
                  />
                  <Text
                    style={[
                      styles.openText,
                      { color: isDark ? '#111111' : '#FFFFFF' },
                    ]}>
                    Open Offline
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={[styles.emptyCard, { backgroundColor: cardBg }, cardBorder]}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <FolderDown size={20} color={theme.mutedText} strokeWidth={1.8} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.foreground }]}>
                No offline downloads yet
              </Text>
              <Text style={[styles.emptyBody, { color: theme.secondary }]}>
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
  root: { flex: 1 },
  content: { paddingHorizontal: roofiSpacing[5] },
  headerBlock: { gap: 14, marginBottom: 16 },
  header: { gap: 4 },
  title: {
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.6,
    fontFamily: roofiTypography.fontFamily.display,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: roofiRadii.pill,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
  },
  segmentLabel: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  separator: { height: 12 },
  centered: { paddingVertical: 48, alignItems: 'center' },
  emptyCard: {
    borderRadius: 22,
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
    marginBottom: 2,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.display,
  },
  emptyBody: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  card: {
    borderRadius: 22,
    padding: 18,
    gap: 14,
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
    fontFamily: roofiTypography.fontFamily.display,
  },
  cardMeta: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: roofiTypography.fontFamily.body,
  },
  downloadBtn: {
    height: 46,
    borderRadius: roofiRadii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  downloadText: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  offlineActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
  },
  removeText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
  },
  openText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: { opacity: 0.84 },
});
