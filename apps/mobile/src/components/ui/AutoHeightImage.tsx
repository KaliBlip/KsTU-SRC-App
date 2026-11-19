import { Image, type ImageProps } from 'expo-image';
import { useState } from 'react';
import type { StyleProp } from 'react-native';
import type { ImageStyle } from 'expo-image';

/**
 * Full-width image whose height adapts to the loaded image's natural aspect
 * ratio, clamped to Instagram-style bounds (4:5 portrait up to 1.91:1 landscape)
 * so tall flyers and wide banners both fit cleanly in the feed.
 */
export function AutoHeightImage({
  uri,
  style,
  fallbackAspectRatio = 4 / 3,
  minAspectRatio = 4 / 5,
  maxAspectRatio = 1.91,
  ...rest
}: Omit<ImageProps, 'source' | 'style'> & {
  uri: string;
  style?: StyleProp<ImageStyle>;
  fallbackAspectRatio?: number;
  minAspectRatio?: number;
  maxAspectRatio?: number;
}) {
  const [aspectRatio, setAspectRatio] = useState(fallbackAspectRatio);

  return (
    <Image
      source={{ uri }}
      contentFit="cover"
      transition={200}
      onLoad={(e) => {
        const { width, height } = e.source;
        if (width > 0 && height > 0) {
          const natural = width / height;
          const clamped = Math.min(maxAspectRatio, Math.max(minAspectRatio, natural));
          setAspectRatio(clamped);
        }
      }}
      style={[{ width: '100%', aspectRatio }, style]}
      {...rest}
    />
  );
}
