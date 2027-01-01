import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { hapticSelection } from '@/lib/haptics';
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
        keyboardAppearance={theme.isDark ? 'dark' : 'light'}
        clearButtonMode={inputProps.multiline ? 'never' : 'while-editing'}
        accessibilityLabel={
          inputProps.accessibilityLabel ??
          (required ? `${label}, required` : label)
        }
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
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={label}
        style={styles.pillRow}>
        {[
          { text: 'Yes', val: true },
          { text: 'No', val: false },
        ].map((opt) => {
          const active = value === opt.val;
          return (
            <PressableScale
              key={opt.text}
              accessibilityRole="radio"
              accessibilityLabel={opt.text}
              accessibilityState={{ checked: active, selected: active }}
              onPress={() => {
                hapticSelection();
                onChange(opt.val);
              }}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? theme.primary : theme.surfaceSubtle,
                },
              ]}>
              <Text
                style={[
                  styles.pillText,
                  {
                    color: active ? theme.onPrimary : theme.secondary,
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
  field: { gap: 8 },
  label: { fontSize: 13, lineHeight: 18 },
  input: {
    minHeight: 48,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: roofiRadii.xl,
    borderCurve: 'continuous',
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: 12,
    fontSize: 16,
    lineHeight: 21,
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
    alignItems: 'center',
  },
  pillText: { fontSize: 14, lineHeight: 18 },
});
