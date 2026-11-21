import { Image } from 'expo-image';
import { type Href, Redirect, router } from 'expo-router';
import { ArrowRight } from 'lucide-react-native';
import { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthBackdrop } from '@/components/auth/AuthBackdrop';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { storage, StorageKeys } from '@/lib/storage';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const SRC_CRESTS = require('@/assets/images/kstu-src-crests.png');
const { width: SCREEN_WIDTH } = Dimensions.get('window');

const SLIDES = [
  {
    key: 'notices',
    tag: 'CAMPUS NOTICES & NEWS',
    title: 'Stay Connected\non Campus',
    description:
      'Read official SRC notices, trending stories, and urgent circulars the moment they drop.',
    image: require('@/assets/images/onboarding-1.png'),
  },
  {
    key: 'events',
    tag: 'EVENTS & DEADLINES',
    title: 'Never Miss\na Key Date',
    description:
      'Keep track of academic deadlines, SRC programs, and campus activities from one feed.',
    image: require('@/assets/images/onboarding-2.png'),
  },
  {
    key: 'campus',
    tag: 'CAMPUS SOCIAL & MAP',
    title: 'Navigate KsTU\nwith Ease',
    description:
      'Find lecture halls, faculties, and landmarks with live walking routes from your location.',
    image: require('@/assets/images/onboarding-3.png'),
  },
  {
    key: 'support',
    tag: 'WELFARE & SUPPORT',
    title: 'Scholarships &\nStudent Claims',
    description:
      'Apply for SRC scholarships, submit insurance claims, and track your approval status live.',
    image: require('@/assets/images/onboarding-4.png'),
  },
  {
    key: 'launch',
    tag: 'STUDENTS FIRST',
    title: 'Your SRC Hub,\nReady to Launch',
    description:
      'Sign in with your KsTU index number or student email to unlock your personalized campus portal.',
    image: require('@/assets/images/onboarding-5.png'),
  },
] as const;

export default function OnboardingScreen() {
  const theme = useTheme();
  const status = useAuthStore((s) => s.status);
  const listRef = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (status === 'needsProfile') {
    return <Redirect href={'/(auth)/complete-profile' as Href} />;
  }

  if (
    (Platform.OS !== 'web' || typeof window !== 'undefined') &&
    storage.getString(StorageKeys.hasOnboarded) === '1'
  ) {
    return <Redirect href="/login" />;
  }

  const finishOnboarding = () => {
    storage.set(StorageKeys.hasOnboarded, '1');
    router.replace('/(auth)/login');
  };

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({
        index: activeIndex + 1,
        animated: true,
      });
    } else {
      finishOnboarding();
    }
  };

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index?: number | null }> }) => {
      if (viewableItems[0]?.index !== null && viewableItems[0]?.index !== undefined) {
        setActiveIndex(viewableItems[0].index);
      }
    },
  ).current;

  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <View style={styles.root}>
      <AuthBackdrop />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.crestBadge}>
            <Image
              source={SRC_CRESTS}
              style={styles.crestImg}
              contentFit="contain"
            />
          </View>

          <Pressable
            onPress={finishOnboarding}
            hitSlop={10}
            style={({ pressed }) => [
              styles.skipBtn,
              pressed && styles.pressed,
            ]}>
            <Text
              style={[
                styles.skipText,
                { fontFamily: roofiTypography.fontFamily.body },
              ]}>
              Skip
            </Text>
          </Pressable>
        </View>

        {/* Swipeable Slides */}
        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={(item) => item.key}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          renderItem={({ item }) => (
            <View style={[styles.slideWrap, { width: SCREEN_WIDTH }]}>
              <SurfaceCard style={styles.slideCard}>
                <View style={styles.illustrationBox}>
                  <Image
                    source={item.image}
                    style={styles.illustration}
                    contentFit="contain"
                  />
                </View>

                <Text
                  style={[
                    styles.tag,
                    {
                      color: theme.primary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  {item.tag}
                </Text>

                <Text
                  style={[
                    styles.title,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.display,
                    },
                  ]}>
                  {item.title}
                </Text>

                <Text
                  style={[
                    styles.description,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  {item.description}
                </Text>
              </SurfaceCard>
            </View>
          )}
        />

        {/* Bottom Pagination & CTA */}
        <View style={styles.footer}>
          <View style={styles.dotsRow}>
            {SLIDES.map((s, idx) => {
              const active = idx === activeIndex;
              return (
                <View
                  key={s.key}
                  style={[
                    styles.dot,
                    {
                      width: active ? 26 : 8,
                      backgroundColor: active
                        ? brandPalette.golden
                        : 'rgba(255,255,255,0.38)',
                    },
                  ]}
                />
              );
            })}
          </View>

          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.ctaBtn,
              { backgroundColor: brandPalette.ultramarineBlue },
              pressed && styles.pressed,
            ]}>
            <Text
              style={[
                styles.ctaText,
                { fontFamily: roofiTypography.fontFamily.bodyBold },
              ]}>
              {isLast ? 'Get Started' : 'Continue'}
            </Text>
            <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safeArea: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[3],
  },
  crestBadge: {
    height: 46,
    width: 98,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: roofiRadii.lg,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestImg: {
    width: '100%',
    height: '100%',
  },
  skipBtn: {
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  slideWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: roofiSpacing[5],
  },
  slideCard: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[3],
  },
  illustrationBox: {
    width: '100%',
    height: 210,
    borderRadius: roofiRadii.xl,
    backgroundColor: '#FFFFFF',
    padding: roofiSpacing[3],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: roofiSpacing[1],
  },
  illustration: {
    width: '100%',
    height: '100%',
  },
  tag: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  title: {
    fontSize: 28,
    lineHeight: 33,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
  },
  footer: {
    paddingHorizontal: roofiSpacing[5],
    paddingBottom: roofiSpacing[5],
    gap: roofiSpacing[5],
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  ctaBtn: {
    height: 54,
    borderRadius: roofiRadii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  pressed: { opacity: 0.84 },
});
