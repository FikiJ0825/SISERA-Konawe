import { Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors } from '@/theme';

/** Kolom isian berlabel dengan pesan galat. */
export function Field({
  label,
  required,
  error,
  multiline,
  ...rest
}: TextInputProps & { label: string; required?: boolean; error?: string }) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 font-bold text-[13px] text-ink">
        {label}
        {required ? <Text className="text-orange"> *</Text> : <Text className="font-medium text-muted"> (opsional)</Text>}
      </Text>
      <TextInput
        {...rest}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        placeholderTextColor={colors.muted}
        className="rounded-2xl bg-surface px-4 font-medium text-[14px] text-ink"
        style={{ minHeight: multiline ? 96 : 48, paddingVertical: multiline ? 12 : 0, borderWidth: 1, borderColor: error ? colors.orange : colors.line }}
        maxFontSizeMultiplier={1.2}
      />
      {error ? <Text className="mt-1 font-medium text-[12px] text-orange">{error}</Text> : null}
    </View>
  );
}
