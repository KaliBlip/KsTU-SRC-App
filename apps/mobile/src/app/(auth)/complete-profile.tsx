import { ArrowRight, Check, GraduationCap, LogOut } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthBackdrop } from '@/components/auth/AuthBackdrop';
import { FormField } from '@/components/ui/FormControls';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  brandPalette,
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

const LEVELS = ['100', '200', '300', '400'] as const;
const SEMESTERS = [1, 2] as const;
const GENDERS = [
  { value: 'male' as const, label: 'Male' },
  { value: 'female' as const, label: 'Female' },
];

export default function CompleteProfileScreen() {
  const theme = useTheme();
  const user = useAuthStore((s) => s.user);
  const hierarchyQuery = useAcademicHierarchy();
  const completeMutation = useCompleteProfile();
  const logoutMutation = useLogout();

  const [indexNo, setIndexNo] = useState(formatIndexNumber(user?.index_no));
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [gender, setGender] = useState<'male' | 'female'>(
    user?.gender === 'female' ? 'female' : 'male',
  );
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
  const [admissionYear, setAdmissionYear] = useState<string>(
    user?.yr_of_admission || '2024',
  );
  const [completionYear, setCompletionYear] = useState<string>(
    user?.yr_of_completion || '2028',
  );

  const faculties = hierarchyQuery.data?.faculties ?? [];
  const departments = useMemo(() => {
    const all = hierarchyQuery.data?.departments ?? [];
    if (!selectedFacultyId) return all;
    return all.filter((d) => d.faculty_id === selectedFacultyId);
  }, [hierarchyQuery.data?.departments, selectedFacultyId]);

  const programs = useMemo(() => {
    const all = hierarchyQuery.data?.programs ?? [];
    if (!selectedDeptId) return [];
    return all.filter((p) => p.department_id === selectedDeptId);
  }, [hierarchyQuery.data?.programs, selectedDeptId]);

  const handleSave = () => {
    if (!indexNo.trim() || indexNo.trim().length < 8) {
      toast.warning(
        'Invalid Index Number',
        'Please enter your official 10-to-12 digit KsTU Student Index Number.',
      );
      return;
    }
    if (!phone.trim()) {
      toast.warning('Missing Phone Number', 'Enter your active mobile number.');
      return;
    }
    if (!selectedFacultyId || !selectedDeptId || !selectedProgramId) {
      toast.warning(
        'Academic Selection Required',
        'Please select your Faculty, Department, and Programme.',
      );
      return;
    }

    completeMutation.mutate(
      {
        index_no: indexNo.trim(),
        gender,
        phone: phone.trim(),
        faculty_id: selectedFacultyId,
        dept_id: selectedDeptId,
        program_id: selectedProgramId,
        current_level: level,
        current_sem: semester,
        yr_of_admission: admissionYear.trim() || '2024',
        yr_of_completion: completionYear.trim() || '2028',
      },
      {
        onSuccess: (updated) => {
          toast.success(
            'Profile Completed',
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
      <AuthBackdrop />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerTop}>
                <View style={styles.iconCircle}>
                  <GraduationCap size={22} color="#FFFFFF" strokeWidth={2} />
                </View>
                <Pressable
                  onPress={() => logoutMutation.mutate()}
                  style={styles.signOutPill}>
                  <LogOut size={14} color="#FFFFFF" />
                  <Text
                    style={[
                      styles.signOutText,
                      { fontFamily: roofiTypography.fontFamily.bodyBold },
                    ]}>
                    Sign Out
                  </Text>
                </Pressable>
              </View>

              <Text
                style={[
                  styles.title,
                  { fontFamily: roofiTypography.fontFamily.display },
                ]}>
                Complete Your Academic Profile
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { fontFamily: roofiTypography.fontFamily.body },
                ]}>
                Signed in as{' '}
                <Text style={{ fontFamily: roofiTypography.fontFamily.bodyBold }}>
                  {user?.email || '@kstu.edu.gh'}
                </Text>
                . Confirm your academic details once to unlock notices, scholarships,
                and welfare services.
              </Text>
            </View>

            <SurfaceCard style={styles.card}>
              <FormField
                label="KsTU Student Index Number"
                required
                value={indexNo}
                onChangeText={setIndexNo}
                placeholder="e.g. 052241360042"
              />

              <FormField
                label="Mobile Phone Number"
                required
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                placeholder="e.g. 024 000 0000"
              />

              {/* Gender Selector */}
              <View style={styles.group}>
                <Text
                  style={[
                    styles.groupLabel,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Gender *
                </Text>
                <View style={styles.pillRow}>
                  {GENDERS.map((g) => {
                    const active = gender === g.value;
                    return (
                      <Pressable
                        key={g.value}
                        onPress={() => setGender(g.value)}
                        style={[
                          styles.choicePill,
                          {
                            backgroundColor: active
                              ? theme.primary
                              : theme.surfaceSubtle,
                            borderColor: active ? theme.primary : theme.border,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.choicePillText,
                            {
                              color: active ? '#FFFFFF' : theme.foreground,
                              fontFamily: roofiTypography.fontFamily.bodyBold,
                            },
                          ]}>
                          {g.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Cascading Faculty Selector */}
              <View style={styles.group}>
                <Text
                  style={[
                    styles.groupLabel,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  1. Select Faculty *
                </Text>
                {hierarchyQuery.isLoading ? (
                  <ActivityIndicator size="small" color={theme.primary} />
                ) : (
                  <View style={styles.verticalList}>
                    {faculties.map((fac) => {
                      const active = selectedFacultyId === fac.id;
                      return (
                        <Pressable
                          key={fac.id}
                          onPress={() => {
                            setSelectedFacultyId(fac.id);
                            setSelectedDeptId(null);
                            setSelectedProgramId(null);
                          }}
                          style={[
                            styles.listOption,
                            {
                              backgroundColor: active
                                ? theme.personal.surface
                                : theme.surfaceSubtle,
                              borderColor: active ? theme.primary : theme.border,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.listOptionText,
                              {
                                color: active ? theme.primary : theme.foreground,
                                fontFamily: active
                                  ? roofiTypography.fontFamily.bodyBold
                                  : roofiTypography.fontFamily.body,
                              },
                            ]}>
                            {fac.name}
                          </Text>
                          {active ? (
                            <Check size={16} color={theme.primary} />
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>

              {/* Cascading Department Selector */}
              {selectedFacultyId ? (
                <View style={styles.group}>
                  <Text
                    style={[
                      styles.groupLabel,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    2. Select Department *
                  </Text>
                  <View style={styles.verticalList}>
                    {departments.map((dept) => {
                      const active = selectedDeptId === dept.id;
                      return (
                        <Pressable
                          key={dept.id}
                          onPress={() => {
                            setSelectedDeptId(dept.id);
                            setSelectedProgramId(null);
                          }}
                          style={[
                            styles.listOption,
                            {
                              backgroundColor: active
                                ? theme.personal.surface
                                : theme.surfaceSubtle,
                              borderColor: active ? theme.primary : theme.border,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.listOptionText,
                              {
                                color: active ? theme.primary : theme.foreground,
                                fontFamily: active
                                  ? roofiTypography.fontFamily.bodyBold
                                  : roofiTypography.fontFamily.body,
                              },
                            ]}>
                            {dept.name}
                          </Text>
                          {active ? (
                            <Check size={16} color={theme.primary} />
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {/* Cascading Programme Selector */}
              {selectedDeptId ? (
                <View style={styles.group}>
                  <Text
                    style={[
                      styles.groupLabel,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    3. Select Academic Programme *
                  </Text>
                  <View style={styles.verticalList}>
                    {programs.map((prog) => {
                      const active = selectedProgramId === prog.id;
                      return (
                        <Pressable
                          key={prog.id}
                          onPress={() => setSelectedProgramId(prog.id)}
                          style={[
                            styles.listOption,
                            {
                              backgroundColor: active
                                ? theme.personal.surface
                                : theme.surfaceSubtle,
                              borderColor: active ? theme.primary : theme.border,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.listOptionText,
                              {
                                color: active ? theme.primary : theme.foreground,
                                fontFamily: active
                                  ? roofiTypography.fontFamily.bodyBold
                                  : roofiTypography.fontFamily.body,
                              },
                            ]}>
                            {prog.name}
                          </Text>
                          {active ? (
                            <Check size={16} color={theme.primary} />
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {/* Academic Level Pills */}
              <View style={styles.group}>
                <Text
                  style={[
                    styles.groupLabel,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Current Academic Level *
                </Text>
                <View style={styles.pillRow}>
                  {LEVELS.map((lvl) => {
                    const active = level === lvl;
                    return (
                      <Pressable
                        key={lvl}
                        onPress={() => setLevel(lvl)}
                        style={[
                          styles.choicePill,
                          {
                            backgroundColor: active
                              ? theme.primary
                              : theme.surfaceSubtle,
                            borderColor: active ? theme.primary : theme.border,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.choicePillText,
                            {
                              color: active ? '#FFFFFF' : theme.foreground,
                              fontFamily: roofiTypography.fontFamily.bodyBold,
                            },
                          ]}>
                          Level {lvl}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Current Semester Pills */}
              <View style={styles.group}>
                <Text
                  style={[
                    styles.groupLabel,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Current Semester *
                </Text>
                <View style={styles.pillRow}>
                  {SEMESTERS.map((sem) => {
                    const active = semester === sem;
                    return (
                      <Pressable
                        key={sem}
                        onPress={() => setSemester(sem)}
                        style={[
                          styles.choicePill,
                          {
                            backgroundColor: active
                              ? theme.primary
                              : theme.surfaceSubtle,
                            borderColor: active ? theme.primary : theme.border,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.choicePillText,
                            {
                              color: active ? '#FFFFFF' : theme.foreground,
                              fontFamily: roofiTypography.fontFamily.bodyBold,
                            },
                          ]}>
                          Semester {sem}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Admission & Completion Years */}
              <View style={styles.twoColRow}>
                <View style={styles.col}>
                  <FormField
                    label="Admission Year"
                    keyboardType="number-pad"
                    value={admissionYear}
                    onChangeText={setAdmissionYear}
                    placeholder="2024"
                  />
                </View>
                <View style={styles.col}>
                  <FormField
                    label="Graduation Year"
                    keyboardType="number-pad"
                    value={completionYear}
                    onChangeText={setCompletionYear}
                    placeholder="2028"
                  />
                </View>
              </View>

              <Pressable
                disabled={completeMutation.isPending}
                onPress={handleSave}
                style={({ pressed }) => [
                  styles.submitBtn,
                  { backgroundColor: brandPalette.ultramarineBlue },
                  (completeMutation.isPending || pressed) && styles.pressed,
                ]}>
                {completeMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text
                      style={[
                        styles.submitText,
                        { fontFamily: roofiTypography.fontFamily.bodyBold },
                      ]}>
                      Save &amp; Enter Campus Social
                    </Text>
                    <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
                  </>
                )}
              </Pressable>
            </SurfaceCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[5],
    paddingBottom: roofiSpacing[8],
    gap: roofiSpacing[5],
  },
  header: {
    gap: roofiSpacing[2],
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: brandPalette.ultramarineBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: roofiRadii.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  signOutText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 33,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    lineHeight: 19,
  },
  card: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[4],
  },
  group: {
    gap: 8,
  },
  groupLabel: {
    fontSize: 13,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choicePill: {
    flex: 1,
    minWidth: 74,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
  },
  choicePillText: {
    fontSize: 13,
  },
  verticalList: {
    gap: 6,
  },
  listOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: roofiRadii.xl,
    borderWidth: 1,
    gap: 8,
  },
  listOptionText: {
    flex: 1,
    fontSize: 13,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: roofiSpacing[3],
  },
  col: {
    flex: 1,
  },
  submitBtn: {
    height: 54,
    borderRadius: roofiRadii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: roofiSpacing[2],
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  pressed: {
    opacity: 0.82,
  },
});
