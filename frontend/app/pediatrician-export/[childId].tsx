/**
 * Pediatrician export screen — pulls /api/scans/export/{childId}?format=html,
 * then prints/saves PDF via expo-print and shares via expo-sharing.
 */
import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { ArrowLeft, FileText, Share2, FileDown } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { Card } from "@/src/components/Card";
import { colors, spacing } from "@/src/theme";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL!;

export default function PediatricianExport() {
  const { childId } = useLocalSearchParams<{ childId: string }>();
  const router = useRouter();
  const { token } = useAuth();
  const [child, setChild] = useState<any>(null);
  const [scanCount, setScanCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const r = await authedFetch(token!, `/api/scans/export/${childId}`);
        setChild(r.child);
        setScanCount((r.scans || []).length);
      } catch (e) { console.warn(e); }
      setLoading(false);
    })();
  }, [childId, token]);

  const downloadHtml = async (): Promise<string> => {
    const r = await fetch(`${BACKEND_URL}/api/scans/export/${childId}?format=html`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!r.ok) throw new Error("Export failed");
    return await r.text();
  };

  const generatePdfAndShare = async () => {
    setBusy(true);
    try {
      const html = await downloadHtml();
      if (Platform.OS === "web") {
        // Open in new window for printing
        const w = window.open("", "_blank");
        if (w) {
          w.document.write(html);
          w.document.close();
          setTimeout(() => w.print(), 300);
        }
        setBusy(false);
        return;
      }
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { dialogTitle: "Send to pediatrician", mimeType: "application/pdf" });
      } else {
        await Print.printAsync({ uri });
      }
    } catch (e: any) {
      console.warn(e);
      alert(e.message || "Export failed");
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} testID="exp-back" style={styles.iconBtn}>
          <ArrowLeft color={colors.headers} size={22} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Pediatrician Report</Text>
        <View style={styles.iconBtn} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <View style={styles.heroIcon}><FileText color={colors.primary} size={56} /></View>
        <Text style={styles.h1}>Share with your child's doctor</Text>
        <Text style={styles.sub}>A clean, printable summary of every saved scan — with flagged ingredients, regulation citations, and allergen alerts.</Text>

        {loading ? <ActivityIndicator color={colors.primary} /> : (
          <Card style={{ marginVertical: spacing.lg }}>
            <Text style={styles.cl}>{child?.name || "—"}</Text>
            <Text style={styles.cm}>{child?.dateOfBirth ? `Born ${child.dateOfBirth}` : ""}</Text>
            <Text style={styles.cm}>Saved scans: {scanCount}</Text>
            {child?.allergies?.length > 0 && (
              <Text style={styles.cm}>Allergies: {child.allergies.join(", ")}</Text>
            )}
          </Card>
        )}

        <Button
          title={Platform.OS === "web" ? "Open Printable Report" : "Generate PDF & Share"}
          onPress={generatePdfAndShare}
          loading={busy}
          disabled={scanCount === 0 || loading}
          testID="exp-generate-button"
        />

        {scanCount === 0 && !loading && (
          <Text style={styles.empty}>No saved scans yet. Save a scan from the result screen first.</Text>
        )}

        <View style={styles.tips}>
          <Text style={styles.tipsH}>What's included</Text>
          <Text style={styles.tip}>• Child profile (name, DOB, known allergies)</Text>
          <Text style={styles.tip}>• Every saved scan with score, color band, and product type</Text>
          <Text style={styles.tip}>• Flagged ingredients with EU/FDA/REACH regulation citation</Text>
          <Text style={styles.tip}>• Full ingredient list for each product</Text>
          <Text style={styles.tip}>• Allergen cross-reference matches</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topbar: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  topTitle: { flex: 1, fontSize: 16, fontWeight: "600", color: colors.headers, textAlign: "center" },
  heroIcon: { alignSelf: "center", width: 100, height: 100, borderRadius: 50, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center", marginVertical: spacing.lg },
  h1: { fontSize: 24, fontWeight: "700", color: colors.headers, textAlign: "center" },
  sub: { color: colors.muted, textAlign: "center", marginTop: spacing.sm, lineHeight: 22 },
  cl: { fontWeight: "700", color: colors.headers, fontSize: 17 },
  cm: { color: colors.muted, fontSize: 13, marginTop: 4 },
  empty: { color: colors.muted, textAlign: "center", marginTop: spacing.md, fontSize: 13 },
  tips: { marginTop: spacing.xl },
  tipsH: { fontWeight: "700", color: colors.headers, marginBottom: spacing.sm },
  tip: { color: colors.body, marginTop: 4, fontSize: 14, lineHeight: 22 },
});
