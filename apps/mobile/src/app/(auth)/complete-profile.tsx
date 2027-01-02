/* eslint react-hooks/immutability: off -- Reanimated SharedValue writes in event handlers and worklets are intentional animation state. */
import { levelsForProgram } from '@kstu-src/shared';
import { Image } from 'expo-image';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ChevronsRight,
  GraduationCap,
  LogOut,
  Search,
  User,
  X,
} from '@/components/ui/icons';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  roofiMotion,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import {
  useAcademicHierarchy,
  useCompleteProfile,
  useLogout,
} from '@/hooks/use-auth';
import { formatIndexNumber } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const SRC_LOGO = require('@/assets/images/src.jpeg');
const LEVELS = ['100', '200', '300', '400'] as const;
const SCREEN_HEIGHT = Dimensions.get('window').height;
const EASE_OUT = roofiMotion.easeOut;
const SPRING_CONFIG = roofiMotion.spring;

interface PickerItem {
  id: number;
  name: string;
}

type ActivePicker = 'faculty' | 'department' | 'program' | null;

export default function CompleteProfileScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  const skipProgramForSession = useAuthStore((s) => s.skipProgramForSession);
  const hierarchyQuery = useAcademicHierarchy();
  const completeMutation = useCompleteProfile();
  const logoutMutation = useLogout();

  const canvasBg = theme.background;
  const fieldBg = theme.surface;
  const fieldFilledBg = theme.surface;
  const fieldBorder = theme.border;
  const primaryBtnBg = theme.primary;
  const primaryBtnFg = theme.onPrimary;

  const isReturningForProgram = Boolean(
    user?.name?.trim() && user?.faculty_id && !user?.program_id,
  );

  const [fullName, setFullName] = useState(user?.name?.trim() ?? '');
  const [nameFocused, setNameFocused] = useState(false);
  const [selectedFacultyId, setSelectedFacultyId] = useState<number | null>(
    user?.faculty_id ?? null,
  );
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(
    user?.dept_id ?? null,
  );
  const [selectedProgramId, setSelectedProgramId] = useState<number | null>(
    user?.program_id ?? null,
  );
  const [level, setLevel] = useState<string>(user?.current_level || '100');

  const [activePicker, setActivePicker] = useState<ActivePicker>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  // ── Sheet animation state ──
  const reduceMotion = useReducedMotion();
  const sheetHeight = useSharedValue(SCREEN_HEIGHT * 0.72);
  const backdropOpacity = useSharedValue(0);
  const sheetOpacity = useSharedValue(1);
  const sheetTranslateY = useSharedValue(SCREEN_HEIGHT);
  const isClosingRef = useRef(false);

  const finalizeClose = useCallback(() => {
    setModalVisible(false);
    setActivePicker(null);
    setPickerSearch('');
    isClosingRef.current = false;
  }, []);

  const requestClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    backdropOpacity.value = withTiming(0, {
      duration: 180,
      easing: EASE_OUT,
    });
    if (reduceMotion) {
      sheetOpacity.value = withTiming(
        0,
        { duration: 180, easing: EASE_OUT },
        (done) => {
          if (done) runOnJS(finalizeClose)();
        },
      );
    } else {
      sheetTranslateY.value = withTiming(
        sheetHeight.value,
        { duration: 220, easing: EASE_OUT },
        (done) => {
          if (done) runOnJS(finalizeClose)();
        },
      );
    }
  }, [backdropOpacity, sheetOpacity, sheetTranslateY, sheetHeight, finalizeClose, reduceMotion]);

  const faculties = useMemo(
    () => hierarchyQuery.data?.faculties ?? [],
    [hierarchyQuery.data?.faculties],
  );

  const departments = useMemo(() => {
    const all = hierarchyQuery.data?.departments ?? [];
    if (!selectedFacultyId) return [];
    return all.filter((d) => d.faculty_id === selectedFacultyId);
  }, [hierarchyQuery.data?.departments, selectedFacultyId]);

  const programs = useMemo(() => {
    const all = hierarchyQuery.data?.programs ?? [];
    if (selectedDeptId) {
      return all.filter((p) => p.department_id === selectedDeptId);
    }
    if (selectedFacultyId) {
      const deptIds = new Set(departments.map((d) => d.id));
      return all.filter((p) => deptIds.has(p.department_id));
    }
    return [];
  }, [
    hierarchyQuery.data?.programs,
    selectedDeptId,
    selectedFacultyId,
    departments,
  ]);

  const selectedFaculty = faculties.find((f) => f.id === selectedFacultyId);
  const selectedDept = departments.find((d) => d.id === selectedDeptId);
  const selectedProgram = programs.find((p) => p.id === selectedProgramId);
  const availableLevels = useMemo(
    () =>
      selectedProgram
        ? levelsForProgram(selectedProgram.program_type, selectedProgram.level_count)
        : [...LEVELS],
    [selectedProgram],
  );

  const pickerConfig = useMemo(() => {
    if (activePicker === 'faculty') {
      return {
        title: 'Select Faculty',
        placeholder: 'Search faculties...',
        items: faculties as PickerItem[],
        selectedId: selectedFacultyId,
      };
    }
    if (activePicker === 'department') {
      return {
        title: 'Select Department',
        placeholder: 'Search departments...',
        items: departments as PickerItem[],
        selectedId: selectedDeptId,
      };
    }
    if (activePicker === 'program') {
      return {
        title: 'Select Programme',
        placeholder: 'Search programmes...',
        items: programs as PickerItem[],
        selectedId: selectedProgramId,
      };
    }
    return null;
  }, [
    activePicker,
    faculties,
    departments,
    programs,
    selectedFacultyId,
    selectedDeptId,
    selectedProgramId,
  ]);

  const filteredPickerItems = useMemo(() => {
    if (!pickerConfig) return [];
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return pickerConfig.items;
    return pickerConfig.items.filter((item) =>
      item.name.toLowerCase().includes(q),
    );
  }, [pickerConfig, pickerSearch]);

  const handlePickerSelect = (id: number) => {
    if (activePicker === 'faculty') {
      setSelectedFacultyId(id);
      setSelectedDeptId(null);
      setSelectedProgramId(null);
    } else if (activePicker === 'department') {
      setSelectedDeptId(id);
      setSelectedProgramId(null);
    } else if (activePicker === 'program') {
      setSelectedProgramId(id);
      const prog = programs.find((p) => p.id === id);
      const valid = levelsForProgram(prog?.program_type, prog?.level_count);
      if (!valid.includes(level as (typeof LEVELS)[number])) {
        setLevel(valid[0] ?? '100');
      }
    }
    requestClose();
  };

  const openPicker = (kind: Exclude<ActivePicker, null>) => {
    setPickerSearch('');
    setActivePicker(kind);
    setModalVisible(true);
    // Reset and animate open
    backdropOpacity.value = 0;
    backdropOpacity.value = withTiming(1, {
      duration: reduceMotion ? 180 : roofiMotion.duration.modal,
      easing: EASE_OUT,
    });
    if (reduceMotion) {
      sheetTranslateY.value = 0;
      sheetOpacity.value = 0;
      sheetOpacity.value = withTiming(1, {
        duration: 180,
        easing: EASE_OUT,
      });
    } else {
      sheetOpacity.value = 1;
      sheetTranslateY.value = sheetHeight.value;
      sheetTranslateY.value = withTiming(0, {
        duration: roofiMotion.duration.drawer,
        easing: roofiMotion.easeDrawer,
      });
    }
    isClosingRef.current = false;
  };

  // ── Pan-to-dismiss gesture ──
  const sheetPan = Gesture.Pan()
    .onBegin(() => {
      'worklet';
      cancelAnimation(sheetTranslateY);
      cancelAnimation(backdropOpacity);
    })
    .onUpdate((e) => {
      'worklet';
      if (e.translationY >= 0) {
        sheetTranslateY.value = e.translationY;
        backdropOpacity.value = interpolate(
          e.translationY,
          [0, sheetHeight.value],
          [1, 0],
          Extrapolation.CLAMP,
        );
      } else {
        // Rubber-band upward
        sheetTranslateY.value = e.translationY * 0.2;
      }
    })
    // eslint-disable-next-line react-hooks/refs -- Gesture worklets intentionally read Reanimated SharedValues.
    .onEnd((e) => {
      'worklet';
      const velocityPxMs = e.velocityY / 1000;
      if (
        e.translationY > sheetHeight.value * 0.25 ||
        velocityPxMs > 0.11
      ) {
        // Dismiss
        backdropOpacity.value = withTiming(0, {
          duration: 180,
          easing: EASE_OUT,
        });
        sheetTranslateY.value = reduceMotion
          ? withTiming(
              sheetHeight.value,
              { duration: 160, easing: EASE_OUT },
              (done) => {
                if (done) runOnJS(finalizeClose)();
              },
            )
          : withSpring(
              sheetHeight.value,
              {
                velocity: e.velocityY,
                duration: 280,
                dampingRatio: 1,
              },
              (done) => {
                if (done) runOnJS(finalizeClose)();
              },
            );
      } else {
        // Spring back
        sheetTranslateY.value = reduceMotion
          ? withTiming(0, { duration: 140, easing: EASE_OUT })
          : withSpring(0, SPRING_CONFIG);
        backdropOpacity.value = withTiming(1, {
          duration: 160,
          easing: EASE_OUT,
        });
      }
    });

  // ── Animated styles ──
  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetAnimStyle = useAnimatedStyle(() => ({
    opacity: sheetOpacity.value,
    transform: [{ translateY: sheetTranslateY.value }],
  }));

  const handleSave = (skipProgram = false) => {
    if (!fullName.trim()) {
      toast.warning('Full Name Required', 'Please enter your full name.');
      return;
    }
    if (!selectedFacultyId) {
      toast.warning('Faculty Required', 'Please select your faculty.');
      return;
    }
    if (!skipProgram && !selectedProgramId) {
      toast.warning(
        'Select Programme',
        'Pick your programme from the list, or tap "Skip for now" if it is not listed yet.',
      );
      return;
    }

    if (isReturningForProgram && skipProgram) {
      skipProgramForSession();
      return;
    }

    completeMutation.mutate(
      {
        name: fullName.trim(),
        index_no: formatIndexNumber(user?.index_no) || undefined,
        faculty_id: selectedFacultyId,
        dept_id: selectedDeptId,
        program_id: skipProgram ? null : selectedProgramId,
        current_level: level,
        skipProgram,
      },
      {
        onSuccess: (updated) => {
          toast.success(
            skipProgram ? 'Profile Saved' : 'Profile Completed',
            `Welcome to KsTU SRC Connect, ${updated.name.trim()}!`,
          );
        },
        onError: (err) => {
          toast.error('Could Not Save Profile', err.message);
        },
      },
    );
  };

  if (status === 'signedOut') {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Top Bar */}
            <View style={styles.mainBlock}>
              <View style={styles.topRow}>
                <View style={styles.brandRow}>
                  <Image
                    source={SRC_LOGO}
                    style={[styles.logoImg, { borderColor: fieldBorder }]}
                    contentFit="cover"
                  />
                  <View style={styles.brandTextWrap}>
                    <Text
                      style={[styles.brandPrimary, { color: theme.foreground }]}>
                      KsTU SRC
                    </Text>
                    <Text
                      style={[styles.brandAccent, { color: theme.primaryText }]}>
                      Connect
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => logoutMutation.mutate()}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.signOutPill,
                    { backgroundColor: fieldBg, borderColor: fieldBorder },
                    pressed && styles.pressed,
                  ]}>
                  <LogOut size={14} color={theme.secondary} strokeWidth={2} />
                  <Text
                    style={[styles.signOutText, { color: theme.secondary }]}>
                    Sign out
                  </Text>
                </Pressable>
              </View>

              {/* Editorial Header */}
              <View style={styles.header}>
                <Text style={[styles.title, { color: theme.foreground }]}>
                  {isReturningForProgram
                    ? 'Select your\nprogramme'
                    : 'Complete your\nprofile'}
                </Text>
                <Text style={[styles.subtitle, { color: theme.secondary }]}>
                  {isReturningForProgram
                    ? 'Your name and faculty are saved. Choose your programme to personalize notices and past questions.'
                    : 'Signed in as '}
                  {!isReturningForProgram ? (
                    <Text
                      style={[
                        styles.subtitleStrong,
                        { color: theme.foreground },
                      ]}>
                      {user?.email || 'KsTU Student'}
                    </Text>
                  ) : null}
                </Text>
              </View>

              {/* Form Fields */}
              <View style={styles.form}>
                {!isReturningForProgram ? (
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                      Full Name{' '}
                      <Text style={{ color: theme.error }}>*</Text>
                    </Text>
                    <View
                      style={[
                        styles.inputWrap,
                        {
                          backgroundColor: nameFocused
                            ? fieldFilledBg
                            : fieldBg,
                          borderColor: nameFocused
                            ? theme.primary
                            : fieldBorder,
                        },
                      ]}>
                      <User
                        size={18}
                        color={nameFocused ? theme.primary : theme.mutedText}
                        strokeWidth={1.8}
                      />
                      <TextInput
                        style={[styles.input, { color: theme.foreground }]}
                        value={fullName}
                        onChangeText={setFullName}
                        onFocus={() => setNameFocused(true)}
                        onBlur={() => setNameFocused(false)}
                        placeholder="e.g. Kwame Mensah"
                        placeholderTextColor={theme.mutedText}
                        autoCapitalize="words"
                        returnKeyType="done"
                      />
                    </View>
                  </View>
                ) : null}

                {!isReturningForProgram ? (
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                      Faculty <Text style={{ color: theme.error }}>*</Text>
                    </Text>
                    <Pressable
                      onPress={() => openPicker('faculty')}
                      disabled={hierarchyQuery.isLoading}
                      style={({ pressed }) => [
                        styles.selectorRow,
                        {
                          backgroundColor: selectedFaculty
                            ? fieldFilledBg
                            : fieldBg,
                          borderColor: fieldBorder,
                        },
                        pressed && styles.pressed,
                      ]}>
                      <Building2
                        size={18}
                        color={
                          selectedFaculty ? theme.primaryText : theme.mutedText
                        }
                        strokeWidth={1.8}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.selectorText,
                          {
                            color: selectedFaculty
                              ? theme.foreground
                              : theme.mutedText,
                          },
                        ]}>
                        {hierarchyQuery.isLoading
                          ? 'Loading faculties...'
                          : selectedFaculty?.name || 'Choose your faculty'}
                      </Text>
                      {hierarchyQuery.isLoading ? (
                        <ActivityIndicator size="small" color={theme.primary} />
                      ) : (
                        <ChevronDown size={18} color={theme.mutedText} />
                      )}
                    </Pressable>
                  </View>
                ) : null}

                {selectedFacultyId && departments.length > 0 ? (
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                      Department
                    </Text>
                    <Pressable
                      onPress={() => openPicker('department')}
                      style={({ pressed }) => [
                        styles.selectorRow,
                        {
                          backgroundColor: selectedDept
                            ? fieldFilledBg
                            : fieldBg,
                          borderColor: fieldBorder,
                        },
                        pressed && styles.pressed,
                      ]}>
                      <BookOpen
                        size={18}
                        color={
                          selectedDept ? theme.primaryText : theme.mutedText
                        }
                        strokeWidth={1.8}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.selectorText,
                          {
                            color: selectedDept
                              ? theme.foreground
                              : theme.mutedText,
                          },
                        ]}>
                        {selectedDept?.name || 'Choose your department'}
                      </Text>
                      <ChevronDown size={18} color={theme.mutedText} />
                    </Pressable>
                  </View>
                ) : null}

                {selectedFacultyId ? (
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                      Programme
                    </Text>
                    {programs.length === 0 ? (
                      <View
                        style={[
                          styles.emptyNotice,
                          { backgroundColor: fieldBg },
                        ]}>
                        <Text
                          style={[styles.emptyHint, { color: theme.secondary }]}>
                          No programmes listed for this selection yet. Tap{' '}
                          <Text
                            style={[
                              styles.subtitleStrong,
                              { color: theme.foreground },
                            ]}>
                            Skip for now
                          </Text>{' '}
                          below and select it later once added.
                        </Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => openPicker('program')}
                        style={({ pressed }) => [
                          styles.selectorRow,
                          {
                            backgroundColor: selectedProgram
                              ? fieldFilledBg
                              : fieldBg,
                            borderColor: fieldBorder,
                          },
                          pressed && styles.pressed,
                        ]}>
                        <GraduationCap
                          size={18}
                          color={
                            selectedProgram
                              ? theme.primaryText
                              : theme.mutedText
                          }
                          strokeWidth={1.8}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.selectorText,
                            {
                              color: selectedProgram
                                ? theme.foreground
                                : theme.mutedText,
                            },
                          ]}>
                          {selectedProgram?.name || 'Choose your programme'}
                        </Text>
                        <ChevronDown size={18} color={theme.mutedText} />
                      </Pressable>
                    )}
                  </View>
                ) : null}

                {!isReturningForProgram ? (
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                      Current Level
                    </Text>
                    <View style={styles.levelRow}>
                      {availableLevels.map((lvl) => {
                        const active = level === lvl;
                        return (
                          <Pressable
                            key={lvl}
                            onPress={() => setLevel(lvl)}
                            style={[
                              styles.levelPill,
                              {
                                backgroundColor: active
                                  ? theme.personal.surface
                                  : fieldBg,
                                borderColor: active
                                  ? theme.primary
                                  : fieldBorder,
                              },
                            ]}>
                            <Text
                              style={[
                                styles.levelText,
                                {
                                  color: active
                                    ? theme.personal.ink
                                    : theme.secondary,
                                },
                              ]}>
                              L{lvl}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Bottom Action Buttons */}
            <View style={styles.footerActions}>
              <Pressable
                disabled={completeMutation.isPending}
                onPress={() => handleSave(false)}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: primaryBtnBg },
                  (completeMutation.isPending || pressed) && styles.pressed,
                ]}>
                {completeMutation.isPending ? (
                  <ActivityIndicator color={primaryBtnFg} />
                ) : (
                  <>
                    <Text
                      style={[
                        styles.primaryButtonText,
                        { color: primaryBtnFg },
                      ]}>
                      {isReturningForProgram
                        ? 'Save Programme'
                        : 'Save & Continue'}
                    </Text>
                    <ChevronsRight
                      size={20}
                      color={primaryBtnFg}
                      strokeWidth={2.2}
                    />
                  </>
                )}
              </Pressable>

              {!selectedProgramId ? (
                <Pressable
                  disabled={completeMutation.isPending}
                  onPress={() => handleSave(true)}
                  style={({ pressed }) => [
                    styles.skipButton,
                    {
                      backgroundColor: isDark ? '#1C1D21' : '#FFFFFF',
                      borderColor: fieldBorder,
                    },
                    pressed && styles.pressed,
                  ]}>
                  <Text
                    style={[styles.skipButtonText, { color: theme.secondary }]}>
                    Programme not in list? Skip for now
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Searchable Bottom-Sheet Picker Modal */}
      <Modal
        visible={modalVisible}
        animationType="none"
        transparent
        onRequestClose={requestClose}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.modalBackdropBase}>
            <Animated.View style={[styles.modalScrimAnimated, backdropAnimStyle]}>
              <Pressable
                style={StyleSheet.absoluteFill}
                accessibilityRole="button"
                accessibilityLabel="Dismiss picker"
                onPress={requestClose}
              />
            </Animated.View>
            <Animated.View
              style={[
                styles.sheet,
                { backgroundColor: theme.surface },
                sheetAnimStyle,
              ]}
              onLayout={(e) => {
                sheetHeight.value = e.nativeEvent.layout.height;
              }}>
              <GestureDetector gesture={sheetPan}>
                <View>
                  <View
                    style={[
                      styles.sheetHandle,
                      { backgroundColor: isDark ? '#3F424D' : '#CBD5E1' },
                    ]}
                  />

                  <View style={styles.sheetHeader}>
                    <Text
                      accessibilityRole="header"
                      style={[styles.sheetTitle, { color: theme.foreground }]}>
                      {pickerConfig?.title}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Close picker"
                      onPress={requestClose}
                      hitSlop={10}
                      style={[
                        styles.sheetCloseBtn,
                        { backgroundColor: theme.surfaceSubtle },
                      ]}>
                      <X size={18} color={theme.secondary} />
                    </Pressable>
                  </View>
                </View>
              </GestureDetector>

              <View
                style={[
                  styles.sheetSearchWrap,
                  {
                    backgroundColor: theme.background,
                    borderColor: fieldBorder,
                  },
                ]}>
                <Search size={17} color={theme.mutedText} strokeWidth={1.8} />
                <TextInput
                  style={[styles.sheetSearchInput, { color: theme.foreground }]}
                  value={pickerSearch}
                  onChangeText={setPickerSearch}
                  placeholder={pickerConfig?.placeholder}
                  placeholderTextColor={theme.mutedText}
                  keyboardAppearance={isDark ? 'dark' : 'light'}
                  autoCorrect={false}
                />
                {pickerSearch ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    onPress={() => setPickerSearch('')}
                    hitSlop={14}>
                    <X size={16} color={theme.mutedText} />
                  </Pressable>
                ) : null}
              </View>

              <FlatList
                data={filteredPickerItems}
                keyExtractor={(item) => String(item.id)}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                contentContainerStyle={styles.sheetList}
                ListEmptyComponent={
                  <Text style={[styles.sheetEmpty, { color: theme.mutedText }]}>
                    {hierarchyQuery.isError
                      ? 'Could not load options. Check your connection and try again.'
                      : 'No matching options found.'}
                  </Text>
                }
                renderItem={({ item }) => {
                  const active = pickerConfig?.selectedId === item.id;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={item.name}
                      accessibilityState={{ selected: active }}
                      onPress={() => handlePickerSelect(item.id)}
                      style={({ pressed }) => [
                        styles.sheetRow,
                        active && { backgroundColor: theme.personal.surface },
                        pressed && styles.pressed,
                      ]}>
                      <Text
                        style={[
                          styles.sheetRowText,
                          {
                            color: active
                              ? theme.personal.ink
                              : theme.foreground,
                          },
                          active && styles.sheetRowTextActive,
                        ]}>
                        {item.name}
                      </Text>
                      {active ? (
                        <Check
                          size={18}
                          color={theme.personal.ink}
                          strokeWidth={2.4}
                        />
                      ) : null}
                    </Pressable>
                  );
                }}
              />
            </Animated.View>
          </KeyboardAvoidingView>
        </GestureHandlerRootView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: roofiSpacing[6],
    paddingTop: roofiSpacing[5],
    paddingBottom: roofiSpacing[6],
    justifyContent: 'space-between',
    gap: roofiSpacing[6],
  },
  mainBlock: { gap: roofiSpacing[6] },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoImg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
  },
  brandTextWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  brandPrimary: {
    fontSize: 17,
    fontFamily: roofiTypography.fontFamily.display,
  },
  brandAccent: {
    fontSize: 17,
    fontFamily: roofiTypography.fontFamily.display,
  },
  signOutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
  },
  signOutText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  header: { gap: 8 },
  title: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.7,
    fontFamily: roofiTypography.fontFamily.display,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: roofiTypography.fontFamily.body,
  },
  subtitleStrong: {
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  form: { gap: roofiSpacing[4] },
  fieldGroup: { gap: 7 },
  fieldLabel: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    minHeight: 52,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 12,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    minHeight: 52,
    paddingVertical: 12,
  },
  selectorText: {
    flex: 1,
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.body,
  },
  emptyNotice: {
    borderRadius: 14,
    borderCurve: 'continuous',
    padding: 14,
  },
  emptyHint: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: roofiTypography.fontFamily.body,
  },
  levelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  levelPill: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  footerActions: { gap: 12, paddingTop: 8 },
  primaryButton: {
    height: 56,
    borderRadius: roofiRadii.pill,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryButtonText: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  skipButton: {
    height: 48,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButtonText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: { opacity: 0.84 },
  modalBackdropBase: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalScrimAnimated: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '78%',
    paddingBottom: 32,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  sheetTitle: {
    fontSize: 20,
    fontFamily: roofiTypography.fontFamily.display,
  },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 20,
    marginBottom: 10,
    paddingHorizontal: 14,
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
  },
  sheetSearchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  sheetList: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 4,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 14,
  },
  sheetRowText: {
    flex: 1,
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.body,
  },
  sheetRowTextActive: {
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  sheetEmpty: {
    textAlign: 'center',
    paddingVertical: 28,
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.body,
  },
});
