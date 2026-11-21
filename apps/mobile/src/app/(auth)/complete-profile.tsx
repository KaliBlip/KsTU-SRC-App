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

const SRC_LOGO = require('@/assets/images/src.jpeg');
const LEVELS = ['100', '200', '300', '400'] as const;

interface PickerItem {
  id: number;
  name: string;
}

type ActivePicker = 'faculty' | 'department' | 'program' | null;

export default function CompleteProfileScreen() {
  const user = useAuthStore((s) => s.user);
  const skipProgramForSession = useAuthStore((s) => s.skipProgramForSession);
  const hierarchyQuery = useAcademicHierarchy();
  const completeMutation = useCompleteProfile();
  const logoutMutation = useLogout();

  // Detect if Name & Faculty are already saved and we're only prompting for missing Programme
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

  // Bottom-sheet picker modal state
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
    <View style={styles.root}>
      <StatusBar style="dark" />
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
                    style={styles.logoImg}
                    contentFit="cover"
                  />
                  <View style={styles.brandTextWrap}>
                    <Text style={styles.brandPrimary}>KsTU SRC</Text>
                    <Text style={styles.brandAccent}>Connect</Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => logoutMutation.mutate()}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.signOutPill,
                    pressed && styles.pressed,
                  ]}>
                  <LogOut size={14} color="#64748B" strokeWidth={2} />
                  <Text style={styles.signOutText}>Sign out</Text>
                </Pressable>
              </View>

              {/* Editorial Header */}
              <View style={styles.header}>
                <Text style={styles.title}>
                  {isReturningForProgram
                    ? 'Select your\nprogramme'
                    : 'Complete your\nprofile'}
                </Text>
                <Text style={styles.subtitle}>
                  {isReturningForProgram
                    ? 'Your name and faculty are saved. Choose your programme to personalize notices and past questions.'
                    : 'Signed in as '}
                  {!isReturningForProgram ? (
                    <Text style={styles.subtitleStrong}>
                      {user?.email || 'KsTU Student'}
                    </Text>
                  ) : null}
                </Text>
              </View>

              {/* Form Fields */}
              <View style={styles.form}>
                {/* Full Name (Compulsory on first login) */}
                {!isReturningForProgram ? (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>
                      Full Name <Text style={styles.requiredMark}>*</Text>
                    </Text>
                    <View
                      style={[
                        styles.inputWrap,
                        nameFocused && styles.inputFocused,
                      ]}>
                      <User
                        size={18}
                        color={nameFocused ? '#1E45FB' : '#94A3B8'}
                        strokeWidth={1.8}
                      />
                      <TextInput
                        style={styles.input}
                        value={fullName}
                        onChangeText={setFullName}
                        onFocus={() => setNameFocused(true)}
                        onBlur={() => setNameFocused(false)}
                        placeholder="e.g. Kwame Mensah"
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="words"
                        returnKeyType="done"
                      />
                    </View>
                  </View>
                ) : null}

                {/* Faculty Selector (Compulsory on first login) */}
                {!isReturningForProgram ? (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>
                      Faculty <Text style={styles.requiredMark}>*</Text>
                    </Text>
                    <Pressable
                      onPress={() => openPicker('faculty')}
                      disabled={hierarchyQuery.isLoading}
                      style={({ pressed }) => [
                        styles.selectorRow,
                        selectedFaculty && styles.selectorFilled,
                        pressed && styles.pressed,
                      ]}>
                      <Building2
                        size={18}
                        color={selectedFaculty ? '#1E45FB' : '#94A3B8'}
                        strokeWidth={1.8}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.selectorText,
                          !selectedFaculty && styles.selectorPlaceholder,
                        ]}>
                        {hierarchyQuery.isLoading
                          ? 'Loading faculties...'
                          : selectedFaculty?.name || 'Choose your faculty'}
                      </Text>
                      {hierarchyQuery.isLoading ? (
                        <ActivityIndicator size="small" color="#1E45FB" />
                      ) : (
                        <ChevronDown size={18} color="#94A3B8" />
                      )}
                    </Pressable>
                  </View>
                ) : null}

                {/* Department Selector */}
                {selectedFacultyId && departments.length > 0 ? (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Department</Text>
                    <Pressable
                      onPress={() => openPicker('department')}
                      style={({ pressed }) => [
                        styles.selectorRow,
                        selectedDept && styles.selectorFilled,
                        pressed && styles.pressed,
                      ]}>
                      <BookOpen
                        size={18}
                        color={selectedDept ? '#1E45FB' : '#94A3B8'}
                        strokeWidth={1.8}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.selectorText,
                          !selectedDept && styles.selectorPlaceholder,
                        ]}>
                        {selectedDept?.name || 'Choose your department'}
                      </Text>
                      <ChevronDown size={18} color="#94A3B8" />
                    </Pressable>
                  </View>
                ) : null}

                {/* Programme Selector */}
                {selectedFacultyId ? (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Programme</Text>
                    {programs.length === 0 ? (
                      <View style={styles.emptyNotice}>
                        <Text style={styles.emptyHint}>
                          No programmes listed for this selection yet. Tap{' '}
                          <Text style={styles.subtitleStrong}>Skip for now</Text>{' '}
                          below and select it later once added.
                        </Text>
                      </View>
                    ) : (
                      <Pressable
                        onPress={() => openPicker('program')}
                        style={({ pressed }) => [
                          styles.selectorRow,
                          selectedProgram && styles.selectorFilled,
                          pressed && styles.pressed,
                        ]}>
                        <GraduationCap
                          size={18}
                          color={selectedProgram ? '#1E45FB' : '#94A3B8'}
                          strokeWidth={1.8}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.selectorText,
                            !selectedProgram && styles.selectorPlaceholder,
                          ]}>
                          {selectedProgram?.name || 'Choose your programme'}
                        </Text>
                        <ChevronDown size={18} color="#94A3B8" />
                      </Pressable>
                    )}
                  </View>
                ) : null}

                {/* Current Level Segmented Pills */}
                {!isReturningForProgram ? (
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Current Level</Text>
                    <View style={styles.levelRow}>
                      {LEVELS.map((lvl) => {
                        const active = level === lvl;
                        return (
                          <Pressable
                            key={lvl}
                            onPress={() => setLevel(lvl)}
                            style={[
                              styles.levelPill,
                              active && styles.levelPillActive,
                            ]}>
                            <Text
                              style={[
                                styles.levelText,
                                active && styles.levelTextActive,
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
                  (completeMutation.isPending || pressed) && styles.pressed,
                ]}>
                {completeMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.primaryButtonText}>
                      {isReturningForProgram
                        ? 'Save Programme'
                        : 'Save & Continue'}
                    </Text>
                    <ChevronsRight size={20} color="#FFFFFF" strokeWidth={2.2} />
                  </>
                )}
              </Pressable>

              {!selectedProgramId ? (
                <Pressable
                  disabled={completeMutation.isPending}
                  onPress={() => handleSave(true)}
                  style={({ pressed }) => [
                    styles.skipButton,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.skipButtonText}>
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
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{pickerConfig?.title}</Text>
              <Pressable
                onPress={() => setActivePicker(null)}
                hitSlop={10}
                style={styles.sheetCloseBtn}>
                <X size={18} color="#475569" />
              </Pressable>
            </View>

            {/* Search Input */}
            <View style={styles.sheetSearchWrap}>
              <Search size={17} color="#94A3B8" strokeWidth={1.8} />
              <TextInput
                style={styles.sheetSearchInput}
                value={pickerSearch}
                onChangeText={setPickerSearch}
                placeholder={pickerConfig?.placeholder}
                placeholderTextColor="#94A3B8"
                autoCorrect={false}
              />
              {pickerSearch ? (
                <Pressable onPress={() => setPickerSearch('')} hitSlop={8}>
                  <X size={16} color="#94A3B8" />
                </Pressable>
              ) : null}
            </View>

            {/* Options List */}
            <FlatList
              data={filteredPickerItems}
              keyExtractor={(item) => String(item.id)}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.sheetList}
              ListEmptyComponent={
                <Text style={styles.sheetEmpty}>No matching options found.</Text>
              }
              renderItem={({ item }) => {
                const active = pickerConfig?.selectedId === item.id;
                return (
                  <Pressable
                    onPress={() => pickerConfig?.onSelect(item.id)}
                    style={({ pressed }) => [
                      styles.sheetRow,
                      active && styles.sheetRowActive,
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.sheetRowText,
                        active && styles.sheetRowTextActive,
                      ]}>
                      {item.name}
                    </Text>
                    {active ? (
                      <Check size={18} color="#1E45FB" strokeWidth={2.4} />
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
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: roofiSpacing[6],
    paddingTop: roofiSpacing[5],
    paddingBottom: roofiSpacing[6],
    justifyContent: 'space-between',
    gap: roofiSpacing[6],
  },
  mainBlock: {
    gap: roofiSpacing[6],
  },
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
    borderColor: '#E2E8F0',
  },
  brandTextWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  brandPrimary: {
    fontSize: 17,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  brandAccent: {
    fontSize: 17,
    color: '#1E45FB',
    fontFamily: roofiTypography.fontFamily.display,
  },
  signOutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: roofiRadii.pill,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  signOutText: {
    color: '#475569',
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  header: {
    gap: 8,
  },
  title: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.7,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: '#64748B',
    fontFamily: roofiTypography.fontFamily.body,
  },
  subtitleStrong: {
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  form: {
    gap: roofiSpacing[4],
  },
  fieldGroup: {
    gap: 7,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#334155',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  requiredMark: {
    color: '#DC2626',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 54,
  },
  inputFocused: {
    borderColor: '#1E45FB',
    backgroundColor: '#FFFFFF',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8F9FA',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 54,
  },
  selectorFilled: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
  },
  selectorText: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.body,
  },
  selectorPlaceholder: {
    color: '#94A3B8',
  },
  emptyNotice: {
    borderRadius: 14,
    backgroundColor: '#F8F9FA',
    padding: 14,
  },
  emptyHint: {
    fontSize: 13,
    lineHeight: 19,
    color: '#64748B',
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
    borderColor: '#E2E8F0',
    backgroundColor: '#F8F9FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelPillActive: {
    borderColor: '#1E45FB',
    backgroundColor: '#EEF2FF',
  },
  levelText: {
    fontSize: 14,
    color: '#475569',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  levelTextActive: {
    color: '#1E45FB',
  },
  footerActions: {
    gap: 12,
    paddingTop: 8,
  },
  primaryButton: {
    height: 56,
    borderRadius: roofiRadii.pill,
    backgroundColor: '#111111',
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  skipButton: {
    height: 48,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButtonText: {
    fontSize: 14,
    color: '#475569',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: {
    opacity: 0.84,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.42)',
  },
  modalScrim: {
    flex: 1,
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '78%',
    paddingBottom: 32,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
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
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.display,
  },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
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
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sheetSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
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
  sheetRowActive: {
    backgroundColor: '#EEF2FF',
  },
  sheetRowText: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    fontFamily: roofiTypography.fontFamily.body,
  },
  sheetRowTextActive: {
    color: '#1E45FB',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  sheetEmpty: {
    textAlign: 'center',
    paddingVertical: 28,
    fontSize: 14,
    color: '#94A3B8',
    fontFamily: roofiTypography.fontFamily.body,
  },
});
