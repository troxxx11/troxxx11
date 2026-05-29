import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";

import { Card } from "@/src/components/Card";
import { colors, radius, spacing } from "@/src/theme";

const RULES = [
  { label: "Banned ingredient", points: "−25", color: colors.dangerCrimson },
  { label: "Restricted ingredient", points: "−15", color: colors.warningAmber },
  { label: "Warning ingredient", points: "−10", color: colors.warningAmber },
  { label: "Allergen match to your child", points: "−20", color: colors.dangerCrimson },
];

const BANDS = [
  { label: "Safe (70–100)", color: colors.safeGreen, text: "Cleared against our database — no major concerns." },
  { label: "Some concerns (40–69)", color: colors.warningAmber, text: "Contains items that may warrant attention." },
  { label: "Not recommended (0–39)", color: colors.dangerCrimson, text: "Multiple concerns — consider a swap." },
  { label: "Incomplete (—)", color: colors.muted, text: "Couldn't read the label clearly. Retake the photo." },
];

export default function HowWeScore() {
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.bar}><TouchableOpacity onPress={() => router.back()} testID="hws-back"><ArrowLeft color={colors.headers} size={22} /></TouchableOpacity><Text style={styles.title}>How we score</Text><View style={{ width: 22 }} /></View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <Text style={styles.h1}>Start at 100. Deduct for hazards.</Text>
        <Text style={styles.sub}>The score is fully deterministic — same ingredients always produce the same score.</Text>
        <Card style={{ marginBottom: spacing.lg }}>
          {RULES.map((r, i) => (
            <View key={i} style={styles.row}>
              <Text style={styles.lbl}>{r.label}</Text>
              <View style={[styles.pts, { backgroundColor: r.color + "22" }]}><Text style={[styles.ptsT, { color: r.color }]}>{r.points}</Text></View>
            </View>
          ))}
        </Card>
        <Text style={styles.h2}>Color bands</Text>
        {BANDS.map((b, i) => (
          <Card key={i} style={{ marginBottom: spacing.sm, borderLeftWidth: 4, borderLeftColor: b.color }}>
            <Text style={{ fontWeight: "700", color: b.color }}>{b.label}</Text>
            <Text style={{ color: colors.body, marginTop: 4 }}>{b.text}</Text>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, justifyContent: "space-between" },
  title: { fontSize: 16, fontWeight: "600", color: colors.headers },
  h1: { fontSize: 26, fontWeight: "700", color: colors.headers, marginBottom: spacing.xs },
  h2: { fontSize: 18, fontWeight: "700", color: colors.headers, marginBottom: spacing.sm },
  sub: { color: colors.muted, marginBottom: spacing.lg, lineHeight: 22 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: spacing.sm },
  lbl: { color: colors.body, fontSize: 15 },
  pts: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.full },
  ptsT: { fontWeight: "700" },
});
