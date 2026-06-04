import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, ShieldCheck, AlertTriangle, Ban, Sparkles, BookmarkPlus, BookmarkCheck } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Card } from "@/src/components/Card";
import { Button } from "@/src/components/Button";
import { colors, radius, spacing } from "@/src/theme";

function bandColor(c: string) {
  if (c === "green") return colors.safeGreen;
  if (c === "amber") return colors.warningAmber;
  if (c === "crimson") return colors.dangerCrimson;
  return colors.muted;
}

function severityIcon(s: string, size = 18) {
  if (s === "banned") return <Ban color={colors.dangerCrimson} size={size} />;
  if (s === "restricted") return <AlertTriangle color={colors.warningAmber} size={size} />;
  if (s === "allergen") return <AlertTriangle color={colors.dangerCrimson} size={size} />;
  return <AlertTriangle color={colors.warningAmber} size={size} />;
}

export default function ScanResult() {
  const { scanId } = useLocalSearchParams<{ scanId: string }>();
  const { token } = useAuth();
  const router = useRouter();
  const [scan, setScan] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await authedFetch(token!, `/api/scans/${scanId}`);
        setScan(s);
      } catch {}
    })();
  }, [scanId, token]);

  if (!scan) return <View style={styles.loading}><ActivityIndicator color={colors.primary} size="large" /></View>;

  const bc = bandColor(scan.color);
  const isIncomplete = scan.score === -1;

  const save = async () => {
    setSaving(true);
    try {
      await authedFetch(token!, "/api/scans/save", { method: "POST", body: JSON.stringify({ scanId: scan.id }) });
      setScan({ ...scan, saved: true });
    } catch {}
    setSaving(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} testID="back-button" style={styles.iconBtn}><ArrowLeft color={colors.headers} size={22} /></TouchableOpacity>
        <Text style={styles.topTitle} numberOfLines={1}>Scan Result</Text>
        <TouchableOpacity onPress={save} disabled={scan.saved || saving} testID="save-scan-button" style={styles.iconBtn}>
          {scan.saved ? <BookmarkCheck color={colors.primary} size={22} /> : <BookmarkPlus color={colors.headers} size={22} />}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <View style={styles.scoreWrap}>
          <View style={[styles.scoreCircle, { borderColor: bc }]}>
            <Text style={[styles.scoreNum, { color: bc }]}>{isIncomplete ? "—" : scan.score}</Text>
            <Text style={styles.scoreLabel}>{isIncomplete ? "Incomplete" : "/ 100"}</Text>
          </View>
          <Text style={[styles.band, { color: bc }]} testID="band-label">{scan.bandLabel}</Text>
        </View>

        <Card style={{ marginBottom: spacing.md }}>
          <Text style={styles.pname}>{scan.productName}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.ptype}>{scan.productType}</Text>
            {scan.sourceLabel && <View style={styles.srcBadge}><Text style={styles.srcText}>via {scan.sourceLabel}</Text></View>}
            {scan.modeUsed && scan.modeUsed !== "child" && (
              <View style={[styles.srcBadge, { backgroundColor: colors.amberDim }]}>
                <Text style={[styles.srcText, { color: colors.warningAmber }]}>
                  {scan.modeUsed === "pregnancy" ? "pregnancy mode" : scan.modeUsed === "infant" ? "infant strict" : "toddler strict"}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.hook} testID="hook-line">{scan.hookLine}</Text>
        </Card>

        {scan.ocrConfidence === "low" && (
          <Card style={{ backgroundColor: colors.amberDim, marginBottom: spacing.md }}>
            <Text style={{ color: colors.headers, fontWeight: "600" }}>Low OCR confidence</Text>
            <Text style={{ color: colors.body, marginTop: 4 }}>The label was hard to read. Retake the photo with better lighting for a more accurate result.</Text>
          </Card>
        )}

        {scan.allergenAlerts?.length > 0 && (
          <Card style={{ backgroundColor: colors.crimsonDim, marginBottom: spacing.md, borderLeftWidth: 4, borderLeftColor: colors.dangerCrimson }}>
            <View style={styles.cardHead}><AlertTriangle color={colors.dangerCrimson} size={18} /><Text style={styles.cardHeadText}>Allergen alert</Text></View>
            {scan.allergenAlerts.map((a: any, i: number) => (
              <Text key={i} style={styles.allergenItem}>• Contains <Text style={{ fontWeight: "700" }}>{a.matched_derivative}</Text> — {a.allergy} allergen</Text>
            ))}
          </Card>
        )}

        {scan.flaggedIngredients?.length > 0 && (
          <>
            <Text style={styles.h2}>Flagged ingredients ({scan.flaggedIngredients.length})</Text>
            {scan.flaggedIngredients.map((f: any) => (
              <Card key={f.id} style={{ marginBottom: spacing.sm }}>
                <View style={styles.cardHead}>{severityIcon(f.severity)}<Text style={[styles.ingName]}>{f.name}</Text>
                  <View style={[styles.sevPill, { backgroundColor: f.severity === "banned" ? colors.crimsonDim : colors.amberDim }]}>
                    <Text style={[styles.sevText, { color: f.severity === "banned" ? colors.dangerCrimson : colors.warningAmber }]}>{f.severity}</Text>
                  </View>
                </View>
                <Text style={styles.reason}>{f.reason}</Text>
                <Text style={styles.reg}>📖 {f.regulation}</Text>
              </Card>
            ))}
          </>
        )}

        {scan.swapSuggestions?.length > 0 && (
          <>
            <Text style={styles.h2}>Safer swaps</Text>
            {scan.swapSuggestions.map((s: any, i: number) => (
              <Card key={i} style={{ marginBottom: spacing.sm, flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                <Sparkles color={colors.primary} size={18} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.swapName}>{s.name}</Text>
                  <Text style={styles.swapKind}>Instead of {s.replaces}</Text>
                </View>
              </Card>
            ))}
          </>
        )}

        {scan.flaggedIngredients?.length === 0 && !isIncomplete && (
          <Card style={{ alignItems: "center", padding: spacing.lg, backgroundColor: colors.greenDim }}>
            <ShieldCheck color={colors.safeGreen} size={42} />
            <Text style={{ fontWeight: "700", color: colors.headers, marginTop: spacing.sm, fontSize: 16 }}>No hazards detected</Text>
            <Text style={{ color: colors.body, marginTop: 4, textAlign: "center" }}>None of the ingredients matched our hazard database.</Text>
          </Card>
        )}

        {scan.ingredientsText ? (
          <>
            <Text style={styles.h2}>Full ingredient list</Text>
            <Card><Text style={styles.full}>{scan.ingredientsText}</Text></Card>
          </>
        ) : null}

        {/* Show OFF contribute CTA if barcode scan failed (no ingredients found) */}
        {scan.barcode && (!scan.ingredientsText || scan.score === -1) && (
          <Card style={{ marginTop: spacing.md, backgroundColor: colors.primaryDim, borderLeftWidth: 4, borderLeftColor: colors.primary }}>
            <View style={styles.cardHead}>
              <Sparkles color={colors.primary} size={18} />
              <Text style={styles.cardHeadText}>Help build the database</Text>
            </View>
            <Text style={{ color: colors.body, marginTop: 4, lineHeight: 20 }}>
              This product wasn't in any open database. Add it to Open Food Facts so every parent worldwide can scan it instantly.
            </Text>
            <Button
              title="Contribute to Open Food Facts"
              onPress={() => router.push({ pathname: "/off-contribute/[scanId]", params: { scanId: scan.id } })}
              variant="secondary"
              testID="off-contribute-cta"
              style={{ marginTop: spacing.sm }}
            />
          </Card>
        )}

        {!scan.saved && (
          <Button title="Save to Nursery" onPress={save} loading={saving} testID="save-nursery-button" style={{ marginTop: spacing.lg }} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  topbar: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  topTitle: { flex: 1, fontSize: 16, fontWeight: "600", color: colors.headers, textAlign: "center" },
  scoreWrap: { alignItems: "center", marginBottom: spacing.lg },
  scoreCircle: { width: 160, height: 160, borderRadius: 80, borderWidth: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.white },
  scoreNum: { fontSize: 56, fontWeight: "700" },
  scoreLabel: { fontSize: 12, color: colors.muted, marginTop: -4 },
  band: { fontSize: 18, fontWeight: "700", marginTop: spacing.md },
  pname: { fontSize: 18, fontWeight: "700", color: colors.headers },
  metaRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6, marginTop: 4 },
  ptype: { color: colors.muted, textTransform: "capitalize" },
  srcBadge: { backgroundColor: colors.primaryDim, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  srcText: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  hook: { color: colors.body, marginTop: spacing.sm, fontSize: 15, lineHeight: 22 },
  cardHead: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.xs },
  cardHeadText: { fontWeight: "700", color: colors.headers, fontSize: 15 },
  h2: { fontSize: 18, fontWeight: "700", color: colors.headers, marginTop: spacing.md, marginBottom: spacing.sm },
  ingName: { flex: 1, fontWeight: "600", color: colors.headers, textTransform: "capitalize" },
  sevPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full },
  sevText: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  reason: { color: colors.body, marginTop: 4, fontSize: 14, lineHeight: 20 },
  reg: { color: colors.muted, marginTop: 6, fontSize: 12, fontStyle: "italic" },
  swapName: { fontWeight: "600", color: colors.headers },
  swapKind: { color: colors.muted, fontSize: 12, marginTop: 2 },
  full: { color: colors.body, fontSize: 13, lineHeight: 20 },
  allergenItem: { color: colors.body, marginTop: 4, fontSize: 14 },
});
