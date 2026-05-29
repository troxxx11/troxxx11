import React from "react";
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, ViewStyle, TextStyle } from "react-native";
import { colors, radius, spacing } from "@/src/theme";

type Props = {
  title: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
  style?: ViewStyle;
  textStyle?: TextStyle;
};

export function Button({ title, onPress, variant = "primary", loading, disabled, testID, style, textStyle }: Props) {
  const bg =
    variant === "primary" ? colors.primary :
    variant === "secondary" ? colors.white :
    variant === "danger" ? colors.dangerCrimson :
    "transparent";
  const fg =
    variant === "primary" || variant === "danger" ? colors.white :
    variant === "secondary" ? colors.primary :
    colors.primary;
  const border = variant === "secondary" ? colors.primary : "transparent";

  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        styles.btn,
        { backgroundColor: bg, borderColor: border, borderWidth: variant === "secondary" ? 1.5 : 0, opacity: disabled ? 0.5 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[styles.text, { color: fg }, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: radius.full,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 52,
  },
  text: { fontSize: 16, fontWeight: "600" },
});
