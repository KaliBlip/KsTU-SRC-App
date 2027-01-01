import {
  BookOpen,
  CalendarClock,
  Check,
  Download,
  ExternalLink,
  FileText,
  Scale,
  Star,
} from '@/components/ui/icons';
import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  formatResourceSize,
  type CampusResource,
  type ResourceCategory,
} from '@/api/resources';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import {
  openResourceDocument,
  type SavedOfflineResource,
} from '@/lib/resource-cache';
import { useTheme } from '@/theme/useTheme';

const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  past_questions: 'Past Question',
  legal: 'Legal Doc',
  timetables: 'Timetable',
  other: 'Document',
};

const CATEGORY_ICONS: Record<
  ResourceCategory,
  React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>
> = {
  past_questions: BookOpen,
  legal: Scale,
  timetables: CalendarClock,
  other: FileText,
};

interface ResourceCardProps {
  resource: CampusResource;
  offlineEntry?: SavedOfflineResource;
  isSaving?: boolean;
  onSaveOffline: (resource: CampusResource) => Promise<unknown>;
  onRemoveOffline?: (id: number) => Promise<unknown>;
  onOpened?: (id: number) => void;
  compact?: boolean;
}

export function ResourceCard({
  resource,
  offlineEntry,
  isSaving = false,
  onSaveOffline,
  onRemoveOffline,
  onOpened,
  compact = false,
}: ResourceCardProps) {
  const theme = useTheme();
  const Icon = CATEGORY_ICONS[resource.category] ?? FileText;
  const isSaved = Boolean(offlineEntry);
  const isPastQuestion = resource.category === 'past_questions';

  const handleOpen = async () => {
    try {
      onOpened?.(resource.id);
      await openResourceDocument(resource, offlineEntry);
    } catch (err) {
      Alert.alert(
        'Could not open document',
        err instanceof Error ? err.message : 'Please try again.',
      );
    }
  };

  const handleOfflineToggle = async () => {
    try {
      if (isSaved && onRemoveOffline) {
        await onRemoveOffline(resource.id);
      } else {
        onOpened?.(resource.id);
        await onSaveOffline(resource);
      }
    } catch (err) {
      Alert.alert(
        'Download failed',
        err instanceof Error ? err.message : 'Please check your internet connection.',
      );
    }
  };

  return (
    <SurfaceCard
      style={[
        styles.card,
        isPastQuestion && styles.pastQuestionCard,
        compact && styles.cardCompact,
      ]}>
      <View style={styles.topRow}>
        <View
          style={[
            styles.iconBox,
            isPastQuestion && [
              styles.pastQuestionIconBox,
              { backgroundColor: theme.personal.surface },
            ],
          ]}>
          <Icon size={18} color={theme.primary} strokeWidth={2} />
        </View>

        <View style={styles.titleBlock}>
          <View style={styles.badgeRow}>
            {isPastQuestion ? (
              resource.course_code ? (
                <Text
                  style={[
                    styles.courseCode,
                    {
                      color: theme.primaryText,
                      fontFamily: roofiTypography.fontFamily.mono,
                    },
                  ]}>
                  {resource.course_code}
                </Text>
              ) : (
                <Text
                  style={[
                    styles.questionLabel,
                    {
                      color: theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.monoBold,
                    },
                  ]}>
                  PAST QUESTION
                </Text>
              )
            ) : (
              <View
                style={[
                  styles.catPill,
                  { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
                ]}>
                <Text
                  style={[
                    styles.catText,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  {CATEGORY_LABELS[resource.category]}
                </Text>
              </View>
            )}
            {resource.is_featured ? (
              <View style={styles.featuredPill}>
                <Star size={10} color={brandPalette.chineseBlack} fill={brandPalette.chineseBlack} />
                <Text
                  style={[
                    styles.featuredText,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  Featured
                </Text>
              </View>
            ) : null}
          </View>

          <Text
            numberOfLines={2}
            style={[
              styles.title,
              isPastQuestion && styles.pastQuestionTitle,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            {resource.title}
          </Text>
        </View>
      </View>

      {!compact && resource.description ? (
        <Text
          numberOfLines={2}
          style={[
            styles.description,
            {
              color: theme.secondary,
              fontFamily: roofiTypography.fontFamily.body,
            },
          ]}>
          {resource.description}
        </Text>
      ) : null}

      {/* Academic Tags */}
      {(resource.course_code ||
        resource.level ||
        resource.semester ||
        resource.academic_year ||
        resource.program_name) ? (
        <View style={styles.tagsRow}>
          {resource.course_code && !isPastQuestion ? (
            <View
              style={[
                styles.tagChip,
                { backgroundColor: theme.personal.surface },
              ]}>
              <Text
                style={[
                  styles.tagText,
                  {
                    color: theme.primaryText,
                    fontFamily: roofiTypography.fontFamily.mono,
                  },
                ]}>
                {resource.course_code}
              </Text>
            </View>
          ) : null}
          {resource.level ? (
            <View
              style={[
                styles.tagChip,
                { backgroundColor: theme.surfaceSubtle },
              ]}>
              <Text
                style={[
                  styles.tagText,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                Level {resource.level}
              </Text>
            </View>
          ) : null}
          {resource.semester ? (
            <View
              style={[
                styles.tagChip,
                { backgroundColor: theme.surfaceSubtle },
              ]}>
              <Text
                style={[
                  styles.tagText,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Sem {resource.semester}
              </Text>
            </View>
          ) : null}
          {resource.academic_year ? (
            <View
              style={[
                styles.tagChip,
                { backgroundColor: theme.surfaceSubtle },
              ]}>
              <Text
                style={[
                  styles.tagText,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                {resource.academic_year}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Footer Meta & Actions */}
      <View
        style={[
          styles.footer,
          isPastQuestion && styles.pastQuestionFooter,
          { borderTopColor: theme.divider },
        ]}>
        <Text
          style={[
            styles.metaText,
            {
              color: theme.mutedText,
              fontFamily: roofiTypography.fontFamily.mono,
            },
          ]}>
          {formatResourceSize(resource.file_size)} · {resource.downloads.toLocaleString()}{' '}
          {isPastQuestion ? 'downloads' : 'dl'}
        </Text>

        <View style={[styles.actions, isPastQuestion && styles.pastQuestionActions]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isSaved ? 'Remove offline copy' : 'Save for offline'}
            onPress={() => void handleOfflineToggle()}
            disabled={isSaving}
            style={({ pressed }) => [
              styles.secondaryBtn,
              isPastQuestion && styles.pastQuestionAction,
              {
                backgroundColor: isSaved ? theme.sage.surface : theme.surfaceSubtle,
                borderColor: isSaved ? theme.sage.edge : theme.border,
              },
              pressed && styles.pressed,
            ]}>
            {isSaving ? (
              <ActivityIndicator size="small" color={theme.primary} />
            ) : isSaved ? (
              <Check size={14} color={theme.sage.ink} strokeWidth={2.4} />
            ) : (
              <Download size={14} color={theme.foreground} strokeWidth={2} />
            )}
            <Text
              style={[
                styles.btnLabel,
                {
                  color: isSaved ? theme.sage.ink : theme.foreground,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              {isSaved ? 'Saved' : 'Save'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View ${resource.title}`}
            onPress={() => void handleOpen()}
            style={({ pressed }) => [
              styles.primaryBtn,
              isPastQuestion && styles.pastQuestionAction,
              { backgroundColor: theme.primary },
              pressed && styles.pressed,
            ]}>
            <ExternalLink size={14} color="#FFFFFF" strokeWidth={2} />
            <Text
              style={[
                styles.btnLabel,
                {
                  color: '#FFFFFF',
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              View
            </Text>
          </Pressable>
        </View>
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: roofiSpacing[4],
    gap: roofiSpacing[3],
    borderWidth: 0,
  },
  cardCompact: {
    width: 280,
  },
  pastQuestionCard: {
    padding: roofiSpacing[4],
    gap: roofiSpacing[3],
    borderWidth: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: roofiSpacing[3],
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: 5,
  },
  pastQuestionIconBox: {
    width: 44,
    height: 44,
    borderRadius: roofiRadii.xl,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: roofiRadii.pill,
  },
  catText: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.2,
  },
  courseCode: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.2,
  },
  questionLabel: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.5,
  },
  featuredPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: roofiRadii.pill,
    backgroundColor: brandPalette.golden,
  },
  featuredText: {
    fontSize: 11,
    lineHeight: 15,
    color: brandPalette.chineseBlack,
  },
  title: {
    fontSize: 16,
    lineHeight: 21,
  },
  pastQuestionTitle: {
    fontSize: 17,
    lineHeight: 23,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: roofiRadii.md,
  },
  tagText: {
    fontSize: 11,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: roofiSpacing[2],
    borderTopWidth: 0,
    gap: roofiSpacing[2],
  },
  pastQuestionFooter: {
    borderTopWidth: 0,
    paddingTop: 0,
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: roofiSpacing[3],
  },
  metaText: {
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pastQuestionActions: {
    gap: roofiSpacing[2],
  },
  pastQuestionAction: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    borderWidth: 0,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
    borderWidth: 0,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
  },
  btnLabel: {
    fontSize: 12,
    lineHeight: 16,
  },
  pressed: {
    opacity: 0.78,
  },
});
