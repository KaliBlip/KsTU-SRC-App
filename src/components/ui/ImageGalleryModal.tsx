import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';

export type GalleryImageItem = {
  uri: string;
  caption?: string | null;
};

type Props = {
  visible: boolean;
  images: GalleryImageItem[];
  initialIndex: number;
  onClose: () => void;
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export function ImageGalleryModal({
  visible,
  images,
  initialIndex,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<GalleryImageItem>>(null);
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  useEffect(() => {
    if (!visible) return;
    const clamped = Math.max(0, Math.min(initialIndex, images.length - 1));
    setActiveIndex(clamped);
    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({ index: clamped, animated: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [visible, initialIndex, images.length]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index?: number | null }> }) => {
      const idx = viewableItems[0]?.index;
      if (idx !== null && idx !== undefined) {
        setActiveIndex(idx);
      }
    },
  ).current;

  const currentCaption = images[activeIndex]?.caption;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Top Overlay Controls */}
        <View
          style={[
            styles.topBar,
            { paddingTop: Math.max(insets.top, roofiSpacing[4]) + 6 },
          ]}>
          <View style={styles.counterPill}>
            <Text
              style={[
                styles.counterText,
                { fontFamily: roofiTypography.fontFamily.body },
              ]}>
              {images.length > 0 ? `${activeIndex + 1} / ${images.length}` : ''}
            </Text>
          </View>

          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Close full screen image"
            style={({ pressed }) => [
              styles.closeBtn,
              pressed && styles.pressed,
            ]}>
            <X size={20} color="#FFFFFF" strokeWidth={2} />
          </Pressable>
        </View>

        {/* Horizontal Swipeable Gallery */}
        <FlatList
          ref={listRef}
          data={images}
          keyExtractor={(item, idx) => `${item.uri}-${idx}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          getItemLayout={(_, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
          renderItem={({ item }) => (
            <View style={styles.slide}>
              <Image
                source={{ uri: item.uri }}
                style={styles.fullImage}
                contentFit="contain"
              />
            </View>
          )}
        />

        {/* Optional Bottom Caption */}
        {currentCaption ? (
          <View
            style={[
              styles.captionBar,
              { paddingBottom: Math.max(insets.bottom, roofiSpacing[4]) + 8 },
            ]}>
            <Text
              numberOfLines={2}
              style={[
                styles.captionText,
                { fontFamily: roofiTypography.fontFamily.body },
              ]}>
              {currentCaption}
            </Text>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
  },
  counterPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.82,
  },
  captionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[3],
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  captionText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    textAlign: 'center',
  },
  pressed: { opacity: 0.72 },
});
