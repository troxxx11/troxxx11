import React from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ShieldCheck, Sparkles, BookOpen } from "lucide-react-native";

import { Button } from "@/src/components/Button";
import { colors, spacing } from "@/src/theme";

const ILLUSTRATION = "https://static.prod-images.emergentagent.com/jobs/5bde19a9-9ed9-464a-888f-579069a0f2c6/images/b1ac400bd4ddd4f07a41753540676562f1e02a80490a49d7a5e5a3548ad5c52b.png";

export default function Welcome() {
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.c}>
        <Image source={{ uri: ILLUSTRATION }} style={styles.img} resizeMode="contain" />
        <Text style={styles.h1}>Know what's inside in 3 seconds.</Text>
        <Text style={styles.sub}>SproutScan checks every product against EU, FDA & REACH safety rules — built for your child.</Text>

        <View style={styles.row}><ShieldCheck color={colors.primary} size={20} /><Text style={styles.bullet}>Hazard detection grounded in regulation</Text></View>
        <View style={styles.row}><Sparkles color={colors.primary} size={20} /><Text style={styles.bullet}>Child-specific allergen alerts</Text></View>
        <View style={styles.row}><BookOpen color={colors.primary} size={20} /><Text style={styles.bullet}>Every score cites its source</Text></View>

        <View style={{ flex: 1 }} />
        <Button title="Get Started" onPress={() => router.push("/onboarding/add-child")} testID="welcome-continue-button" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, padding: spacing.lg },
  img: { width: "100%", height: 220, marginTop: spacing.md, marginBottom: spacing.lg },
  h1: { fontSize: 26, fontWeight: "700", color: colors.headers, textAlign: "center", marginBottom: spacing.sm },
  sub: { textAlign: "center", color: colors.muted, marginBottom: spacing.xl, fontSize: 15, lineHeight: 22 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.md },
  bullet: { color: colors.body, fontSize: 15, flex: 1 },
});
