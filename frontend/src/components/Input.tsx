import React from "react";
import { TextInput, View, Text, StyleSheet, TextInputProps } from "react-native";
import { colors, radius, spacing } from "@/src/theme";

type Props = TextInputProps & { label?: string; errorText?: string };

export function Input({ label, errorText, style, ...rest }: Props) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, errorText ? { borderColor: colors.dangerCrimson } : null, style]}
        {...rest}
      />
      {errorText ? <Text style={styles.err}>{errorText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: "600", color: colors.headers, marginBottom: spacing.xs },
  input: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    fontSize: 15,
    color: colors.body,
  },
  err: { color: colors.dangerCrimson, fontSize: 12, marginTop: 4 },
});
