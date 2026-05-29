import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, Camera, Cpu, ShieldCheck, FileSearch } from "lucide-react-native";

import { Card } from "@/src/components/Card";
import { colors, spacing } from "@/src/theme";

const STEPS = [
  { icon: Camera, title: "1. Snap the label", text: "Point your camera at any product label and capture a photo. SproutScan supports food, cosmetics, cleaning and textile labels." },
  { icon: Cpu, title: "2. AI extracts the text", text: "Gemini 2.5 Flash vision reads the ingredients — its only job is OCR. It never decides what's safe." },
  { icon: ShieldCheck, title: "3. Deterministic safety check", text: "Each ingredient is matched against our hardcoded hazard database grounded in EU, FDA & REACH regulations." },
  { icon: FileSearch, title: "4. Personalized result", text: "Your child's allergies cross-reference the ingredients. You see one number, one band, and every flagged ingredient with its source citation." },
];

export default function HowItWorks() {
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.bar}><TouchableOpacity onPress={() => router.back()} testID="hiw-back"><ArrowLeft color={colors.headers} size={22} /></TouchableOpacity><Text style={styles.title}>How it works</Text><View style={{ width: 22 }} /></View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <Text style={styles.h1}>Grounded, not guessed.</Text>
        <Text style={styles.sub}>SproutScan never asks AI "is this safe?" — we use AI only for OCR and rely on regulation-grounded logic for the answer.</Text>
        {STEPS.map((s, i) => (
          <Card key={i} style={{ marginBottom: spacing.md, flexDirection: "row", gap: spacing.md }}>
            <View style={styles.iconWrap}><s.icon color={colors.primary} size={22} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stepTitle}>{s.title}</Text>
              <Text style={styles.stepText}>{s.text}</Text>
            </View>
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
  sub: { color: colors.muted, marginBottom: spacing.lg, lineHeight: 22 },
  iconWrap: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center" },
  stepTitle: { fontWeight: "700", color: colors.headers, fontSize: 15 },
  stepText: { color: colors.body, marginTop: 4, lineHeight: 20, fontSize: 14 },
});
