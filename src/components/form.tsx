import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';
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

/** Tombol pilihan (chip). Latar lewat View statis agar NativeWind menerapkannya. */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }} className="mb-2 mr-2 active:opacity-80">
      <View className="rounded-full px-3.5 py-2" style={{ backgroundColor: selected ? colors.primary700 : colors.surface, borderWidth: 1, borderColor: selected ? colors.primary700 : colors.line }}>
        <Text className="font-semibold text-[12.5px]" style={{ color: selected ? '#FFFFFF' : colors.ink }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
