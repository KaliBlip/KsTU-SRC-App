/* eslint react-hooks/immutability: off -- Reanimated SharedValue writes in event handlers and worklets are intentional animation state. */
import { levelsForProgram } from '@kstu-src/shared';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import {
  BookOpen,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Hash,
  Phone,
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
} from '@/hooks/use-auth';
import { formatIndexNumber } from '@/lib/format';
import { toast } from '@/lib/toast';
import { safeBack } from '@/lib/navigation';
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

type ActivePicker = 'faculty' | 'department' | 'program' | 'level' | 'year' | null;

export default function EditProfileScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const user = useAuthStore((s) => s.user);
  const hierarchyQuery = useAcademicHierarchy();
  const completeMutation = useCompleteProfile();

  const canvasBg = isDark ? '#111214' : '#FFFFFF';
  const fieldBg = isDark ? '#1C1D21' : '#F8F9FA';
  const fieldFilledBg = isDark ? '#22242A' : '#FFFFFF';
  const fieldBorder = isDark ? '#2A2C33' : '#E2E8F0';
  const primaryBtnBg = isDark ? '#FFFFFF' : '#111111';
  const primaryBtnFg = isDark ? '#111111' : '#FFFFFF';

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
  const [semester, setSemester] = useState<number>(user?.current_sem || 1);
  const admissionYear = user?.yr_of_admission || '';
  const [completionYear, setCompletionYear] = useState(
    user?.yr_of_completion || '',
  );
  const [indexNo, setIndexNo] = useState(formatIndexNumber(user?.index_no) || '');
  const [indexFocused, setIndexFocused] = useState(false);
  const [phone, setPhone] = useState(user?.phone || '');
  const [phoneFocused, setPhoneFocused] = useState(false);
  const gender = (user?.gender as 'male' | 'female' | null) || null;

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
    if (activePicker === 'level') {
      return {
        title: 'Select Level',
        placeholder: 'Search levels...',
        items: availableLevels.map((l, i) => ({ id: i, name: `Level ${l}` })) as PickerItem[],
        selectedId: availableLevels.indexOf(level as (typeof LEVELS)[number]),
      };
    }
    if (activePicker === 'year') {
      const currentYear = new Date().getFullYear();
      const years = Array.from({ length: 10 }, (_, i) => ({
        id: currentYear + i,
        name: String(currentYear + i),
      }));
      return {
        title: 'Select Year',
        placeholder: 'Search years...',
        items: years,
        selectedId: completionYear ? parseInt(completionYear) : null,
      };
    }
    return null;
  }, [
    activePicker,
    faculties,
    departments,
    programs,
    availableLevels,
    selectedFacultyId,
    selectedDeptId,
    selectedProgramId,
    level,
    completionYear,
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
    } else if (activePicker === 'level') {
      setLevel(availableLevels[id] ?? '100');
    } else if (activePicker === 'year') {
      setCompletionYear(String(id));
    }
    requestClose();
  };

  const openPicker = (kind: Exclude<ActivePicker, null>) => {
    setPickerSearch('');
    setActivePicker(kind);
    setModalVisible(true);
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
        sheetTranslateY.value = reduceMotion
          ? withTiming(0, { duration: 140, easing: EASE_OUT })
          : withSpring(0, SPRING_CONFIG);
        backdropOpacity.value = withTiming(1, {
          duration: 160,
          easing: EASE_OUT,
        });
      }
    });

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetAnimStyle = useAnimatedStyle(() => ({
    opacity: sheetOpacity.value,
    transform: [{ translateY: sheetTranslateY.value }],
  }));

  const handleSave = () => {
    if (!fullName.trim()) {
      toast.warning('Full Name Required', 'Please enter your full name.');
      return;
    }
    if (!selectedFacultyId) {
      toast.warning('Faculty Required', 'Please select your faculty.');
      return;
    }

    completeMutation.mutate(
      {
        name: fullName.trim(),
        index_no: indexNo.trim() || undefined,
        gender: gender || undefined,
        phone: phone.trim() || undefined,
        faculty_id: selectedFacultyId,
        dept_id: selectedDeptId,
        program_id: selectedProgramId,
        current_level: level,
        current_sem: semester,
        yr_of_admission: admissionYear.trim() || undefined,
        yr_of_completion: completionYear.trim() || undefined,
      },
      {
        onSuccess: (updated) => {
          toast.success('Profile Updated', 'Your profile has been saved.');
        },
        onError: (err) => {
          toast.error('Could Not Save Profile', err.message);
        },
      },
    );
  };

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
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <Image
                  source={SRC_LOGO}
                  style={[styles.logoImg, { borderColor: fieldBorder }]}
                  contentFit="cover"
                />
                <View style={styles.brandTextWrap}>
                  <Text style={[styles.brandPrimary, { color: theme.foreground }]}>
                    KsTU SRC
                  </Text>
                  <Text style={[styles.brandAccent, { color: theme.primaryText }]}>
                    Connect
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => safeBack('/profile')}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.backBtn,
                  { backgroundColor: fieldBg, borderColor: fieldBorder },
                  pressed && styles.pressed,
                ]}>
                <ChevronLeft size={18} color={theme.foreground} strokeWidth={2.2} />
                <Text style={[styles.backText, { color: theme.foreground }]}>
                  Back
                </Text>
              </Pressable>
            </View>

            {/* Editorial Header */}
            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.foreground }]}>
                Edit Profile
              </Text>
              <Text style={[styles.subtitle, { color: theme.secondary }]}>
                Update your academic and personal information.
              </Text>
            </View>

            {/* Form Fields */}
            <View style={styles.form}>
              {/* Full Name */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                  Full Name <Text style={{ color: theme.error }}>*</Text>
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: nameFocused ? fieldFilledBg : fieldBg,
                      borderColor: nameFocused ? theme.primary : fieldBorder,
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
                    returnKeyType="next"
                  />
                </View>
              </View>

              {/* Index Number */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                  Index Number
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: indexFocused ? fieldFilledBg : fieldBg,
                      borderColor: indexFocused ? theme.primary : fieldBorder,
                    },
                  ]}>
                  <Hash
                    size={18}
                    color={indexFocused ? theme.primary : theme.mutedText}
                    strokeWidth={1.8}
                  />
                  <TextInput
                    style={[
                      styles.input,
                      styles.monoInput,
                      { color: theme.foreground },
                    ]}
                    value={indexNo}
                    onChangeText={(t) => setIndexNo(t.replace(/\s+/g, ''))}
                    onFocus={() => setIndexFocused(true)}
                    onBlur={() => setIndexFocused(false)}
                    placeholder="051234567890"
                    placeholderTextColor={theme.mutedText}
                    keyboardType="number-pad"
                    returnKeyType="next"
                  />
                </View>
              </View>

              {/* Faculty */}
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
                      backgroundColor: selectedFaculty ? fieldFilledBg : fieldBg,
                      borderColor: fieldBorder,
                    },
                    pressed && styles.pressed,
                  ]}>
                  <Building2
                    size={18}
                    color={selectedFaculty ? theme.primaryText : theme.mutedText}
                    strokeWidth={1.8}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.selectorText,
                      {
                        color: selectedFaculty ? theme.foreground : theme.mutedText,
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

              {/* Department */}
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
                        backgroundColor: selectedDept ? fieldFilledBg : fieldBg,
                        borderColor: fieldBorder,
                      },
                      pressed && styles.pressed,
                    ]}>
                    <BookOpen
                      size={18}
                      color={selectedDept ? theme.primaryText : theme.mutedText}
                      strokeWidth={1.8}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.selectorText,
                        {
                          color: selectedDept ? theme.foreground : theme.mutedText,
                        },
                      ]}>
                      {selectedDept?.name || 'Choose your department'}
                    </Text>
                    <ChevronDown size={18} color={theme.mutedText} />
                  </Pressable>
                </View>
              ) : null}

              {/* Programme */}
              {selectedFacultyId ? (
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                    Programme
                  </Text>
                  {programs.length === 0 ? (
                    <View
                      style={[styles.emptyNotice, { backgroundColor: fieldBg }]}>
                      <Text style={[styles.emptyHint, { color: theme.secondary }]}>
                        No programmes listed for this selection yet.
                      </Text>
                    </View>
                  ) : (
                    <Pressable
                      onPress={() => openPicker('program')}
                      style={({ pressed }) => [
                        styles.selectorRow,
                        {
                          backgroundColor: selectedProgram ? fieldFilledBg : fieldBg,
                          borderColor: fieldBorder,
                        },
                        pressed && styles.pressed,
                      ]}>
                      <GraduationCap
                        size={18}
                        color={selectedProgram ? theme.primaryText : theme.mutedText}
                        strokeWidth={1.8}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.selectorText,
                          {
                            color: selectedProgram ? theme.foreground : theme.mutedText,
                          },
                        ]}>
                        {selectedProgram?.name || 'Choose your programme'}
                      </Text>
                      <ChevronDown size={18} color={theme.mutedText} />
                    </Pressable>
                  )}
                </View>
              ) : null}

              {/* Level */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                  Current Level
                </Text>
                <Pressable
                  onPress={() => openPicker('level')}
                  style={({ pressed }) => [
                    styles.selectorRow,
                    {
                      backgroundColor: fieldFilledBg,
                      borderColor: fieldBorder,
                    },
                    pressed && styles.pressed,
                  ]}>
                  <GraduationCap
                    size={18}
                    color={theme.primaryText}
                    strokeWidth={1.8}
                  />
                  <Text
                    style={[styles.selectorText, { color: theme.foreground }]}>
                    Level {level}
                  </Text>
                  <ChevronDown size={18} color={theme.mutedText} />
                </Pressable>
              </View>

              {/* Semester */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                  Current Semester
                </Text>
                <View style={styles.semesterRow}>
                  {[1, 2].map((sem) => (
                    <Pressable
                      key={sem}
                      onPress={() => setSemester(sem)}
                      style={({ pressed }) => [
                        styles.semesterPill,
                        {
                          backgroundColor:
                            semester === sem
                              ? primaryBtnBg
                              : fieldBg,
                          borderColor: fieldBorder,
                        },
                        pressed && styles.pressed,
                      ]}>
                      <Text
                        style={[
                          styles.semesterText,
                          {
                            color:
                              semester === sem
                                ? primaryBtnFg
                                : theme.foreground,
                          },
                        ]}>
                        Sem {sem}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Phone */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                  Phone Number
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: phoneFocused ? fieldFilledBg : fieldBg,
                      borderColor: phoneFocused ? theme.primary : fieldBorder,
                    },
                  ]}>
                  <Phone
                    size={18}
                    color={phoneFocused ? theme.primary : theme.mutedText}
                    strokeWidth={1.8}
                  />
                  <TextInput
                    style={[styles.input, { color: theme.foreground }]}
                    value={phone}
                    onChangeText={setPhone}
                    onFocus={() => setPhoneFocused(true)}
                    onBlur={() => setPhoneFocused(false)}
                    placeholder="+233 XX XXX XXXX"
                    placeholderTextColor={theme.mutedText}
                    keyboardType="phone-pad"
                    returnKeyType="next"
                  />
                </View>
              </View>

              {/* Year of Completion */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                  Expected Year of Completion
                </Text>
                <Pressable
                  onPress={() => openPicker('year')}
                  style={({ pressed }) => [
                    styles.selectorRow,
                    {
                      backgroundColor: completionYear ? fieldFilledBg : fieldBg,
                      borderColor: fieldBorder,
                    },
                    pressed && styles.pressed,
                  ]}>
                  <Calendar
                    size={18}
                    color={completionYear ? theme.primaryText : theme.mutedText}
                    strokeWidth={1.8}
                  />
                  <Text
                    style={[
                      styles.selectorText,
                      {
                        color: completionYear ? theme.foreground : theme.mutedText,
                      },
                    ]}>
                    {completionYear || 'Select year'}
                  </Text>
                  <ChevronDown size={18} color={theme.mutedText} />
                </Pressable>
              </View>

              {/* Save Button */}
              <Pressable
                style={({ pressed }) => [
                  styles.saveButton,
                  { backgroundColor: primaryBtnBg },
                  (completeMutation.isPending || pressed) && styles.pressed,
                ]}
                onPress={handleSave}
                disabled={completeMutation.isPending}>
                {completeMutation.isPending ? (
                  <ActivityIndicator color={primaryBtnFg} />
                ) : (
                  <>
                    <Text
                      style={[
                        styles.saveButtonText,
                        { color: primaryBtnFg },
                      ]}>
                      Save Changes
                    </Text>
                    <ChevronRight
                      size={20}
                      color={primaryBtnFg}
                      strokeWidth={2.2}
                    />
                  </>
                )}
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Picker Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={requestClose}>
        <GestureHandlerRootView style={StyleSheet.absoluteFill}>
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: 'rgba(0,0,0,0.45)' },
              backdropAnimStyle,
            ]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss picker"
              style={StyleSheet.absoluteFill}
              onPress={requestClose}
            />
          </Animated.View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            pointerEvents="box-none"
            style={StyleSheet.absoluteFill}>
            <Animated.View style={[styles.sheetContainer, sheetAnimStyle]}>
              <GestureDetector gesture={sheetPan}>
                <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
                  <View
                    style={[
                      styles.sheetHandle,
                      { backgroundColor: theme.border },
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
                      style={({ pressed }) => [
                        styles.sheetClose,
                        pressed && styles.pressed,
                      ]}>
                      <X size={20} color={theme.mutedText} strokeWidth={2} />
                    </Pressable>
                  </View>

                  {pickerConfig && (
                    <>
                      <View
                        style={[
                          styles.searchRow,
                          { backgroundColor: fieldBg, borderColor: fieldBorder },
                        ]}>
                        <TextInput
                          style={[styles.searchInput, { color: theme.foreground }]}
                          placeholder={pickerConfig.placeholder}
                          placeholderTextColor={theme.mutedText}
                          keyboardAppearance={isDark ? 'dark' : 'light'}
                          value={pickerSearch}
                          onChangeText={setPickerSearch}
                          autoCapitalize="none"
                          autoCorrect={false}
                        />
                      </View>

                      <FlatList
                        data={filteredPickerItems}
                        keyExtractor={(item) => String(item.id)}
                        keyboardShouldPersistTaps="handled"
                        keyboardDismissMode="on-drag"
                        showsVerticalScrollIndicator={false}
                        style={styles.pickerList}
                        renderItem={({ item }) => {
                          const isSelected = item.id === pickerConfig.selectedId;
                          return (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={item.name}
                              accessibilityState={{ selected: isSelected }}
                              onPress={() => handlePickerSelect(item.id)}
                              style={({ pressed }) => [
                                styles.pickerItem,
                                {
                                  backgroundColor: pressed
                                    ? theme.surfaceSubtle
                                    : 'transparent',
                                },
                              ]}>
                              <Text
                                style={[
                                  styles.pickerItemText,
                                  {
                                    color: isSelected
                                      ? theme.primaryText
                                      : theme.foreground,
                                  },
                                ]}>
                                {item.name}
                              </Text>
                              {isSelected ? (
                                <Check
                                  size={18}
                                  color={theme.primaryText}
                                  strokeWidth={2.2}
                                />
                              ) : null}
                            </Pressable>
                          );
                        }}
                        ListEmptyComponent={
                          <View style={styles.pickerEmpty}>
                            <Text
                              style={[styles.pickerEmptyText, { color: theme.secondary }]}>
                              No results found
                            </Text>
                          </View>
                        }
                      />
                    </>
                  )}
                </View>
              </GestureDetector>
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
    paddingBottom: roofiSpacing[10],
    gap: roofiSpacing[5],
  },
  topBar: {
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
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
  },
  brandTextWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  brandPrimary: {
    fontSize: 18,
    fontFamily: roofiTypography.fontFamily.display,
  },
  brandAccent: {
    fontSize: 18,
    fontFamily: roofiTypography.fontFamily.display,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: roofiRadii.lg,
    borderWidth: 1,
  },
  backText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  header: { gap: 8 },
  title: {
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.6,
    fontFamily: roofiTypography.fontFamily.display,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: roofiTypography.fontFamily.body,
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
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 54,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  monoInput: {
    fontFamily: roofiTypography.fontFamily.mono,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 54,
  },
  selectorText: {
    flex: 1,
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.body,
  },
  emptyNotice: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyHint: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.body,
  },
  semesterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  semesterPill: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  semesterText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  saveButton: {
    height: 56,
    borderRadius: roofiRadii.pill,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: roofiSpacing[2],
  },
  saveButtonText: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: { opacity: 0.85 },
  sheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: SCREEN_HEIGHT * 0.72,
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderCurve: 'continuous',
    paddingTop: 10,
    paddingHorizontal: roofiSpacing[5],
    paddingBottom: roofiSpacing[8],
    gap: roofiSpacing[4],
  },
  sheetHandle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 18,
    fontFamily: roofiTypography.fontFamily.display,
  },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  pickerList: {
    flex: 1,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  pickerItemText: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.body,
  },
  pickerEmpty: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.body,
  },
});
