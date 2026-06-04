/**
 * Local "History" tab — shows scans saved client-side via @/src/localNursery.
 * Does NOT replace the existing server-side Nursery tab (which only shows scans
 * the user explicitly tapped "Save" on).
 */
import React, { useCallback, useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { History as HistoryIcon, Trash2 } from "lucide-react-native";

import { Card } from "@/src/components/Card";
import { colors, radius, spacing } from "@/src/theme";
import { clearLocalScans, getLocalScans, getScanCount, FREE_LOCAL_LIMIT, isUnlocked, type LocalScan } from "@/src/localNursery";

function bandColor(c: LocalScan["color"]) {
  if (c === "green") return colors.safeGreen;
  if (c === "amber") return colors.warningAmber;
  if (c === "crimson") return colors.dangerCrimson;
  return colors.muted;
}

export default function HistoryTab() {
  const [items, setItems] = useState<LocalScan[]>([]);
  const [count, setCount] = useState(0);
  const [unlocked, setUnlockedState] = useState(false);

  const load = useCallback(async () => {
    setItems(await getLocalScans());
    setCount(await getScanCount());
    setUnlockedState(await isUnlocked());
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const clearAll = () => {
    Alert.alert("Clear local history?", "This only clears the on-device list. Saved scans in your Nursery are not affected.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: async () => { await clearLocalScans(); await load(); } },
    ]);
  };

  const pct = unlocked ? 100 : Math.min(100, (count / FREE_LOCAL_LIMIT) * 100);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h1}>History</Text>
          <Text style={styles.sub}>Everything you've scanned on this device</Text>
        </View>
        {items.length > 0 && (
          <TouchableOpacity onPress={clearAll} testID="clear-history" style={styles.clearBtn}>
            <Trash2 color={colors.muted} size={18} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.usageCard}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <Text style={styles.usageLabel}>{unlocked ? "Premium" : "Free scans used"}</Text>
          <Text style={styles.usageNum} testID="local-scan-count">{unlocked ? "Unlimited" : `${count} / ${FREE_LOCAL_LIMIT}`}</Text>
        </View>
        <View style={styles.barBg}><View style={[styles.barFg, { width: `${pct}%`, backgroundColor: unlocked ? colors.safeGreen : colors.primary }]} /></View>
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <HistoryIcon color={colors.primary} size={56} />
          <Text style={styles.emptyH}>No scans yet</Text>
          <Text style={styles.emptySub}>Every product you scan is logged here automatically.</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm, paddingTop: 0 }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <Card testID={`history-item-${item.id}`}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                <View style={[styles.scorePill, { backgroundColor: bandColor(item.color) + "22", borderColor: bandColor(item.color) }]}>
                  <Text style={[styles.scoreText, { color: bandColor(item.color) }]}>{item.score === -1 ? "—" : item.score}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={1}>{item.productName}</Text>
                  <Text style={styles.kind}>{item.verdict} • {new Date(item.date).toLocaleDateString()}</Text>
                </View>
              </View>
            </Card>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.lg, paddingBottom: spacing.sm, flexDirection: "row", alignItems: "flex-end" },
  h1: { fontSize: 26, fontWeight: "700", color: colors.headers },
  sub: { color: colors.muted, marginTop: 4 },
  clearBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  usageCard: { backgroundColor: colors.white, marginHorizontal: spacing.lg, marginBottom: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  usageLabel: { color: colors.muted, fontSize: 12, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  usageNum: { color: colors.headers, fontWeight: "800", fontSize: 16 },
  barBg: { height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 8, overflow: "hidden" },
  barFg: { height: 6, borderRadius: 3 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  emptyH: { fontSize: 18, fontWeight: "700", color: colors.headers, marginTop: spacing.md },
  emptySub: { color: colors.muted, marginTop: 4, textAlign: "center" },
  scorePill: { width: 52, height: 52, borderRadius: radius.full, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  scoreText: { fontWeight: "700", fontSize: 18 },
  name: { fontWeight: "600", fontSize: 15, color: colors.headers },
  kind: { color: colors.muted, fontSize: 13, marginTop: 2 },
});
