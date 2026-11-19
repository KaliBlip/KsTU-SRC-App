import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

const SRC_BG = require('@/assets/images/kstu-campus-backdrop.jpg');

export function AuthBackdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image
        source={SRC_BG}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
      />
      <BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={[StyleSheet.absoluteFill, styles.scrim]} />
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: 'rgba(10, 14, 24, 0.48)',
  },
});
