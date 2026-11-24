import { X } from 'lucide-react-native';
import { useState } from 'react';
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
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useSubmitScholarship } from '@/hooks/use-services';
import {
  buildMultipartSubmission,
  downloadAndSharePdf,
  formatDocumentTypeLabel,
  type PickedDocument,
} from '@/lib/files';
import { formatIndexNumber } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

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

  const [fullName, setFullName] = useState(user?.name?.trim() ?? '');
  const [studentNumber, setStudentNumber] = useState(
    formatIndexNumber(user?.index_no),
  );
  const [contactNumber, setContactNumber] = useState(user?.phone ?? '');
  const [department, setDepartment] = useState(user?.dept_name ?? '');
  const [programmeName, setProgrammeName] = useState(user?.program_name ?? '');
  const [guardianName, setGuardianName] = useState('');
  const [occupation, setOccupation] = useState('');
  const [siblings, setSiblings] = useState('');
  const [needyReason, setNeedyReason] = useState('');
  const [isParentAlive, setIsParentAlive] = useState(true);
  const [benefitedBefore, setBenefitedBefore] = useState(false);
  const [docs, setDocs] = useState<Record<string, PickedDocument>>({});

  const handleSubmit = () => {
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
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={[styles.modalSafe, { backgroundColor: theme.background }]}>
        <View
          style={[
            styles.modalHeader,
            {
              borderBottomColor: theme.divider,
              paddingTop: Math.max(insets.top, roofiSpacing[4]) + roofiSpacing[2],
            },
          ]}>
          <View style={styles.modalTitleWrap}>
            <Text
              style={[
                styles.modalSub,
                {
                  color: theme.primary,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              SCHOLARSHIP APPLICATION
            </Text>
            <Text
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
          <Pressable
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: theme.surfaceSubtle }]}>
            <X size={20} color={theme.foreground} />
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.formContent}
            keyboardShouldPersistTaps="handled">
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
  submitBtn: {
    paddingVertical: 15,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    marginTop: roofiSpacing[2],
  },
  submitText: { color: '#FFFFFF', fontSize: 15 },
  pressed: { opacity: 0.78 },
});
