import { BlurView } from 'expo-blur';
import {
  GlassContainer,
  GlassView,
  isLiquidGlassAvailable,
  type GlassStyle,
} from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  StyleSheet,
  View,
  type ColorValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const NATIVE_LIQUID_GLASS = Platform.OS === 'ios' && isLiquidGlassAvailable();

interface LiquidGlassGroupProps {
  children: React.ReactNode;
  spacing?: number;
  style?: StyleProp<ViewStyle>;
  pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
}

export function LiquidGlassGroup({
  children,
  spacing = 10,
  style,
  pointerEvents,
}: LiquidGlassGroupProps) {
  if (NATIVE_LIQUID_GLASS) {
    return (
      <GlassContainer spacing={spacing} style={style} pointerEvents={pointerEvents}>
        {children}
      </GlassContainer>
    );
  }
  return (
    <View style={style} pointerEvents={pointerEvents}>
      {children}
    </View>
  );
}

interface LiquidGlassSurfaceProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
  intensity?: number;
  tint?: 'light' | 'dark';
  glassStyle?: GlassStyle;
  interactive?: boolean;
  tintColor?: ColorValue;
}

/**
 * Sovra-style iOS 26 Liquid Glass surface:
 * - Uses genuine UIGlassEffect (`GlassView`) on iOS 26+.
 * - Falls back to a refractive BlurView + specular Fresnel gradient on older iOS/Android/Web.
 */
export function LiquidGlassSurface({
  children,
  style,
  borderRadius = 22,
  intensity = 68,
  tint = 'light',
  glassStyle = 'regular',
  interactive = true,
  tintColor,
}: LiquidGlassSurfaceProps) {
  const isLight = tint === 'light';
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let active = true;
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((enabled) => {
        if (active) setReduceTransparency(enabled);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      'reduceTransparencyChanged',
      (enabled) => setReduceTransparency(enabled),
    );
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  if (reduceTransparency) {
    return (
      <View
        style={[
          styles.clipContainer,
          {
            borderRadius,
            backgroundColor: isLight ? '#FFFFFF' : '#1F2024',
            borderColor: isLight ? '#E2E4E9' : '#32353D',
          },
          style,
        ]}>
        {children}
      </View>
    );
  }

  if (NATIVE_LIQUID_GLASS) {
    return (
      <View style={[{ borderRadius, borderCurve: 'continuous' }, style]}>
        <GlassView
          glassEffectStyle={{ style: glassStyle, animate: true }}
          isInteractive={interactive}
          colorScheme={tint}
          tintColor={tintColor}
          style={[styles.nativeGlass, { borderRadius }]}>
          {children}
        </GlassView>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.shadowContainer,
        {
          borderRadius,
          shadowColor: '#000000',
          shadowOpacity: isLight ? 0.12 : 0.32,
        },
        style,
      ]}>
      <View
        style={[
          styles.clipContainer,
          {
            borderRadius,
            borderColor: isLight
              ? 'rgba(255, 255, 255, 0.84)'
              : 'rgba(255, 255, 255, 0.22)',
            backgroundColor: isLight
              ? 'rgba(255, 255, 255, 0.56)'
              : 'rgba(24, 24, 32, 0.44)',
          },
        ]}>
        {Platform.OS !== 'web' ? (
          <BlurView
            intensity={intensity}
            tint={isLight ? 'systemChromeMaterialLight' : 'systemChromeMaterialDark'}
            style={StyleSheet.absoluteFill}
          />
        ) : null}

        <LinearGradient
          colors={
            isLight
              ? [
                  'rgba(255,255,255,0.72)',
                  'rgba(255,255,255,0.14)',
                  'rgba(255,255,255,0.06)',
                  'rgba(255,255,255,0.42)',
                ]
              : [
                  'rgba(255,255,255,0.24)',
                  'rgba(255,255,255,0.05)',
                  'rgba(255,255,255,0.02)',
                  'rgba(255,255,255,0.12)',
                ]
          }
          locations={[0, 0.32, 0.72, 1]}
          start={{ x: 0.08, y: 0 }}
          end={{ x: 0.92, y: 1 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nativeShadowWrap: {
    borderCurve: 'continuous',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 14,
  },
  nativeGlass: {
    flex: 1,
    overflow: 'hidden',
    borderCurve: 'continuous',
  },
  shadowContainer: {
    borderCurve: 'continuous',
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 6,
  },
  clipContainer: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: 1,
    borderCurve: 'continuous',
  },
});
