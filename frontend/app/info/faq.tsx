import React from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";

import { Card } from "@/src/components/Card";
import { colors, spacing } from "@/src/theme";

const FAQS = [
  { q: "Is SproutScan a medical app?", a: "No. SproutScan provides regulation-based safety information. Always consult a pediatrician for medical decisions." },
  { q: "Where do your scores come from?", a: "Our hazard database is built from EU Cosmetics Regulation (EC 1223/2009), FDA Food Additives, REACH SVHC list, and pediatric nutrition guidelines." },
  { q: "Why deterministic instead of AI judgment?", a: "AI can hallucinate. A deterministic engine guarantees that the same ingredients always produce the same score — no surprises." },
  { q: "Does the photo get stored?", a: "No. Photos are sent for OCR and immediately discarded. Only the extracted text is saved with your scan." },
  { q: "How many scans do I get free?", a: "15 scans per month on the free plan. Premium is unlimited." },
  { q: "Does it work offline?", a: "OCR requires an internet connection, but barcode-found products can be looked up via cached data when added in future." },
];

export default function FAQ() {
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.bar}><TouchableOpacity onPress={() => router.back()} testID="faq-back"><ArrowLeft color={colors.headers} size={22} /></TouchableOpacity><Text style={styles.title}>FAQ</Text><View style={{ width: 22 }} /></View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        {FAQS.map((f, i) => (
          <Card key={i} style={{ marginBottom: spacing.sm }}>
            <Text style={styles.q}>{f.q}</Text>
            <Text style={styles.a}>{f.a}</Text>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, justifyContent: "space-between" },
  title: { fontSize: 16, fontWeight: "600", color: colors.headers },
  q: { fontWeight: "700", color: colors.headers, fontSize: 15 },
  a: { color: colors.body, marginTop: 6, lineHeight: 22 },
});
