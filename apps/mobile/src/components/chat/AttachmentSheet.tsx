import {
  BarChart3,
  Camera,
  FileText,
  Image as ImageIcon,
  Megaphone,
  Video,
  X,
} from '@/components/ui/icons';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

type Props = {
  visible: boolean;
  onClose: () => void;
  onPickCamera: () => void;
  onPickImage: () => void;
  onPickVideo: () => void;
  onPickDocument: () => void;
  onCreatePoll: () => void;
  onShareAnnouncement: () => void;
};

export function AttachmentSheet({
  visible,
  onClose,
  onPickCamera,
  onPickImage,
  onPickVideo,
  onPickDocument,
  onCreatePoll,
  onShareAnnouncement,
}: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const items = [
    { label: 'Camera', icon: Camera, onPress: onPickCamera, tone: theme.personal },
    { label: 'Photo', icon: ImageIcon, onPress: onPickImage, tone: theme.company },
    { label: 'Video', icon: Video, onPress: onPickVideo, tone: theme.gold },
    { label: 'Document', icon: FileText, onPress: onPickDocument, tone: theme.group },
    { label: 'Poll', icon: BarChart3, onPress: onCreatePoll, tone: theme.personal },
    { label: 'Notice', icon: Megaphone, onPress: onShareAnnouncement, tone: theme.company },
  ];

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable onPress={onClose} style={styles.backdrop}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              paddingBottom: Math.max(insets.bottom, 16) + 16,
            },
          ]}>
          <View style={styles.header}>
            <Text
              style={[
                styles.title,
                { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
              ]}>
              Share to Group
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close share sheet"
              hitSlop={10}
              style={styles.closeBtn}>
              <X size={20} color={theme.secondary} />
            </Pressable>
          </View>

          <View style={styles.grid}>
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <Pressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityLabel={`Share ${item.label}`}
                  onPress={() => {
                    onClose();
                    item.onPress();
                  }}
                  style={styles.tile}>
                  <View
                    style={[
                      styles.iconCircle,
                      { backgroundColor: item.tone.surface },
                    ]}>
                    <Icon size={22} color={item.tone.ink} strokeWidth={1.85} />
                  </View>
                  <Text
                    style={[
                      styles.tileLabel,
                      { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
                    ]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: roofiSpacing[5],
    paddingBottom: roofiSpacing[8],
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 17,
  },
  closeBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 16,
  },
  tile: {
    width: '33.33%',
    alignItems: 'center',
    gap: 6,
  },
  iconCircle: {
    width: 54,
    height: 54,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontSize: 12.5,
  },
});
