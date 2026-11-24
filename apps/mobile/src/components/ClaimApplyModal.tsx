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
import { useSubmitClaim } from '@/hooks/use-services';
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

export function ClaimApplyModal({
  claimType,
  onClose,
}: {
  claimType: ApplicationType;
  onClose: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const submitMutation = useSubmitClaim();

  const [fullName, setFullName] = useState(user?.name?.trim() ?? '');
  const [studentNumber, setStudentNumber] = useState(
    formatIndexNumber(user?.index_no),
  );
  const [level, setLevel] = useState(user?.current_level ?? '');
  const [contactNumber, setContactNumber] = useState(user?.phone ?? '');
  const [department, setDepartment] = useState(user?.dept_name ?? '');
  const [programmeName, setProgrammeName] = useState(user?.program_name ?? '');
  const [deceasedName, setDeceasedName] = useState('');
  const [relation, setRelation] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [dateOfDeath, setDateOfDeath] = useState('');
  const [placeOfDeath, setPlaceOfDeath] = useState('');
  const [hospitalName, setHospitalName] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [mortuaryName, setMortuaryName] = useState('');
  const [religiousBody, setReligiousBody] = useState('');
  const [hasBuried, setHasBuried] = useState(false);
  const [burialLocation, setBurialLocation] = useState('');
  const [burialDate, setBurialDate] = useState('');
  const [docs, setDocs] = useState<Record<string, PickedDocument>>({});

  const handleSubmit = () => {
    if (
      !fullName.trim() ||
      !studentNumber.trim() ||
      !contactNumber.trim() ||
      !deceasedName.trim() ||
      !relation.trim() ||
      !dateOfDeath.trim() ||
      !placeOfDeath.trim()
    ) {
      toast.warning('Missing Fields', 'Please complete all required fields.');
      return;
    }

    for (const reqCode of claimType.required_document_types) {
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
        claim_type_id: claimType.id,
        student_full_name: fullName.trim(),
        student_number: studentNumber.trim(),
        level: level.trim(),
        contact_number: contactNumber.trim(),
        student_department: department.trim(),
        student_programme: programmeName.trim(),
        name_of_deceased: deceasedName.trim(),
        relation_to_deceased: relation.trim(),
        date_of_birth: dateOfBirth.trim(),
        date_of_death: dateOfDeath.trim(),
        place_of_death: placeOfDeath.trim(),
        hospital_name: hospitalName.trim(),
        doctor_name: doctorName.trim(),
        mortuary_name: mortuaryName.trim(),
        religious_body_name: religiousBody.trim(),
        has_body_been_buried: hasBuried,
        burial_location: burialLocation.trim(),
        burial_date: burialDate.trim(),
      },
      attachedDocs,
    );

    submitMutation.mutate(formData, {
      onSuccess: (res) => {
        toast.success('Submitted', res.message || 'Claim submitted successfully.');
        onClose();
        if (res.generatedPdfUrl) {
          void downloadAndSharePdf(
            res.generatedPdfUrl,
            res.generatedPdfFileName || `${claimType.name}_filled_form`,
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
              INSURANCE CLAIM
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
              {claimType.name}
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
            <FormField label="Level" value={level} onChangeText={setLevel} />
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
              label="Name of Deceased"
              required
              value={deceasedName}
              onChangeText={setDeceasedName}
            />
            <FormField
              label="Relation to Deceased"
              required
              value={relation}
              onChangeText={setRelation}
              placeholder="e.g. Father, Mother, Spouse"
            />
            <FormField
              label="Date of Birth (YYYY-MM-DD)"
              value={dateOfBirth}
              onChangeText={setDateOfBirth}
              placeholder="YYYY-MM-DD"
            />
            <FormField
              label="Date of Death (YYYY-MM-DD)"
              required
              value={dateOfDeath}
              onChangeText={setDateOfDeath}
              placeholder="YYYY-MM-DD"
            />
            <FormField
              label="Place of Death"
              required
              value={placeOfDeath}
              onChangeText={setPlaceOfDeath}
            />
            <FormField
              label="Hospital Name"
              value={hospitalName}
              onChangeText={setHospitalName}
            />
            <FormField
              label="Doctor Name"
              value={doctorName}
              onChangeText={setDoctorName}
            />
            <FormField
              label="Mortuary Name"
              value={mortuaryName}
              onChangeText={setMortuaryName}
            />
            <FormField
              label="Religious Body Name"
              value={religiousBody}
              onChangeText={setReligiousBody}
            />
            <BooleanPillSelector
              label="Has the body been buried?"
              value={hasBuried}
              onChange={setHasBuried}
            />
            <FormField
              label="Burial Location"
              value={burialLocation}
              onChangeText={setBurialLocation}
            />
            <FormField
              label="Burial Date (YYYY-MM-DD)"
              value={burialDate}
              onChangeText={setBurialDate}
              placeholder="YYYY-MM-DD"
            />

            {claimType.required_document_types.map((code) => (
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

            {claimType.optional_document_types.map((code) => (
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
                  Submit Claim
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
