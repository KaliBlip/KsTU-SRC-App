import {
  Download,
  ExternalLink,
  FileText,
  FolderDown,
  Search,
  Trash2,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TOP_HEADER_HEIGHT, TopHeader } from '@/components/ui/TopHeader';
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
import { openOfflineEntry, type SavedOfflineResource } from '@/lib/resource-cache';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

type LibrarySegment = 'campus' | 'forms' | 'offline';

type WelfareFormEntry = ApplicationType & {
  kind: 'scholarship' | 'claim';
  uniqueKey: string;
};

export default function ResourceLibraryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [segment, setSegment] = useState<LibrarySegment>('campus');
  const [search, setSearch] = useState('');
  const [downloadingFormKey, setDownloadingFormKey] = useState<string | null>(null);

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
    const sch: WelfareFormEntry[] = (scholarshipTypes.data ?? []).map((item) => ({
      ...item,
      kind: 'scholarship',
      uniqueKey: `sch-${item.id}`,
    }));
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

  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;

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
      toast.warning('No PDF Available', 'This programme does not have a form attached.');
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
      {/* Segmented Switch */}
      <View
        style={[
          styles.segmented,
          { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
        ]}>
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
                active && { backgroundColor: theme.primary },
              ]}>
              <Text
                style={[
                  styles.segmentLabel,
                  {
                    color: active ? '#FFFFFF' : theme.foreground,
                    fontFamily: active
                      ? roofiTypography.fontFamily.bodyBold
                      : roofiTypography.fontFamily.body,
                  },
                ]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Search */}
      <View
        style={[
          styles.searchBox,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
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
          style={[
            styles.searchInput,
            {
              color: theme.foreground,
              fontFamily: roofiTypography.fontFamily.body,
            },
          ]}
          returnKeyType="search"
        />
      </View>
    </View>
  );

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        title="Library"
        subtitle="Timetables, Forms & Saved Offline"
      />

      {segment === 'campus' ? (
        <FlatList
          data={campusItems}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.content,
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
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : (
              <SurfaceCard style={styles.emptyCard}>
                <FileText size={28} color={theme.mutedText} strokeWidth={1.6} />
                <Text
                  style={[
                    styles.emptyTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.display,
                    },
                  ]}>
                  No timetables or guides yet
                </Text>
                <Text
                  style={[
                    styles.emptyBody,
                    {
                      color: theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Academic calendars, exam timetables, and general campus guides will appear
                  here.
                </Text>
              </SurfaceCard>
            )
          }
        />
      ) : segment === 'forms' ? (
        <FlatList
          data={welfareForms}
          keyExtractor={(item) => item.uniqueKey}
          contentContainerStyle={[
            styles.content,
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
          ListHeaderComponent={renderHeader}
          renderItem={({ item }) => {
            const isBusy = downloadingFormKey === item.uniqueKey;
            const hasPdf = Boolean(item.pdf_file_url);
            return (
              <SurfaceCard style={styles.offlineCard}>
                <View style={styles.offlineRow}>
                  <View
                    style={[
                      styles.offlineIcon,
                      {
                        backgroundColor:
                          item.kind === 'scholarship'
                            ? theme.personal.surface
                            : theme.company.surface,
                      },
                    ]}>
                    <FileText
                      size={18}
                      color={
                        item.kind === 'scholarship' ? theme.primary : theme.company.ink
                      }
                      strokeWidth={2}
                    />
                  </View>
                  <View style={styles.offlineInfo}>
                    <Text
                      style={[
                        styles.formTag,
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
                      numberOfLines={2}
                      style={[
                        styles.offlineTitle,
                        {
                          color: theme.foreground,
                          fontFamily: roofiTypography.fontFamily.display,
                        },
                      ]}>
                      {item.name}
                    </Text>
                    {item.description ? (
                      <Text
                        numberOfLines={2}
                        style={[
                          styles.offlineMeta,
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
                  onPress={() => void handleDownloadForm(item)}
                  style={({ pressed }) => [
                    styles.formDownloadBtn,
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
                        size={15}
                        color={hasPdf ? '#FFFFFF' : theme.mutedText}
                        strokeWidth={2}
                      />
                      <Text
                        style={[
                          styles.actionText,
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
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            scholarshipTypes.isLoading || claimTypes.isLoading ? (
              <View style={styles.centered}>
                <ActivityIndicator color={theme.primary} />
              </View>
            ) : (
              <SurfaceCard style={styles.emptyCard}>
                <FileText size={28} color={theme.mutedText} strokeWidth={1.6} />
                <Text
                  style={[
                    styles.emptyTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.display,
                    },
                  ]}>
                  No application forms yet
                </Text>
                <Text
                  style={[
                    styles.emptyBody,
                    {
                      color: theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Scholarship and SIC insurance claim PDF forms will appear here once
                  published.
                </Text>
              </SurfaceCard>
            )
          }
        />
      ) : (
        <FlatList
          data={filteredOffline}
          keyExtractor={(item) => `offline-${item.id}`}
          contentContainerStyle={[
            styles.content,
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
          ListHeaderComponent={renderHeader}
          renderItem={({ item }) => (
            <SurfaceCard style={styles.offlineCard}>
              <View style={styles.offlineRow}>
                <View
                  style={[
                    styles.offlineIcon,
                    { backgroundColor: theme.sage.surface },
                  ]}>
                  <FolderDown size={18} color={theme.sage.ink} strokeWidth={2} />
                </View>
                <View style={styles.offlineInfo}>
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.offlineTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.display,
                      },
                    ]}>
                    {item.title}
                  </Text>
                  <Text
                    style={[
                      styles.offlineMeta,
                      {
                        color: theme.mutedText,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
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

              <View style={[styles.offlineActions, { borderTopColor: theme.divider }]}>
                <Pressable
                  onPress={() => void offline.removeResource(item.id)}
                  style={({ pressed }) => [
                    styles.removeBtn,
                    { backgroundColor: theme.errorSurface },
                    pressed && styles.pressed,
                  ]}>
                  <Trash2 size={14} color={theme.error} strokeWidth={2} />
                  <Text
                    style={[
                      styles.actionText,
                      {
                        color: theme.error,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    Remove
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleOpenSaved(item)}
                  style={({ pressed }) => [
                    styles.openBtn,
                    { backgroundColor: theme.primary },
                    pressed && styles.pressed,
                  ]}>
                  <ExternalLink size={14} color="#FFFFFF" strokeWidth={2} />
                  <Text
                    style={[
                      styles.actionText,
                      {
                        color: '#FFFFFF',
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    Open Offline
                  </Text>
                </Pressable>
              </View>
            </SurfaceCard>
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <SurfaceCard style={styles.emptyCard}>
              <FolderDown size={28} color={theme.mutedText} strokeWidth={1.6} />
              <Text
                style={[
                  styles.emptyTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                No offline downloads yet
              </Text>
              <Text
                style={[
                  styles.emptyBody,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Tap &ldquo;Save&rdquo; on any past question or legal document to keep a copy on
                your phone for offline reading.
              </Text>
            </SurfaceCard>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    paddingHorizontal: roofiSpacing[4],
  },
  headerBlock: {
    gap: roofiSpacing[3],
    marginBottom: roofiSpacing[4],
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
  },
  segmentLabel: {
    fontSize: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
    paddingHorizontal: roofiSpacing[3],
    height: 46,
    borderRadius: roofiRadii.xl,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  separator: {
    height: roofiSpacing[3],
  },
  centered: {
    paddingVertical: roofiSpacing[8],
    alignItems: 'center',
  },
  emptyCard: {
    padding: roofiSpacing[6],
    alignItems: 'center',
    gap: roofiSpacing[2],
  },
  emptyTitle: {
    fontSize: 15,
    marginTop: 4,
  },
  emptyBody: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  offlineCard: {
    padding: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  offlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  offlineIcon: {
    width: 40,
    height: 40,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlineInfo: {
    flex: 1,
    gap: 3,
  },
  formTag: {
    fontSize: 10,
    letterSpacing: 0.6,
  },
  offlineTitle: {
    fontSize: 15,
    lineHeight: 20,
  },
  offlineMeta: {
    fontSize: 12,
  },
  formDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: roofiRadii.pill,
  },
  offlineActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    paddingTop: roofiSpacing[2],
    borderTopWidth: 1,
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: roofiRadii.pill,
  },
  openBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: roofiRadii.pill,
  },
  actionText: {
    fontSize: 12,
  },
  pressed: {
    opacity: 0.78,
  },
});
