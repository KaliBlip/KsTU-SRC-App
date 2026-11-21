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

export default function CompleteProfileScreen() {
  const theme = useTheme();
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

  const faculties = hierarchyQuery.data?.faculties ?? [];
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
  }, [hierarchyQuery.data?.programs, selectedDeptId, selectedFacultyId, departments]);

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
        'Pick your programme from the list, or tap "Skip Programme for now" if it is not listed yet.',
      );
      return;
    }

    // If returning solely for Programme and tapping Skip again, just let them in for this session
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
                {isReturningForProgram
                  ? 'Select Your Programme'
                  : 'Complete Your Profile'}
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  { fontFamily: roofiTypography.fontFamily.body },
                ]}>
                {isReturningForProgram
                  ? 'Your name and faculty are saved. Please choose your programme so we can personalize your past questions and notices.'
                  : `Signed in as ${user?.email || 'KsTU Student'}. Tell us your name, faculty, department, and programme.`}
              </Text>
            </View>

            <SurfaceCard style={styles.card}>
              {/* Full Name (Compulsory) */}
              {!isReturningForProgram ? (
                <FormField
                  label="Full Name"
                  required
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="e.g. Kwame Mensah"
                  autoCapitalize="words"
                />
              ) : null}

              {/* Faculty (Compulsory) */}
              {!isReturningForProgram ? (
                <View style={styles.pickerSection}>
                  <Text
                    style={[
                      styles.label,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    Faculty *
                  </Text>
                  {hierarchyQuery.isLoading ? (
                    <ActivityIndicator color={theme.primary} />
                  ) : (
                    <View style={styles.chipWrap}>
                      {faculties.map((f) => {
                        const active = selectedFacultyId === f.id;
                        return (
                          <Pressable
                            key={f.id}
                            onPress={() => {
                              setSelectedFacultyId(f.id);
                              setSelectedDeptId(null);
                              setSelectedProgramId(null);
                            }}
                            style={[
                              styles.optionChip,
                              {
                                backgroundColor: active
                                  ? theme.primary
                                  : theme.surfaceSubtle,
                                borderColor: active ? theme.primary : theme.border,
                              },
                            ]}>
                            {active ? (
                              <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
                            ) : null}
                            <Text
                              style={[
                                styles.optionText,
                                {
                                  color: active ? '#FFFFFF' : theme.foreground,
                                  fontFamily: active
                                    ? roofiTypography.fontFamily.bodyBold
                                    : roofiTypography.fontFamily.body,
                                },
                              ]}>
                              {f.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              ) : null}

              {/* Department */}
              {selectedFacultyId && departments.length > 0 ? (
                <View style={styles.pickerSection}>
                  <Text
                    style={[
                      styles.label,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    Department
                  </Text>
                  <View style={styles.chipWrap}>
                    {departments.map((d) => {
                      const active = selectedDeptId === d.id;
                      return (
                        <Pressable
                          key={d.id}
                          onPress={() => {
                            setSelectedDeptId(d.id);
                            setSelectedProgramId(null);
                          }}
                          style={[
                            styles.optionChip,
                            {
                              backgroundColor: active
                                ? theme.primary
                                : theme.surfaceSubtle,
                              borderColor: active ? theme.primary : theme.border,
                            },
                          ]}>
                          {active ? (
                            <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
                          ) : null}
                          <Text
                            style={[
                              styles.optionText,
                              {
                                color: active ? '#FFFFFF' : theme.foreground,
                                fontFamily: active
                                  ? roofiTypography.fontFamily.bodyBold
                                  : roofiTypography.fontFamily.body,
                              },
                            ]}>
                            {d.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {/* Programme (Skippable if not in list) */}
              {selectedFacultyId ? (
                <View style={styles.pickerSection}>
                  <Text
                    style={[
                      styles.label,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    Programme
                  </Text>
                  {programs.length === 0 ? (
                    <Text
                      style={[
                        styles.emptyHint,
                        {
                          color: theme.mutedText,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      No programmes listed for this selection yet. You can skip for now and
                      select it on a future login once added.
                    </Text>
                  ) : (
                    <View style={styles.chipWrap}>
                      {programs.map((p) => {
                        const active = selectedProgramId === p.id;
                        return (
                          <Pressable
                            key={p.id}
                            onPress={() => setSelectedProgramId(p.id)}
                            style={[
                              styles.optionChip,
                              {
                                backgroundColor: active
                                  ? theme.primary
                                  : theme.surfaceSubtle,
                                borderColor: active ? theme.primary : theme.border,
                              },
                            ]}>
                            {active ? (
                              <Check size={14} color="#FFFFFF" strokeWidth={2.5} />
                            ) : null}
                            <Text
                              style={[
                                styles.optionText,
                                {
                                  color: active ? '#FFFFFF' : theme.foreground,
                                  fontFamily: active
                                    ? roofiTypography.fontFamily.bodyBold
                                    : roofiTypography.fontFamily.body,
                                },
                              ]}>
                              {p.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              ) : null}

              {/* Level (Compact Optional Selector on First Login) */}
              {!isReturningForProgram ? (
                <View style={styles.pickerSection}>
                  <Text
                    style={[
                      styles.label,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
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
                                ? theme.primary
                                : theme.surfaceSubtle,
                              borderColor: active ? theme.primary : theme.border,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.optionText,
                              {
                                color: active ? '#FFFFFF' : theme.foreground,
                                fontFamily: active
                                  ? roofiTypography.fontFamily.bodyBold
                                  : roofiTypography.fontFamily.body,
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

              {/* Primary Save Button */}
              <Pressable
                disabled={completeMutation.isPending}
                onPress={() => handleSave(false)}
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
                      {isReturningForProgram ? 'Save Programme' : 'Save & Continue'}
                    </Text>
                    <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
                  </>
                )}
              </Pressable>

              {/* Skip Programme Option */}
              {!selectedProgramId ? (
                <Pressable
                  disabled={completeMutation.isPending}
                  onPress={() => handleSave(true)}
                  style={({ pressed }) => [
                    styles.skipBtn,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: theme.border,
                    },
                    pressed && styles.pressed,
                  ]}>
                  <Text
                    style={[
                      styles.skipText,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    Programme not in list? Skip for now
                  </Text>
                </Pressable>
              ) : null}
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
    flexGrow: 1,
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[5],
    paddingBottom: roofiSpacing[10],
    gap: roofiSpacing[5],
  },
  header: {
    gap: roofiSpacing[2],
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: roofiSpacing[1],
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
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
    backgroundColor: 'rgba(255,255,255,0.18)',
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
    color: 'rgba(255,255,255,0.86)',
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[5],
  },
  pickerSection: {
    gap: roofiSpacing[2],
  },
  label: {
    fontSize: 13,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: roofiRadii.xl,
    borderWidth: 1,
  },
  optionText: {
    fontSize: 13,
  },
  emptyHint: {
    fontSize: 12,
    lineHeight: 18,
  },
  levelRow: {
    flexDirection: 'row',
    gap: 8,
  },
  levelPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
  },
  submitBtn: {
    height: 52,
    borderRadius: roofiRadii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  skipBtn: {
    height: 46,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 13,
  },
  pressed: {
    opacity: 0.82,
  },
});
