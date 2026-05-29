import React from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ChevronRight, Crown, ShieldCheck, FileText, LogOut, Settings as SettingsIcon } from "lucide-react-native";

import { useAuth } from "@/src/auth";
import { Card } from "@/src/components/Card";
import { colors, spacing } from "@/src/theme";

function Row({ icon, label, onPress, testID }: { icon: React.ReactNode; label: string; onPress: () => void; testID?: string }) {
  return (
    <TouchableOpacity onPress={onPress} testID={testID} style={styles.row}>
      <View style={styles.rowIcon}>{icon}</View>
      <Text style={styles.rowLabel}>{label}</Text>
      <ChevronRight color={colors.muted} size={18} />
    </TouchableOpacity>
  );
}

export default function MoreTab() {
  const { user, logout } = useAuth();
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <Text style={styles.h1}>More</Text>
        <Card style={{ marginTop: spacing.md, padding: 0 }}>
          <Row icon={<Crown color={colors.primary} size={20} />} label="Subscription & Plans" onPress={() => router.push("/subscription")} testID="more-subscription" />
          <View style={styles.sep} />
          <Row icon={<ShieldCheck color={colors.primary} size={20} />} label="How We Score" onPress={() => router.push("/info/how-we-score")} testID="more-score" />
          <View style={styles.sep} />
          <Row icon={<FileText color={colors.primary} size={20} />} label="How It Works" onPress={() => router.push("/info/how-it-works")} testID="more-how" />
          <View style={styles.sep} />
          <Row icon={<FileText color={colors.primary} size={20} />} label="FAQ" onPress={() => router.push("/info/faq")} testID="more-faq" />
        </Card>

        {user?.role === "admin" && (
          <Card style={{ marginTop: spacing.md, padding: 0 }}>
            <Row icon={<SettingsIcon color={colors.primary} size={20} />} label="Admin Panel" onPress={() => router.push("/admin")} testID="more-admin" />
          </Card>
        )}

        <Card style={{ marginTop: spacing.md, padding: 0 }}>
          <Row
            icon={<LogOut color={colors.dangerCrimson} size={20} />}
            label="Sign Out"
            onPress={async () => { await logout(); router.replace("/auth/login"); }}
            testID="more-logout"
          />
        </Card>

        <Text style={styles.foot}>SproutScan v1.0 • Made for parents who care.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 26, fontWeight: "700", color: colors.headers },
  row: { flexDirection: "row", alignItems: "center", padding: spacing.md, gap: spacing.md },
  rowIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center" },
  rowLabel: { flex: 1, color: colors.headers, fontSize: 15, fontWeight: "500" },
  sep: { height: 1, backgroundColor: colors.border, marginLeft: spacing.md + 36 + spacing.md },
  foot: { color: colors.muted, fontSize: 12, textAlign: "center", marginTop: spacing.xl },
});
