import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { XCircle } from "lucide-react-native";

import { Button } from "@/src/components/Button";
import { colors, spacing } from "@/src/theme";

export default function CheckoutCancel() {
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.c}>
        <XCircle color={colors.muted} size={72} />
        <Text style={styles.h}>Checkout canceled</Text>
        <Text style={styles.sub}>No charges were made. You can subscribe anytime.</Text>
        <Button title="Back to Plans" onPress={() => router.replace("/subscription")} testID="cancel-back" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, padding: spacing.xl, alignItems: "center", justifyContent: "center", gap: spacing.md },
  h: { fontSize: 22, fontWeight: "700", color: colors.headers, marginTop: spacing.md },
  sub: { color: colors.muted, textAlign: "center", marginBottom: spacing.lg },
});
