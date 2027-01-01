import { CheckCircle2, FileUp } from '@/components/ui/icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import {
  formatDocumentTypeLabel,
  pickApplicationDocument,
  type PickedDocument,
} from '@/lib/files';
import { useTheme } from '@/theme/useTheme';
import { toast } from '@/lib/toast';

export function DocumentPickerField({
  documentType,
  required,
  value,
  onChange,
}: {
  documentType: string;
  required?: boolean;
  value?: PickedDocument;
  onChange: (doc: PickedDocument | null) => void;
}) {
  const theme = useTheme();

  const handlePick = async () => {
    try {
      const picked = await pickApplicationDocument();
      if (picked) onChange(picked);
    } catch (error) {
      toast.error(
        'Could not attach document',
        error instanceof Error ? error.message : 'Please try selecting the file again.',
      );
    }
  };

  return (
    <Pressable
      onPress={() => void handlePick()}
      style={({ pressed }) => [
        styles.box,
        {
          backgroundColor: value ? theme.successSurface : theme.surfaceSubtle,
          borderColor: value ? theme.success : theme.border,
        },
        pressed && styles.pressed,
      ]}>
      <View style={styles.row}>
        {value ? (
          <CheckCircle2 size={18} color={theme.success} strokeWidth={2} />
        ) : (
          <FileUp size={18} color={theme.primary} strokeWidth={1.8} />
        )}
        <View style={styles.textWrap}>
          <Text
            style={[
              styles.label,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.bodyBold,
              },
            ]}>
            {formatDocumentTypeLabel(documentType)}
            {required ? ' *' : ' (Optional)'}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.fileName,
              {
                color: value ? theme.success : theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            {value ? value.name : 'Tap to attach PDF, JPG, or PNG'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    padding: roofiSpacing[3],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  textWrap: { flex: 1, gap: 2 },
  label: { fontSize: 13 },
  fileName: { fontSize: 12 },
  pressed: { opacity: 0.78 },
});
