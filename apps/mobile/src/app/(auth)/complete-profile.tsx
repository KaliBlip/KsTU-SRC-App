import { Image } from 'expo-image';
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
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { SafeAreaView } from 'react-native-safe-area-context';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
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

interface PickerItem {
  id: number;
  name: string;
}

type ActivePicker = 'faculty' | 'department' | 'program' | null;

export default function CompleteProfileScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const user = useAuthStore((s) => s.user);
  const skipProgramForSession = useAuthStore((s) => s.skipProgramForSession);
  const hierarchyQuery = useAcademicHierarchy();
  const completeMutation = useCompleteProfile();
  const logoutMutation = useLogout();

  const canvasBg = isDark ? '#111214' : '#FFFFFF';
  const fieldBg = isDark ? '#1C1D21' : '#F8F9FA';
  const fieldFilledBg = isDark ? '#22242A' : '#FFFFFF';
  const fieldBorder = isDark ? '#2A2C33' : '#E2E8F0';
  const primaryBtnBg = isDark ? '#FFFFFF' : '#111111';
  const primaryBtnFg = isDark ? '#111111' : '#FFFFFF';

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
  const [pickerSearch, setPickerSearch] = useState('');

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

  const pickerConfig = useMemo(() => {
    if (activePicker === 'faculty') {
      return {
        title: 'Select Faculty',
        placeholder: 'Search faculties...',
        items: faculties as PickerItem[],
        selectedId: selectedFacultyId,
        onSelect: (id: number) => {
          setSelectedFacultyId(id);
          setSelectedDeptId(null);
          setSelectedProgramId(null);
          setActivePicker(null);
          setPickerSearch('');
        },
      };
    }
    if (activePicker === 'department') {
      return {
        title: 'Select Department',
        placeholder: 'Search departments...',
        items: departments as PickerItem[],
        selectedId: selectedDeptId,
        onSelect: (id: number) => {
          setSelectedDeptId(id);
          setSelectedProgramId(null);
          setActivePicker(null);
          setPickerSearch('');
        },
      };
    }
    if (activePicker === 'program') {
      return {
        title: 'Select Programme',
        placeholder: 'Search programmes...',
        items: programs as PickerItem[],
        selectedId: selectedProgramId,
        onSelect: (id: number) => {
          setSelectedProgramId(id);
          setActivePicker(null);
          setPickerSearch('');
        },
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

  const openPicker = (kind: Exclude<ActivePicker, null>) => {
    setPickerSearch('');
    setActivePicker(kind);
  };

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
                      {LEVELS.map((lvl) => {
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
        visible={Boolean(activePicker)}
        animationType="slide"
        transparent
        onRequestClose={() => setActivePicker(null)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalScrim}
            onPress={() => setActivePicker(null)}
          />
          <View
            style={[
              styles.sheet,
              { backgroundColor: isDark ? '#1C1D21' : '#FFFFFF' },
            ]}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: isDark ? '#3F424D' : '#CBD5E1' },
              ]}
            />

            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.foreground }]}>
                {pickerConfig?.title}
              </Text>
              <Pressable
                onPress={() => setActivePicker(null)}
                hitSlop={10}
                style={[
                  styles.sheetCloseBtn,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <X size={18} color={theme.secondary} />
              </Pressable>
            </View>

            <View
              style={[
                styles.sheetSearchWrap,
                {
                  backgroundColor: isDark ? '#111214' : '#F8F9FA',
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
                autoCorrect={false}
              />
              {pickerSearch ? (
                <Pressable onPress={() => setPickerSearch('')} hitSlop={8}>
                  <X size={16} color={theme.mutedText} />
                </Pressable>
              ) : null}
            </View>

            <FlatList
              data={filteredPickerItems}
              keyExtractor={(item) => String(item.id)}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.sheetList}
              ListEmptyComponent={
                <Text style={[styles.sheetEmpty, { color: theme.mutedText }]}>
                  No matching options found.
                </Text>
              }
              renderItem={({ item }) => {
                const active = pickerConfig?.selectedId === item.id;
                return (
                  <Pressable
                    onPress={() => pickerConfig?.onSelect(item.id)}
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
          </View>
        </View>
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
    borderRadius: 14,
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
    height: 46,
    borderRadius: 14,
    borderWidth: 1.5,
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
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
  },
  modalScrim: { flex: 1 },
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
