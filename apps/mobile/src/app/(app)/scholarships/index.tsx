import { ArrowRight, GraduationCap, X } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ApplicationType } from '@/api/types';
import { DocumentPickerField } from '@/components/DocumentPickerField';
import { BooleanPillSelector, FormField } from '@/components/ui/FormControls';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useScholarshipTypes, useSubmitScholarship } from '@/hooks/use-services';
import {
  buildMultipartSubmission,
  formatDocumentTypeLabel,
  type PickedDocument,
} from '@/lib/files';
import { formatIndexNumber } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

function ScholarshipApplyModal({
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
      },
      onError: (err) => {
        toast.error('Submission Failed', err.message);
      },
    });
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View
        style={[styles.modalSafe, { backgroundColor: theme.background }]}>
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

export default function ApplyScholarshipScreen() {
  const theme = useTheme();
  const typesQuery = useScholarshipTypes();
  const [selected, setSelected] = useState<ApplicationType | null>(null);

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top']}>
      <TopHeader title="Scholarships" subtitle="Student Services · Apply" />

      <FlatList
        data={typesQuery.data ?? []}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: BottomTabInset + 24 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={typesQuery.isRefetching}
            onRefresh={() => void typesQuery.refetch()}
            tintColor={theme.primary}
          />
        }
        renderItem={({ item }) => (
          <SurfaceCard style={styles.card}>
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: theme.personal.surface },
                ]}>
                <GraduationCap size={20} color={theme.primary} strokeWidth={1.8} />
              </View>
              <View style={styles.cardInfo}>
                <Text
                  style={[
                    styles.cardTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.display,
                    },
                  ]}>
                  {item.name}
                </Text>
                {item.description ? (
                  <Text
                    style={[
                      styles.cardDesc,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {item.description}
                  </Text>
                ) : null}
              </View>
            </View>

            <Pressable
              onPress={() => setSelected(item)}
              style={({ pressed }) => [
                styles.applyBtn,
                { backgroundColor: theme.primary },
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.applyText,
                  { fontFamily: roofiTypography.fontFamily.bodyBold },
                ]}>
                Apply Now
              </Text>
              <ArrowRight size={16} color="#FFFFFF" strokeWidth={2} />
            </Pressable>
          </SurfaceCard>
        )}
        ListEmptyComponent={
          typesQuery.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={theme.primary} />
            </View>
          ) : (
            <View style={styles.center}>
              <Text
                style={[
                  styles.emptyText,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                No active scholarship programmes at the moment.
              </Text>
            </View>
          )
        }
      />

      {selected ? (
        <ScholarshipApplyModal
          programme={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  listContent: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[2],
    gap: roofiSpacing[3],
  },
  card: { gap: roofiSpacing[4] },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: roofiSpacing[3],
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1, gap: 4 },
  cardTitle: { fontSize: 18, lineHeight: 23 },
  cardDesc: { fontSize: 13, lineHeight: 19 },
  applyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: roofiRadii.pill,
  },
  applyText: { color: '#FFFFFF', fontSize: 14 },
  center: { paddingVertical: 64, alignItems: 'center' },
  emptyText: { fontSize: 14, textAlign: 'center' },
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
