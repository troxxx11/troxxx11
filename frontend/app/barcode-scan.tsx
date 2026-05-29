/**
 * Live barcode scanning screen using expo-camera.
 * Detects EAN-13, UPC-A, QR, Code-128 on the fly and triggers /api/scans/barcode.
 */
import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import { ArrowLeft, ScanLine, AlertCircle } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { colors, radius, spacing } from "@/src/theme";

export default function BarcodeScan() {
  const router = useRouter();
  const { childId } = useLocalSearchParams<{ childId?: string }>();
  const { token, refresh } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastCode = useRef<string | null>(null);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) requestPermission();
  }, [permission, requestPermission]);

  const onScanned = async ({ data }: { data: string }) => {
    if (scanned || busy) return;
    if (!data || data === lastCode.current) return;
    lastCode.current = data;
    setScanned(true);
    setBusy(true);
    try {
      const res = await authedFetch(token!, "/api/scans/barcode", {
        method: "POST",
        body: JSON.stringify({ barcode: data, childId: childId || null }),
      });
      await refresh();
      router.replace(`/scan-result/${res.id}`);
    } catch (e: any) {
      setError(e.message || "Lookup failed");
      setScanned(false);
      setBusy(false);
    }
  };

  if (Platform.OS === "web") {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={styles.center}>
          <AlertCircle color={colors.warningAmber} size={48} />
          <Text style={styles.h}>Barcode scanning requires the mobile app</Text>
          <Text style={styles.sub}>Live barcode detection isn't available in the web preview. Use the Expo Go app on your phone, or take a photo of the label instead.</Text>
          <Button title="Back" onPress={() => router.back()} variant="secondary" />
        </View>
      </SafeAreaView>
    );
  }

  if (!permission) return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;

  if (!permission.granted) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={styles.center}>
          <AlertCircle color={colors.warningAmber} size={48} />
          <Text style={styles.h}>Camera access needed</Text>
          <Text style={styles.sub}>SproutScan needs camera access to detect barcodes.</Text>
          <Button title="Grant permission" onPress={requestPermission} testID="bc-grant-perm" />
          <Button title="Back" onPress={() => router.back()} variant="secondary" style={{ marginTop: spacing.sm }} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e", "code128", "code39", "qr"],
        }}
        onBarcodeScanned={scanned ? undefined : onScanned}
      />
      <SafeAreaView style={styles.overlay} edges={["top", "bottom"]}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} testID="bc-back" style={styles.backBtn}>
            <ArrowLeft color="#fff" size={22} />
          </TouchableOpacity>
          <Text style={styles.title}>Point at a barcode</Text>
          <View style={styles.backBtn} />
        </View>

        <View style={styles.center}>
          <View style={styles.frame}>
            <View style={[styles.corner, styles.tl]} />
            <View style={[styles.corner, styles.tr]} />
            <View style={[styles.corner, styles.bl]} />
            <View style={[styles.corner, styles.br]} />
            <ScanLine color={colors.primary} size={32} style={{ opacity: 0.85 }} />
          </View>
          <Text style={styles.hint}>{busy ? "Looking up…" : "Detecting EAN, UPC & QR"}</Text>
          {busy && <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.sm }} />}
          {error && (
            <View style={styles.errCard}>
              <Text style={styles.errText}>{error}</Text>
              <TouchableOpacity onPress={() => { setError(null); lastCode.current = null; }} testID="bc-retry">
                <Text style={{ color: colors.primary, fontWeight: "700", marginTop: 6 }}>Try again</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  topBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.sm, justifyContent: "space-between" },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontWeight: "700", fontSize: 16 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg, gap: spacing.md },
  frame: { width: 260, height: 180, alignItems: "center", justifyContent: "center" },
  corner: { position: "absolute", width: 28, height: 28, borderColor: colors.primary, borderWidth: 4 },
  tl: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0 },
  tr: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0 },
  bl: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0 },
  br: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0 },
  hint: { color: "#fff", fontSize: 14, marginTop: spacing.lg, opacity: 0.9 },
  h: { fontSize: 20, fontWeight: "700", color: colors.headers, textAlign: "center" },
  sub: { color: colors.muted, textAlign: "center", lineHeight: 21, marginBottom: spacing.md },
  errCard: { backgroundColor: "rgba(229,57,53,0.15)", borderColor: colors.dangerCrimson, borderWidth: 1, padding: spacing.md, borderRadius: radius.md, marginTop: spacing.md },
  errText: { color: "#fff" },
});
