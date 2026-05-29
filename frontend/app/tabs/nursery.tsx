import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { FolderHeart, ChevronRight } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Card } from "@/src/components/Card";
import { colors, radius, spacing } from "@/src/theme";

function bandColor(c: string) {
  if (c === "green") return colors.safeGreen;
  if (c === "amber") return colors.warningAmber;
  if (c === "crimson") return colors.dangerCrimson;
  return colors.muted;
}

export default function NurseryTab() {
  const { token } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const list = await authedFetch(token!, "/api/scans?saved_only=true");
      setItems(list);
    } catch {}
    setLoading(false);
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.h1}>Nursery</Text>
        <Text style={styles.sub}>Your saved scans</Text>
      </View>
      {loading ? (
        <View style={styles.empty}><ActivityIndicator color={colors.primary} /></View>
      ) : items.length === 0 ? (
        <View style={styles.empty}>
          <FolderHeart color={colors.primary} size={64} />
          <Text style={styles.emptyH}>Nothing saved yet</Text>
          <Text style={styles.emptySub}>Save scans from the result screen to track them here.</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <TouchableOpacity testID={`nursery-item-${item.id}`} onPress={() => router.push(`/scan-result/${item.id}`)}>
              <Card>
                <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
                  <View style={[styles.scorePill, { backgroundColor: bandColor(item.color) + "22", borderColor: bandColor(item.color) }]}>
                    <Text style={[styles.scoreText, { color: bandColor(item.color) }]}>{item.score === -1 ? "—" : item.score}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name} numberOfLines={1}>{item.productName}</Text>
                    <Text style={styles.kind}>{item.productType} • {item.bandLabel}</Text>
                  </View>
                  <ChevronRight color={colors.muted} size={20} />
                </View>
              </Card>
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  h1: { fontSize: 26, fontWeight: "700", color: colors.headers },
  sub: { color: colors.muted, marginTop: 4 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  emptyH: { fontSize: 18, fontWeight: "700", color: colors.headers, marginTop: spacing.md },
  emptySub: { color: colors.muted, marginTop: 4, textAlign: "center" },
  scorePill: { width: 52, height: 52, borderRadius: radius.full, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  scoreText: { fontWeight: "700", fontSize: 18 },
  name: { fontWeight: "600", fontSize: 15, color: colors.headers },
  kind: { color: colors.muted, fontSize: 13, marginTop: 2, textTransform: "capitalize" },
});
