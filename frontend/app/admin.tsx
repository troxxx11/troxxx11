import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, Users, ScanLine, Baby, Crown } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Card } from "@/src/components/Card";
import { colors, radius, spacing } from "@/src/theme";

export default function Admin() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [s, u] = await Promise.all([
        authedFetch(token!, "/api/admin/stats"),
        authedFetch(token!, "/api/admin/users"),
      ]);
      setStats(s); setUsers(u);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  if (user?.role !== "admin") {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
        <View style={{ padding: spacing.lg }}><Text>Admin only.</Text></View>
      </SafeAreaView>
    );
  }

  const toggle = async (uid: string, currentPlan: string) => {
    try {
      if (currentPlan?.startsWith("premium")) {
        await authedFetch(token!, `/api/admin/users/${uid}/revoke-premium`, { method: "POST" });
      } else {
        await authedFetch(token!, `/api/admin/users/${uid}/grant-premium?plan=premium_monthly`, { method: "POST" });
      }
      await load();
    } catch (e) { console.error(e); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} testID="admin-back"><ArrowLeft color={colors.headers} size={22} /></TouchableOpacity>
        <Text style={styles.topTitle}>Admin Panel</Text>
        <View style={styles.iconBtn} />
      </View>
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
          <View style={styles.grid}>
            <Card style={styles.statCard}><Users color={colors.primary} size={20} /><Text style={styles.statNum}>{stats?.totalUsers}</Text><Text style={styles.statLbl}>Users</Text></Card>
            <Card style={styles.statCard}><ScanLine color={colors.primary} size={20} /><Text style={styles.statNum}>{stats?.totalScans}</Text><Text style={styles.statLbl}>Scans</Text></Card>
            <Card style={styles.statCard}><Baby color={colors.primary} size={20} /><Text style={styles.statNum}>{stats?.totalChildren}</Text><Text style={styles.statLbl}>Children</Text></Card>
            <Card style={styles.statCard}><Crown color={colors.warningAmber} size={20} /><Text style={styles.statNum}>{stats?.premiumSubscribers}</Text><Text style={styles.statLbl}>Premium</Text></Card>
          </View>
          <Text style={styles.h2}>Users</Text>
          {users.map(u => (
            <Card key={u.id} style={{ marginBottom: spacing.sm }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.uname}>{u.name}{u.role === "admin" ? " 👑" : ""}</Text>
                  <Text style={styles.uemail}>{u.email}</Text>
                  <Text style={styles.umeta}>{u.scanCount} scans • {u.childrenCount} children • {u.subscription?.plan?.replace("_", " ")}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => toggle(u.id, u.subscription?.plan)}
                  testID={`admin-toggle-${u.id}`}
                  style={[styles.toggleBtn, u.subscription?.plan?.startsWith("premium") && { backgroundColor: colors.amberDim }]}
                >
                  <Text style={[styles.toggleText, u.subscription?.plan?.startsWith("premium") && { color: colors.warningAmber }]}>
                    {u.subscription?.plan?.startsWith("premium") ? "Revoke" : "Grant"}
                  </Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topbar: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  topTitle: { flex: 1, fontSize: 16, fontWeight: "600", color: colors.headers, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginBottom: spacing.lg },
  statCard: { width: "47%", alignItems: "flex-start" },
  statNum: { fontSize: 28, fontWeight: "700", color: colors.headers, marginTop: spacing.xs },
  statLbl: { color: colors.muted, fontSize: 12 },
  h2: { fontSize: 18, fontWeight: "700", color: colors.headers, marginBottom: spacing.sm },
  uname: { fontWeight: "700", color: colors.headers },
  uemail: { color: colors.muted, fontSize: 13, marginTop: 2 },
  umeta: { color: colors.body, fontSize: 12, marginTop: 4 },
  toggleBtn: { paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.primaryDim, borderRadius: radius.full },
  toggleText: { color: colors.primary, fontWeight: "700", fontSize: 13 },
});
