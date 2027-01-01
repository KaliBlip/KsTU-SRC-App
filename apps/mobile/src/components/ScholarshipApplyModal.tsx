import { RotateCcw, X } from '@/components/ui/icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ApplicationType } from '@/api/types';
import { DocumentPickerField } from '@/components/DocumentPickerField';
import { BooleanPillSelector, FormField } from '@/components/ui/FormControls';
import { PressableScale } from '@/components/ui/PressableScale';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useSubmitScholarship } from '@/hooks/use-services';
import {
  buildMultipartSubmission,
  downloadAndSharePdf,
  formatDocumentTypeLabel,
  type PickedDocument,
} from '@/lib/files';
import { formatIndexNumber } from '@/lib/format';
import { getJSON, setJSON, storage } from '@/lib/storage';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

interface ScholarshipDraft {
  userId?: string | number;
  fullName: string;
  studentNumber: string;
  contactNumber: string;
  department: string;
  programmeName: string;
  guardianName: string;
  occupation: string;
  siblings: string;
  needyReason: string;
  isParentAlive: boolean;
  benefitedBefore: boolean;
  updatedAt: string;
}

export function ScholarshipApplyModal({
  programme,
  onClose,
}: {
  programme: ApplicationType;
  onClose: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const submitMutation = useSubmitScholarship();

  const draftKey = `draft_scholarship_${programme.id}`;
  const initialDraft = (() => {
    const saved = getJSON<ScholarshipDraft>(draftKey);
    if (!saved) return null;
    if (saved.userId && user?.id && saved.userId !== user.id) return null;
    return saved;
  })();

  const [hasRestoredDraft, setHasRestoredDraft] = useState(
    Boolean(
      initialDraft &&
        (initialDraft.guardianName?.trim() ||
          initialDraft.occupation?.trim() ||
          initialDraft.siblings?.trim() ||
          initialDraft.needyReason?.trim()),
    ),
  );

  const [fullName, setFullName] = useState(
    initialDraft?.fullName?.trim() || user?.name?.trim() || '',
  );
  const [studentNumber, setStudentNumber] = useState(
    initialDraft?.studentNumber?.trim() || formatIndexNumber(user?.index_no),
  );
  const [contactNumber, setContactNumber] = useState(
    initialDraft?.contactNumber?.trim() || user?.phone || '',
  );
  const [department, setDepartment] = useState(
    initialDraft?.department?.trim() || user?.dept_name || '',
  );
  const [programmeName, setProgrammeName] = useState(
    initialDraft?.programmeName?.trim() || user?.program_name || '',
  );
  const [guardianName, setGuardianName] = useState(
    initialDraft?.guardianName ?? '',
  );
  const [occupation, setOccupation] = useState(initialDraft?.occupation ?? '');
  const [siblings, setSiblings] = useState(initialDraft?.siblings ?? '');
  const [needyReason, setNeedyReason] = useState(
    initialDraft?.needyReason ?? '',
  );
  const [isParentAlive, setIsParentAlive] = useState(
    initialDraft?.isParentAlive ?? true,
  );
  const [benefitedBefore, setBenefitedBefore] = useState(
    initialDraft?.benefitedBefore ?? false,
  );
  // Picker URIs point into cache and are not durable across app restarts.
  const [docs, setDocs] = useState<Record<string, PickedDocument>>({});

  // Auto-save form state to MMKV whenever any field or attachment changes
  useEffect(() => {
    const hasCustomProgress = Boolean(
      guardianName.trim() ||
        occupation.trim() ||
        siblings.trim() ||
        needyReason.trim() ||
        Object.keys(docs).length > 0,
    );
    if (!hasCustomProgress) return;

    const draft: ScholarshipDraft = {
      userId: user?.id,
      fullName,
      studentNumber,
      contactNumber,
      department,
      programmeName,
      guardianName,
      occupation,
      siblings,
      needyReason,
      isParentAlive,
      benefitedBefore,
      updatedAt: new Date().toISOString(),
    };
    setJSON(draftKey, draft);
  }, [
    draftKey,
    user?.id,
    fullName,
    studentNumber,
    contactNumber,
    department,
    programmeName,
    guardianName,
    occupation,
    siblings,
    needyReason,
    isParentAlive,
    benefitedBefore,
    docs,
  ]);

  const handleClearDraft = () => {
    storage.remove(draftKey);
    setHasRestoredDraft(false);
    setFullName(user?.name?.trim() ?? '');
    setStudentNumber(formatIndexNumber(user?.index_no));
    setContactNumber(user?.phone ?? '');
    setDepartment(user?.dept_name ?? '');
    setProgrammeName(user?.program_name ?? '');
    setGuardianName('');
    setOccupation('');
    setSiblings('');
    setNeedyReason('');
    setIsParentAlive(true);
    setBenefitedBefore(false);
    setDocs({});
    toast.info('Draft Cleared', 'Form fields reset to your profile defaults.');
  };

  const handleSubmit = () => {
    if (submitMutation.isPending) return;
    if (
      !fullName.trim() ||
      !studentNumber.trim() ||
      !contactNumber.trim() ||
      !guardianName.trim() ||
      !occupation.trim() ||
      !needyReason.trim()
    ) {
      toast.warning('Missing Fields', 'Please complete all required fields.');
      return;
    }

    const siblingCount = siblings.trim() === '' ? 0 : Number(siblings);
    if (!Number.isInteger(siblingCount) || siblingCount < 0 || siblingCount > 50) {
      toast.warning('Check sibling count', 'Enter a whole number from 0 to 50.');
      return;
    }

    for (const reqCode of programme.required_document_types) {
      if (!docs[reqCode]) {
        toast.warning(
          'Missing Document',
          `Please attach ${formatDocumentTypeLabel(reqCode)}.`,
        );
        return;
      }
    }

    const attachedDocs = Object.entries(docs).map(([documentType, file]) => ({
      documentType,
      file,
    }));

    const formData = buildMultipartSubmission(
      {
        scholarship_type_id: programme.id,
        student_full_name: fullName.trim(),
        student_number: studentNumber.trim(),
        contact_number: contactNumber.trim(),
        student_department: department.trim(),
        student_programme: programmeName.trim(),
        parent_guardian_name: guardianName.trim(),
        occupation: occupation.trim(),
        number_of_siblings: siblings.trim() || '0',
        needy_reason: needyReason.trim(),
        is_parent_alive: isParentAlive,
        benefited_previously: benefitedBefore,
      },
      attachedDocs,
    );

    submitMutation.mutate(formData, {
      onSuccess: (res) => {
        storage.remove(draftKey);
        toast.success('Submitted', res.message || 'Scholarship application sent.');
        onClose();
        if (res.generatedPdfUrl) {
          void downloadAndSharePdf(
            res.generatedPdfUrl,
            res.generatedPdfFileName || `${programme.name}_filled_form`,
          );
        }
      },
      onError: (err) => {
        toast.error('Submission Failed', err.message);
      },
    });
  };

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={() => {
        if (!submitMutation.isPending) onClose();
      }}>
      <View style={[styles.modalSafe, { backgroundColor: theme.background }]}>
        <View
          style={[
            styles.modalHeader,
            {
              borderBottomColor: theme.divider,
              paddingTop:
                Platform.OS === 'ios'
                  ? 18
                  : Math.max(insets.top, roofiSpacing[4]) + roofiSpacing[2],
            },
          ]}>
          <View style={styles.modalTitleWrap}>
            <Text
              style={[
                styles.modalSub,
                {
                  color: theme.primaryText,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              Scholarship Application
            </Text>
            <Text
              accessibilityRole="header"
              numberOfLines={1}
              style={[
                styles.modalTitle,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.display,
                },
              ]}>
              {programme.name}
            </Text>
          </View>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Close form"
            hitSlop={8}
            onPress={onClose}
            disabled={submitMutation.isPending}
            style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}>
            <X size={20} color={theme.foreground} />
          </PressableScale>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={[
              styles.formContent,
              { paddingBottom: Math.max(insets.bottom, 24) + 24 },
            ]}
            keyboardDismissMode="interactive"
            keyboardShouldPersistTaps="handled">
            {hasRestoredDraft ? (
              <View
                style={[
                  styles.draftBanner,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    borderColor: theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.draftBannerText,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Saved draft restored automatically.
                </Text>
                <Pressable
                  onPress={handleClearDraft}
                  style={styles.clearDraftBtn}>
                  <RotateCcw size={13} color={theme.primary} />
                  <Text
                    style={[
                      styles.clearDraftText,
                      {
                        color: theme.primary,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    Clear draft
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <FormField
              label="Full Name"
              required
              value={fullName}
              onChangeText={setFullName}
            />
            <FormField
              label="Index Number"
              required
              value={studentNumber}
              onChangeText={setStudentNumber}
            />
            <FormField
              label="Contact Number"
              required
              keyboardType="phone-pad"
              value={contactNumber}
              onChangeText={setContactNumber}
            />
            <FormField
              label="Department"
              value={department}
              onChangeText={setDepartment}
            />
            <FormField
              label="Programme"
              value={programmeName}
              onChangeText={setProgrammeName}
            />
            <FormField
              label="Parent / Guardian Name"
              required
              value={guardianName}
              onChangeText={setGuardianName}
            />
            <FormField
              label="Parent / Guardian Occupation"
              required
              value={occupation}
              onChangeText={setOccupation}
            />
            <FormField
              label="Number of Siblings"
              keyboardType="number-pad"
              value={siblings}
              onChangeText={setSiblings}
            />
            <BooleanPillSelector
              label="Is Parent / Guardian Alive?"
              value={isParentAlive}
              onChange={setIsParentAlive}
            />
            <BooleanPillSelector
              label="Have you benefited from this scholarship before?"
              value={benefitedBefore}
              onChange={setBenefitedBefore}
            />
            <FormField
              label="Reason for Financial Assistance"
              required
              multiline
              value={needyReason}
              onChangeText={setNeedyReason}
              placeholder="Briefly explain why you need this scholarship..."
            />

            {programme.required_document_types.map((code) => (
              <DocumentPickerField
                key={code}
                documentType={code}
                required
                value={docs[code]}
                onChange={(doc) => {
                  if (doc) setDocs((prev) => ({ ...prev, [code]: doc }));
                }}
              />
            ))}

            {programme.optional_document_types.map((code) => (
              <DocumentPickerField
                key={code}
                documentType={code}
                value={docs[code]}
                onChange={(doc) => {
                  if (doc) setDocs((prev) => ({ ...prev, [code]: doc }));
                }}
              />
            ))}

            <Pressable
              disabled={submitMutation.isPending}
              onPress={handleSubmit}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: theme.primary },
                (submitMutation.isPending || pressed) && styles.pressed,
              ]}>
              {submitMutation.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.submitText,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  Submit Application
                </Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  modalSafe: { flex: 1 },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
    paddingVertical: roofiSpacing[3],
    borderBottomWidth: 1,
  },
  modalTitleWrap: { flex: 1, marginRight: roofiSpacing[3] },
  modalSub: { fontSize: 11, letterSpacing: 0.8 },
  modalTitle: { fontSize: 18 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formContent: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[4],
    paddingBottom: 48,
  },
  draftBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: roofiSpacing[2],
    borderRadius: roofiRadii.lg,
    borderWidth: 1,
  },
  draftBannerText: {
    fontSize: 12,
    flex: 1,
  },
  clearDraftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  clearDraftText: {
    fontSize: 12,
  },
  submitBtn: {
    paddingVertical: 15,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    marginTop: roofiSpacing[2],
  },
  submitText: { color: '#FFFFFF', fontSize: 15 },
  pressed: { opacity: 0.78 },
});
