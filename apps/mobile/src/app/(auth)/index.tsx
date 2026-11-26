import { Image } from 'expo-image';
import { type Href, Redirect, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight, Bell, ChevronsRight } from 'lucide-react-native';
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

import { SrcMascot } from '@/components/ui/SrcMascot';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { storage, StorageKeys } from '@/lib/storage';
import { useAuthStore } from '@/stores/auth-store';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingSlide {
  key: 'notices' | 'resources' | 'campus';
  bg: string;
  align: 'left' | 'center';
  ctaLabel: string;
  subtitle: string;
  image: number;
}

const SLIDES: OnboardingSlide[] = [
  {
    key: 'notices',
    bg: '#F8DF45',
    align: 'left',
    ctaLabel: 'Continue',
    subtitle: 'Official SRC notices & urgent campus updates, even offline.',
    image: require('@/assets/images/onboarding-notices.jpg'),
  },
  {
    key: 'resources',
    bg: '#D5C6FD',
    align: 'left',
    ctaLabel: 'Continue',
    subtitle: 'Departmental past questions, SRC Constitution, and forms in one tap.',
    image: require('@/assets/images/onboarding-resources.jpg'),
  },
  {
    key: 'campus',
    bg: '#FF7949',
    align: 'center',
    ctaLabel: 'Get Started',
    subtitle: 'Navigate 43 landmarks across Main & Adako Jachie, and track welfare.',
    image: require('@/assets/images/onboarding-map.jpg'),
  },
];

const WAVEFORM_BARS = [6, 11, 16, 9, 18, 13, 7, 15, 19, 11, 8, 14, 10, 6];

function SlideHeadline({ slide }: { slide: OnboardingSlide }) {
  if (slide.key === 'notices') {
    return (
      <View style={styles.headlineBlock}>
        <Text style={styles.headlineText}>Stay</Text>
        <View style={styles.headlineRow}>
          <Text style={styles.headlineText}>In The</Text>
          <View style={styles.waveformPill}>
            <View style={styles.waveformBars}>
              {WAVEFORM_BARS.map((h, i) => (
                <View key={i} style={[styles.waveBar, { height: h }]} />
              ))}
            </View>
            <View style={styles.pillAccentCircle}>
              <Bell size={15} color="#FFFFFF" strokeWidth={2.3} />
            </View>
          </View>
        </View>
        <Text style={styles.headlineText}>Know</Text>
      </View>
    );
  }

  if (slide.key === 'resources') {
    return (
      <View style={styles.headlineBlock}>
        <View style={styles.headlineRow}>
          <Text style={styles.headlineText}>Study</Text>
          <View style={styles.labelPill}>
            <Text style={styles.labelPillText}>Resources</Text>
            <View style={styles.pillAccentCircle}>
              <ArrowRight size={15} color="#FFFFFF" strokeWidth={2.4} />
            </View>
          </View>
        </View>
        <Text style={styles.headlineText}>Anytime, Easily</Text>
        <Text style={styles.headlineText}>Anywhere</Text>
      </View>
    );
  }

  return (
    <View style={[styles.headlineBlock, styles.headlineCenter]}>
      <Text style={[styles.headlineText, styles.textCenter]}>
        Campus life{'\n'}made for you
      </Text>
    </View>
  );
}

export default function OnboardingScreen() {
  const status = useAuthStore((s) => s.status);
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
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
      if (
        viewableItems[0]?.index !== null &&
        viewableItems[0]?.index !== undefined
      ) {
        setActiveIndex(viewableItems[0].index);
      }
    },
  ).current;

  const activeSlide = SLIDES[activeIndex] ?? SLIDES[0];

  return (
    <View style={[styles.root, { backgroundColor: activeSlide.bg }]}>
      <StatusBar style="dark" />

      {/* Swipeable Full-Bleed Slides */}
      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        renderItem={({ item, index }) => (
          <View
            style={[
              styles.slide,
              { width: SCREEN_WIDTH, backgroundColor: item.bg },
            ]}>
            <SafeAreaView style={styles.slideSafe} edges={['top']}>
              {/* Interactive Mascot Badge + Subtle top-right Skip */}
              <View style={styles.topRow}>
                <View style={styles.mascotPill}>
                  <SrcMascot
                    state={item.key === 'campus' ? 'success' : 'guide'}
                    size={42}
                    animated={index === activeIndex}
                    hideHalo
                  />
                  <Text style={styles.mascotPillText}>SRC Guide</Text>
                </View>
                <Pressable
                  onPress={finishOnboarding}
                  hitSlop={12}
                  style={({ pressed }) => [
                    styles.skipBtn,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.skipText}>Skip</Text>
                </Pressable>
              </View>

              {/* Editorial Headline + Subtitle */}
              <View
                style={[
                  styles.copyArea,
                  item.align === 'center' && styles.copyAreaCenter,
                ]}>
                <SlideHeadline slide={item} />
                <Text
                  style={[
                    styles.subtitle,
                    item.align === 'center' && styles.textCenter,
                  ]}>
                  {item.subtitle}
                </Text>
              </View>

              {/* Seamless Editorial Illustration */}
              <View style={styles.illustrationWrap}>
                <Image
                  source={item.image}
                  style={styles.illustration}
                  contentFit="contain"
                  transition={150}
                />
              </View>
            </SafeAreaView>
          </View>
        )}
      />

      {/* Pinned Bottom Pagination & Dark Pill CTA */}
      <SafeAreaView edges={['bottom']} style={styles.footerSafe}>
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
                      width: active ? 20 : 6,
                      backgroundColor: active
                        ? '#111111'
                        : 'rgba(17, 17, 17, 0.25)',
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
              pressed && styles.pressed,
            ]}>
            <Text style={styles.ctaText}>{activeSlide.ctaLabel}</Text>
            <ChevronsRight size={20} color="#FFFFFF" strokeWidth={2.2} />
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  slide: {
    flex: 1,
  },
  slideSafe: {
    flex: 1,
    paddingHorizontal: roofiSpacing[6],
    paddingBottom: 120,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: roofiSpacing[1],
    paddingBottom: roofiSpacing[2],
  },
  mascotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 12,
    paddingLeft: 4,
    paddingVertical: 2,
    borderRadius: roofiRadii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
  mascotPillText: {
    color: '#111111',
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  skipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    backgroundColor: 'rgba(17, 17, 17, 0.08)',
  },
  skipText: {
    color: '#111111',
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  copyArea: {
    gap: 12,
    paddingTop: roofiSpacing[1],
  },
  copyAreaCenter: {
    alignItems: 'center',
  },
  headlineBlock: {
    gap: 4,
  },
  headlineCenter: {
    alignItems: 'center',
  },
  headlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  headlineText: {
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -0.8,
    color: '#111111',
    fontFamily: roofiTypography.fontFamily.display,
  },
  textCenter: {
    textAlign: 'center',
  },
  waveformPill: {
    height: 40,
    borderRadius: 999,
    backgroundColor: '#141414',
    paddingLeft: 14,
    paddingRight: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  waveformBars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
  },
  waveBar: {
    width: 2,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  labelPill: {
    height: 40,
    borderRadius: 999,
    backgroundColor: '#141414',
    paddingLeft: 16,
    paddingRight: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  labelPillText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pillAccentCircle: {
    height: 32,
    width: 32,
    borderRadius: 16,
    backgroundColor: '#FF5A1F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(17, 17, 17, 0.72)',
    fontFamily: roofiTypography.fontFamily.body,
    maxWidth: 300,
  },
  illustrationWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -roofiSpacing[4],
    overflow: 'visible',
  },
  illustration: {
    width: '100%',
    maxWidth: 380,
    aspectRatio: 1,
    transform: [{ scale: 1.16 }],
  },
  footerSafe: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  footer: {
    paddingHorizontal: roofiSpacing[6],
    paddingBottom: roofiSpacing[5],
    gap: 16,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 999,
  },
  ctaBtn: {
    height: 56,
    borderRadius: 999,
    backgroundColor: '#111111',
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: {
    opacity: 0.85,
  },
});
