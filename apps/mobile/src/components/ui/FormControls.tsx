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
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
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
  label: { fontSize: 13, lineHeight: 18 },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: roofiRadii.xl,
    borderCurve: 'continuous',
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: 12,
    fontSize: 15,
    lineHeight: 20,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  pillRow: {
    flexDirection: 'row',
    gap: roofiSpacing[2],
  },
  pill: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: roofiRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
  },
  pillText: { fontSize: 14, lineHeight: 18 },
});
