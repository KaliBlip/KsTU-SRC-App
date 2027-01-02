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
import { useSubmitClaim } from '@/hooks/use-services';
import {
  buildMultipartSubmission,
  downloadAndSharePdf,
  formatDocumentTypeLabel,
  isValidOptionalDate,
  type PickedDocument,
} from '@/lib/files';
import { formatIndexNumber } from '@/lib/format';
import { getJSON, setJSON, storage } from '@/lib/storage';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

interface ClaimDraft {
  userId?: string | number;
  fullName: string;
  studentNumber: string;
  level: string;
  contactNumber: string;
  department: string;
  programmeName: string;
  deceasedName: string;
  relation: string;
  dateOfBirth: string;
  dateOfDeath: string;
  placeOfDeath: string;
  hospitalName: string;
  doctorName: string;
  mortuaryName: string;
  religiousBody: string;
  hasBuried: boolean;
  burialLocation: string;
  burialDate: string;
  updatedAt: string;
}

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

  const draftKey = `draft_claim_${claimType.id}`;
  const initialDraft = (() => {
    const saved = getJSON<ClaimDraft>(draftKey);
    if (!saved) return null;
    if (saved.userId && user?.id && saved.userId !== user.id) return null;
    return saved;
  })();

  const [hasRestoredDraft, setHasRestoredDraft] = useState(
    Boolean(
      initialDraft &&
      (initialDraft.deceasedName?.trim() ||
        initialDraft.relation?.trim() ||
        initialDraft.dateOfBirth?.trim() ||
        initialDraft.dateOfDeath?.trim() ||
        initialDraft.placeOfDeath?.trim() ||
        initialDraft.hospitalName?.trim() ||
        initialDraft.doctorName?.trim() ||
        initialDraft.mortuaryName?.trim() ||
        initialDraft.religiousBody?.trim() ||
        initialDraft.burialLocation?.trim() ||
        initialDraft.burialDate?.trim() ||
        false),
    ),
  );

  const [fullName, setFullName] = useState(
    initialDraft?.fullName?.trim() || user?.name?.trim() || '',
  );
  const [studentNumber, setStudentNumber] = useState(
    initialDraft?.studentNumber?.trim() || formatIndexNumber(user?.index_no),
  );
  const [level, setLevel] = useState(
    initialDraft?.level?.trim() || user?.current_level || '',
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
  const [deceasedName, setDeceasedName] = useState(
    initialDraft?.deceasedName ?? '',
  );
  const [relation, setRelation] = useState(initialDraft?.relation ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(
    initialDraft?.dateOfBirth ?? '',
  );
  const [dateOfDeath, setDateOfDeath] = useState(
    initialDraft?.dateOfDeath ?? '',
  );
  const [placeOfDeath, setPlaceOfDeath] = useState(
    initialDraft?.placeOfDeath ?? '',
  );
  const [hospitalName, setHospitalName] = useState(
    initialDraft?.hospitalName ?? '',
  );
  const [doctorName, setDoctorName] = useState(initialDraft?.doctorName ?? '');
  const [mortuaryName, setMortuaryName] = useState(
    initialDraft?.mortuaryName ?? '',
  );
  const [religiousBody, setReligiousBody] = useState(
    initialDraft?.religiousBody ?? '',
  );
  const [hasBuried, setHasBuried] = useState(initialDraft?.hasBuried ?? false);
  const [burialLocation, setBurialLocation] = useState(
    initialDraft?.burialLocation ?? '',
  );
  const [burialDate, setBurialDate] = useState(initialDraft?.burialDate ?? '');
  // Picker URIs point into cache and are not durable across app restarts.
  const [docs, setDocs] = useState<Record<string, PickedDocument>>({});

  // Auto-save claim form state to MMKV whenever any field or attachment changes
  useEffect(() => {
    const hasCustomProgress = Boolean(
      deceasedName.trim() ||
      relation.trim() ||
      dateOfBirth.trim() ||
      dateOfDeath.trim() ||
      placeOfDeath.trim() ||
      hospitalName.trim() ||
      doctorName.trim() ||
      mortuaryName.trim() ||
      religiousBody.trim() ||
      burialLocation.trim() ||
      burialDate.trim() ||
      Object.keys(docs).length > 0,
    );
    if (!hasCustomProgress) return;

    const draft: ClaimDraft = {
      userId: user?.id,
      fullName,
      studentNumber,
      level,
      contactNumber,
      department,
      programmeName,
      deceasedName,
      relation,
      dateOfBirth,
      dateOfDeath,
      placeOfDeath,
      hospitalName,
      doctorName,
      mortuaryName,
      religiousBody,
      hasBuried,
      burialLocation,
      burialDate,
      updatedAt: new Date().toISOString(),
    };
    setJSON(draftKey, draft);
  }, [
    draftKey,
    user?.id,
    fullName,
    studentNumber,
    level,
    contactNumber,
    department,
    programmeName,
    deceasedName,
    relation,
    dateOfBirth,
    dateOfDeath,
    placeOfDeath,
    hospitalName,
    doctorName,
    mortuaryName,
    religiousBody,
    hasBuried,
    burialLocation,
    burialDate,
    docs,
  ]);

  const handleClearDraft = () => {
    storage.remove(draftKey);
    setHasRestoredDraft(false);
    setFullName(user?.name?.trim() ?? '');
    setStudentNumber(formatIndexNumber(user?.index_no));
    setLevel(user?.current_level ?? '');
    setContactNumber(user?.phone ?? '');
    setDepartment(user?.dept_name ?? '');
    setProgrammeName(user?.program_name ?? '');
    setDeceasedName('');
    setRelation('');
    setDateOfBirth('');
    setDateOfDeath('');
    setPlaceOfDeath('');
    setHospitalName('');
    setDoctorName('');
    setMortuaryName('');
    setReligiousBody('');
    setHasBuried(false);
    setBurialLocation('');
    setBurialDate('');
    setDocs({});
    toast.info('Draft Cleared', 'Form fields reset to your profile defaults.');
  };

  const handleSubmit = () => {
    if (submitMutation.isPending) return;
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

    if (![dateOfBirth, dateOfDeath, burialDate].every(isValidOptionalDate)) {
      toast.warning('Check dates', 'Use a valid date in YYYY-MM-DD format.');
      return;
    }
    if (
      dateOfBirth.trim() &&
      dateOfDeath.trim() &&
      dateOfBirth.trim() > dateOfDeath.trim()
    ) {
      toast.warning('Check dates', 'Date of death must be after date of birth.');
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
        storage.remove(draftKey);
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
              Insurance Claim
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
              {claimType.name}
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
