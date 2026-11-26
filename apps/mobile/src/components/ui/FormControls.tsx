import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

export function FormField({
  label,
  required,
  ...inputProps
}: TextInputProps & { label: string; required?: boolean }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Text
        style={[
          styles.label,
          {
            color: theme.foreground,
            fontFamily: roofiTypography.fontFamily.bodyBold,
          },
        ]}>
        {label}
        {required ? ' *' : ''}
      </Text>
      <TextInput
        placeholderTextColor={theme.mutedText}
        {...inputProps}
        style={[
          styles.input,
          {
            backgroundColor: theme.surfaceSubtle,
            borderColor: theme.border,
            color: theme.foreground,
            fontFamily: roofiTypography.fontFamily.body,
          },
          inputProps.multiline && styles.multiline,
          inputProps.style,
        ]}
      />
    </View>
  );
}

export function BooleanPillSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (val: boolean) => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      <Text
        style={[
          styles.label,
          {
            color: theme.foreground,
            fontFamily: roofiTypography.fontFamily.bodyBold,
          },
        ]}>
        {label}
      </Text>
      <View style={styles.pillRow}>
        {[
          { text: 'Yes', val: true },
          { text: 'No', val: false },
        ].map((opt) => {
          const active = value === opt.val;
          return (
            <PressableScale
              key={opt.text}
              onPress={() => onChange(opt.val)}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? theme.primary : theme.surfaceSubtle,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}>
              <Text
                style={[
                  styles.pillText,
                  {
                    color: active ? '#FFFFFF' : theme.secondary,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                {opt.text}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontSize: 13 },
  input: {
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: 12,
    fontSize: 14,
  },
  multiline: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  pillRow: {
    flexDirection: 'row',
    gap: roofiSpacing[2],
  },
  pill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    alignItems: 'center',
  },
  pillText: { fontSize: 13 },
});
