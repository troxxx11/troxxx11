import React, { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Image, Platform, Alert, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { ScanLine, ImageIcon, Camera as CameraIcon, Leaf, Sparkles, Barcode } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Card } from "@/src/components/Card";
import { Button } from "@/src/components/Button";
import { colors, radius, spacing } from "@/src/theme";

export default function ScanTab() {
  const router = useRouter();
  const { token, user, scanUsage, refresh } = useAuth();
  const [children, setChildren] = useState<any[]>([]);
  const [childId, setChildId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await authedFetch(token!, "/api/children");
        setChildren(list);
        if (list.length > 0) setChildId(list[0].id);
      } catch {}
    })();
  }, [token]);

  const pickAndScan = async (mode: "camera" | "gallery") => {
    setError(null);
    let result: ImagePicker.ImagePickerResult;
    try {
      if (mode === "camera") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) { setError("Camera permission denied"); return; }
        result = await ImagePicker.launchCameraAsync({ quality: 0.7, base64: false });
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) { setError("Photo library permission denied"); return; }
        result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7, base64: false, mediaTypes: ImagePicker.MediaTypeOptions.Images });
      }
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      setBusy(true);
      const compressed = await ImageManipulator.manipulateAsync(asset.uri, [{ resize: { width: 1024 } }], {
        compress: 0.5, format: ImageManipulator.SaveFormat.JPEG, base64: true,
      });
      const b64 = compressed.base64!;
      const res = await authedFetch(token!, "/api/scans/analyze", {
        method: "POST",
        body: JSON.stringify({ image_base64: b64, childId, productType: "unknown" }),
      });
      await refresh();
      router.push(`/scan-result/${res.id}`);
    } catch (e: any) {
      setError(e.message || "Scan failed");
    } finally { setBusy(false); }
  };

  const usage = scanUsage;
  const limitText = usage?.is_premium ? "Unlimited" : `${usage?.count || 0} / ${usage?.limit || 15}`;
  const usagePct = usage?.is_premium ? 0 : Math.min(100, ((usage?.count || 0) / (usage?.limit || 15)) * 100);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greet}>Hello, {user?.name?.split(" ")[0] || "friend"}</Text>
            <Text style={styles.h1}>Ready to scan</Text>
          </View>
          <View style={styles.logo}><Leaf color={colors.primary} size={24} /></View>
        </View>

        <Card style={{ marginBottom: spacing.lg }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={styles.label}>This month's scans</Text>
            <Text style={styles.usage} testID="scan-usage-text">{limitText}</Text>
          </View>
          {!usage?.is_premium && (
            <View style={styles.barBg}>
              <View style={[styles.barFg, { width: `${usagePct}%` }]} />
            </View>
          )}
          {!usage?.is_premium && (usage?.count || 0) >= (usage?.limit || 15) && (
            <TouchableOpacity onPress={() => router.push("/subscription")} testID="upgrade-banner">
              <Text style={{ color: colors.primary, marginTop: spacing.sm, fontWeight: "600" }}>Upgrade to Premium for unlimited scans →</Text>
            </TouchableOpacity>
          )}
        </Card>

        {children.length > 0 && (
          <>
            <Text style={styles.section}>Scanning for</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: spacing.lg }}>
              {children.map(c => (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setChildId(c.id)}
                  testID={`child-pill-${c.id}`}
                  style={[styles.pill, childId === c.id && styles.pillOn]}
                >
                  <Text style={[styles.pillText, childId === c.id && styles.pillTextOn]}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        )}

        <View style={styles.heroIcon}>
          <ScanLine color={colors.primary} size={72} />
        </View>
        <Text style={styles.heroH}>Point. Tap. Know.</Text>
        <Text style={styles.heroSub}>Snap a label and we'll check it against EU, FDA & REACH safety rules in 3 seconds.</Text>

        {error && <Text style={styles.err}>{error}</Text>}

        <Button title={busy ? "Analyzing..." : "Take Photo of Label"} onPress={() => pickAndScan("camera")} loading={busy} testID="scan-camera-button" />
        <View style={{ height: spacing.sm }} />
        <Button
          title="Scan Barcode"
          onPress={() => router.push({ pathname: "/barcode-scan", params: childId ? { childId } : {} })}
          variant="secondary"
          disabled={busy}
          testID="scan-barcode-button"
        />
        <View style={{ height: spacing.sm }} />
        <Button title="Choose from Library" onPress={() => pickAndScan("gallery")} variant="secondary" disabled={busy} testID="scan-gallery-button" />

        <View style={styles.tipRow}>
          <Sparkles color={colors.primary} size={16} />
          <Text style={styles.tip}>Tip: Barcode scans are free — they don't count toward your monthly quota.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg },
  greet: { color: colors.muted, fontSize: 14 },
  h1: { fontSize: 24, fontWeight: "700", color: colors.headers },
  logo: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center" },
  label: { color: colors.muted, fontSize: 13 },
  usage: { color: colors.headers, fontWeight: "700", fontSize: 14 },
  barBg: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 8, overflow: "hidden" },
  barFg: { height: 6, backgroundColor: colors.primary, borderRadius: 3 },
  section: { color: colors.muted, fontSize: 13, marginBottom: spacing.sm, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  pill: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { color: colors.body, fontSize: 14 },
  pillTextOn: { color: colors.white, fontWeight: "600" },
  heroIcon: { alignSelf: "center", width: 140, height: 140, borderRadius: 70, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center", marginVertical: spacing.lg },
  heroH: { fontSize: 22, fontWeight: "700", color: colors.headers, textAlign: "center", marginBottom: spacing.xs },
  heroSub: { color: colors.muted, textAlign: "center", marginBottom: spacing.lg, lineHeight: 21 },
  err: { color: colors.dangerCrimson, textAlign: "center", marginBottom: spacing.sm },
  tipRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.lg, justifyContent: "center" },
  tip: { color: colors.muted, fontSize: 12 },
});
