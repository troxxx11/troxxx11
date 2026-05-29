import React, { useState } from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Camera } from "lucide-react-native";

import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { colors, spacing } from "@/src/theme";

export default function Permissions() {
  const router = useRouter();
  const { markOnboarded } = useAuth();
  const [busy, setBusy] = useState(false);

  const finish = async () => {
    setBusy(true);
    // Camera permission is requested when the user taps "Scan" on the tab — Web fallback exists.
    if (Platform.OS !== "web") {
      try {
        const { Camera: ExpoCamera } = await import("expo-camera");
        await ExpoCamera.requestCameraPermissionsAsync();
      } catch {}
    }
    await markOnboarded();
    router.replace("/tabs/scan");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.c}>
        <View style={styles.iconWrap}><Camera color={colors.primary} size={56} /></View>
        <Text style={styles.h1}>Camera access</Text>
        <Text style={styles.sub}>SproutScan needs your camera to scan product labels and barcodes. Photos never leave the scan request — we don't store them.</Text>
        <View style={{ flex: 1 }} />
        <Button title="Enable Camera & Finish" onPress={finish} loading={busy} testID="enable-camera-button" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, padding: spacing.lg, alignItems: "center" },
  iconWrap: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center", marginTop: spacing.xxl, marginBottom: spacing.lg },
  h1: { fontSize: 26, fontWeight: "700", color: colors.headers, marginBottom: spacing.sm, textAlign: "center" },
  sub: { color: colors.muted, textAlign: "center", fontSize: 15, lineHeight: 22, paddingHorizontal: spacing.md },
});
