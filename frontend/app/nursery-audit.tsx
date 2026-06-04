/**
 * Shareable "Nursery Audit" infographic — Instagram-Story ready (1080x1920 ratio).
 * Captures via react-native-view-shot, shares via expo-sharing.
 */
import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import ViewShot from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { ArrowLeft, Share2, Leaf, ShieldCheck, AlertTriangle, Ban, Sparkles } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { colors, radius, spacing } from "@/src/theme";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL!;

export default function NurseryAudit() {
  const router = useRouter();
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const cardRef = useRef<ViewShot>(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await authedFetch(token!, "/api/nursery/audit");
        setData(r);
      } catch (e) { console.warn(e); }
    })();
  }, [token]);

  const share = async () => {
    if (!cardRef.current?.capture) return;
    setBusy(true);
    try {
      const uri = await cardRef.current.capture();
      if (Platform.OS === "web") {
        // Open image in new tab for web
        const w = window.open("", "_blank");
        if (w) {
          w.document.write(`<title>SproutScan Nursery Audit</title><body style="margin:0;background:#FAFAF7"><img src="${uri}" style="width:100%;display:block"/></body>`);
        }
        setBusy(false);
        return;
      }
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          dialogTitle: "Share your Nursery Audit",
          mimeType: "image/png",
        });
      }
    } catch (e) { console.warn(e); }
    setBusy(false);
  };

  if (!data) return <View style={styles.loading}><ActivityIndicator color={colors.primary} /></View>;

  if (data.totalScans === 0) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
        <View style={styles.bar}>
          <TouchableOpacity onPress={() => router.back()} testID="audit-back"><ArrowLeft color={colors.headers} size={22} /></TouchableOpacity>
          <Text style={styles.barTitle}>Nursery Audit</Text>
          <View style={{ width: 22 }} />
        </View>
        <View style={styles.empty}>
          <ShieldCheck color={colors.primary} size={64} />
          <Text style={styles.emptyH}>Save a few scans first</Text>
          <Text style={styles.emptySub}>Once you've saved 3+ scans to your Nursery, come back and we'll build a shareable safety report card.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const childName = data.child?.name || "your nursery";
  const isPreg = data.child?.isPregnancy;
  const headline = isPreg
    ? `${childName}'s pregnancy items`
    : `${childName}'s nursery`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.bar}>
        <TouchableOpacity onPress={() => router.back()} testID="audit-back"><ArrowLeft color={colors.headers} size={22} /></TouchableOpacity>
        <Text style={styles.barTitle}>Nursery Audit</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, alignItems: "center" }}>
        <ViewShot ref={cardRef} options={{ format: "png", quality: 0.95, result: "tmpfile" }} style={styles.shotWrap}>
          <View style={styles.card}>
            {/* Hero gradient band */}
            <View style={styles.hero}>
              <View style={styles.brandRow}>
                <Leaf color={colors.white} size={20} />
                <Text style={styles.brandText}>SproutScan</Text>
              </View>
              <Text style={styles.headline}>{headline} is</Text>
              <Text style={styles.bigPct} testID="audit-pct">{data.nonToxicPercent}%</Text>
              <Text style={styles.bigPctLabel}>non-toxic</Text>
              <Text style={styles.sub}>across {data.totalScans} scanned products</Text>
            </View>

            {/* Distribution row */}
            <View style={styles.distRow}>
              <View style={[styles.distChip, { backgroundColor: colors.greenDim }]}>
                <ShieldCheck color={colors.safeGreen} size={20} />
                <Text style={[styles.distNum, { color: colors.safeGreen }]}>{data.greenCount}</Text>
                <Text style={styles.distLbl}>Safe</Text>
              </View>
              <View style={[styles.distChip, { backgroundColor: colors.amberDim }]}>
                <AlertTriangle color={colors.warningAmber} size={20} />
                <Text style={[styles.distNum, { color: colors.warningAmber }]}>{data.amberCount}</Text>
                <Text style={styles.distLbl}>Watch</Text>
              </View>
              <View style={[styles.distChip, { backgroundColor: colors.crimsonDim }]}>
                <Ban color={colors.dangerCrimson} size={20} />
                <Text style={[styles.distNum, { color: colors.dangerCrimson }]}>{data.crimsonCount}</Text>
                <Text style={styles.distLbl}>Avoid</Text>
              </View>
            </View>

            {/* Avg score */}
            <View style={styles.avgRow}>
              <Text style={styles.avgLbl}>Average safety score</Text>
              <Text style={styles.avgNum}>{data.averageScore} <Text style={styles.avgOf}>/100</Text></Text>
            </View>

            {/* Top flagged */}
            {data.topFlagged?.length > 0 && (
              <View style={styles.flaggedBox}>
                <Text style={styles.flaggedH}>Most-flagged ingredients</Text>
                {data.topFlagged.slice(0, 3).map((f: any, i: number) => (
                  <View key={i} style={styles.flagRow}>
                    <Text style={styles.flagDot}>•</Text>
                    <Text style={styles.flagName} numberOfLines={1}>{f.name}</Text>
                    <Text style={styles.flagCount}>{f.count}×</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.foot}>
              <Sparkles color={colors.primary} size={14} />
              <Text style={styles.footText}>Grounded in EU 1223/2009 • REACH • FDA • EFSA</Text>
            </View>
            <Text style={styles.cta}>Get yours at sproutscan.app</Text>
          </View>
        </ViewShot>

        <Button
          title={busy ? "Preparing..." : "Share to Instagram / friends"}
          onPress={share}
          loading={busy}
          testID="audit-share"
          style={{ marginTop: spacing.lg, width: "100%" }}
        />
        <Text style={styles.tip}>Pro tip: post to Instagram Stories with a sticker and tag <Text style={{ fontWeight: "700", color: colors.primary }}>@sproutscan</Text></Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background },
  bar: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, justifyContent: "space-between" },
  barTitle: { fontSize: 16, fontWeight: "600", color: colors.headers },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  emptyH: { fontSize: 20, fontWeight: "700", color: colors.headers, marginTop: spacing.md },
  emptySub: { color: colors.muted, textAlign: "center", marginTop: spacing.sm, lineHeight: 22 },

  shotWrap: { width: "100%", maxWidth: 380 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: "hidden" },
  hero: { backgroundColor: colors.primary, padding: spacing.lg, alignItems: "center" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: spacing.md, alignSelf: "flex-start" },
  brandText: { color: colors.white, fontWeight: "700", fontSize: 16, letterSpacing: -0.3 },
  headline: { color: colors.white, opacity: 0.92, fontSize: 17, marginTop: spacing.sm },
  bigPct: { color: colors.white, fontSize: 84, fontWeight: "800", letterSpacing: -3, lineHeight: 92, marginTop: 4 },
  bigPctLabel: { color: colors.white, fontSize: 22, fontWeight: "600", marginTop: -4 },
  sub: { color: colors.white, opacity: 0.85, fontSize: 13, marginTop: spacing.sm },

  distRow: { flexDirection: "row", padding: spacing.md, gap: 8, justifyContent: "space-between" },
  distChip: { flex: 1, padding: spacing.sm, borderRadius: radius.md, alignItems: "center" },
  distNum: { fontSize: 26, fontWeight: "800", marginTop: 4 },
  distLbl: { fontSize: 11, color: colors.muted, marginTop: 2, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },

  avgRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.border },
  avgLbl: { color: colors.muted, fontSize: 13 },
  avgNum: { color: colors.headers, fontSize: 22, fontWeight: "800" },
  avgOf: { fontSize: 14, color: colors.muted, fontWeight: "400" },

  flaggedBox: { padding: spacing.md },
  flaggedH: { color: colors.muted, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 },
  flagRow: { flexDirection: "row", alignItems: "center", paddingVertical: 4 },
  flagDot: { color: colors.warningAmber, fontWeight: "900", marginRight: 6 },
  flagName: { flex: 1, color: colors.headers, fontSize: 14, fontWeight: "600", textTransform: "capitalize" },
  flagCount: { color: colors.muted, fontSize: 12, fontWeight: "700" },

  foot: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 6 },
  footText: { color: colors.muted, fontSize: 10 },
  cta: { color: colors.primary, fontWeight: "800", fontSize: 14, textAlign: "center", paddingBottom: spacing.md, letterSpacing: 0.3 },

  tip: { color: colors.muted, textAlign: "center", fontSize: 13, marginTop: spacing.md, lineHeight: 20 },
});
