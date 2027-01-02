import { Plus, Trash2, X } from '@/components/ui/icons';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { brandPalette, roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

type PollDraft = {
  question: string;
  options: { id: string; label: string }[];
  allow_multiple: boolean;
  is_anonymous: boolean;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (poll: PollDraft) => Promise<void> | void;
};

export function PollCreatorModal({ visible, onClose, onSubmit }: Props) {
  const theme = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const insets = useSafeAreaInsets();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);

  const handleAddOption = () => {
    if (options.length >= 6) return;
    setOptions((prev) => [...prev, '']);
  };

  const handleChangeOption = (index: number, value: string) => {
    setOptions((prev) => prev.map((opt, idx) => (idx === index ? value : opt)));
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const resetAndClose = () => {
    if (submitting) return;
    setQuestion('');
    setOptions(['', '']);
    setAllowMultiple(false);
    setIsAnonymous(false);
    onClose();
  };

  const handleCreate = async () => {
    if (submitting) return;
    const cleanQ = question.trim();
    const cleanOpts = options
      .map((o) => o.trim())
      .filter(Boolean)
      .map((label, idx) => ({ id: `opt_${idx + 1}`, label }));

    if (!cleanQ) {
      toast.error('Please enter a poll question.');
      return;
    }
    if (cleanOpts.length < 2) {
      toast.error('Please provide at least two poll options.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        question: cleanQ,
        options: cleanOpts,
        allow_multiple: allowMultiple,
        is_anonymous: isAnonymous,
      });
      setQuestion('');
      setOptions(['', '']);
      setAllowMultiple(false);
      setIsAnonymous(false);
      onClose();
    } catch {
      // Keep the draft open so the user can retry without losing their poll
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={resetAndClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}>
        <Pressable
          disabled={submitting}
          style={StyleSheet.absoluteFill}
          onPress={resetAndClose}
          accessibilityRole="button"
          accessibilityLabel="Dismiss poll creator"
        />
        <View
          pointerEvents={submitting ? 'none' : 'auto'}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              paddingBottom: Math.max(insets.bottom, 16) + 12,
            },
          ]}>
          <View style={styles.header}>
            <Text
              style={[
                styles.title,
                { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
              ]}>
              Create Group Poll
            </Text>
            <Pressable
              disabled={submitting}
              onPress={resetAndClose}
              accessibilityRole="button"
              accessibilityLabel="Close poll creator"
              hitSlop={10}
              style={styles.closeBtn}>
              <X size={20} color={theme.secondary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive">
            <Text
              style={[
                styles.label,
                { color: theme.secondary, fontFamily: roofiTypography.fontFamily.ui },
              ]}>
              Question
            </Text>
            <TextInput
              value={question}
              onChangeText={setQuestion}
              maxLength={200}
              placeholder="Ask your group a question…"
              placeholderTextColor={theme.mutedText}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceSubtle,
                  color: theme.foreground,
                  borderColor: theme.border,
                },
              ]}
            />

            <Text
              style={[
                styles.label,
                { color: theme.secondary, fontFamily: roofiTypography.fontFamily.ui },
              ]}>
              Options
            </Text>
            {options.map((opt, idx) => (
              <View key={idx} style={styles.optionRow}>
                <TextInput
                  value={opt}
                  onChangeText={(val) => handleChangeOption(idx, val)}
                  placeholder={`Option ${idx + 1}`}
                  placeholderTextColor={theme.mutedText}
                  style={[
                    styles.input,
                    styles.optionInput,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      color: theme.foreground,
                      borderColor: theme.border,
                    },
                  ]}
                />
                {options.length > 2 ? (
                  <Pressable
                    onPress={() => handleRemoveOption(idx)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove option ${idx + 1}`}
                    hitSlop={8}
                    style={styles.removeOptBtn}>
                    <Trash2 size={17} color={theme.error} />
                  </Pressable>
                ) : null}
              </View>
            ))}

            {options.length < 6 ? (
              <Pressable
                onPress={handleAddOption}
                accessibilityRole="button"
                accessibilityLabel="Add poll option"
                style={[styles.addOptBtn, { borderColor: theme.border }]}>
                <Plus size={16} color={theme.primary} />
                <Text
                  style={[
                    styles.addOptText,
                    { color: theme.primary, fontFamily: roofiTypography.fontFamily.ui },
                  ]}>
                  Add option
                </Text>
              </Pressable>
            ) : null}

            <View style={styles.toggleRow}>
              <Text
                style={[
                  styles.toggleLabel,
                  { color: theme.foreground, fontFamily: roofiTypography.fontFamily.body },
                ]}>
                Allow multiple answers
              </Text>
              <Switch
                accessibilityLabel="Allow multiple answers"
                value={allowMultiple}
                onValueChange={setAllowMultiple}
              />
            </View>

            <View style={styles.toggleRow}>
              <Text
                style={[
                  styles.toggleLabel,
                  { color: theme.foreground, fontFamily: roofiTypography.fontFamily.body },
                ]}>
                Anonymous voting
              </Text>
              <Switch
                accessibilityLabel="Anonymous voting"
                value={isAnonymous}
                onValueChange={setIsAnonymous}
              />
            </View>
          </ScrollView>

          <Pressable
            disabled={submitting}
            onPress={() => void handleCreate()}
            accessibilityRole="button"
            accessibilityLabel="Post Poll"
            style={[
              styles.submitBtn,
              {
                backgroundColor: brandPalette.ultramarineBlue,
                opacity: submitting ? 0.6 : 1,
              },
            ]}>
            <Text
              style={[
                styles.submitText,
                { fontFamily: roofiTypography.fontFamily.ui },
              ]}>
              Post Poll
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: roofiSpacing[5],
    maxHeight: '85%',
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 18,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexGrow: 0,
  },
  bodyContent: {
    gap: 10,
    paddingBottom: 12,
  },
  label: {
    fontSize: 13,
  },
  input: {
    height: 44,
    borderRadius: roofiRadii.lg,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionInput: {
    flex: 1,
  },
  removeOptBtn: {
    width: 36,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addOptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: roofiRadii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  addOptText: {
    fontSize: 13.5,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  toggleLabel: {
    fontSize: 14,
  },
  submitBtn: {
    height: 46,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
});
