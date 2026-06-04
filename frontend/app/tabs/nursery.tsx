import React, { useEffect, useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { FolderHeart, ChevronRight, AlertTriangle, Share2 } from "lucide-react-native";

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
  const [recalls, setRecalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [list, recallList] = await Promise.all([
        authedFetch(token!, "/api/scans?saved_only=true"),
        authedFetch(token!, "/api/recalls?refresh=true"),
      ]);
      setItems(list);
      setRecalls(recallList);
    } catch {}
    setLoading(false);
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Match saved scans against recall keywords
  const matchedRecalls = recalls.flatMap((r: any) => {
    const matchedItems = items.filter((s: any) => {
      const hay = (s.productName || "").toLowerCase();
      return (r.keywords || []).some((k: string) => hay.includes((k || "").toLowerCase()));
    });
    return matchedItems.length > 0 ? [{ recall: r, scans: matchedItems }] : [];
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.h1}>Nursery</Text>
          <Text style={styles.sub}>Your saved scans</Text>
        </View>
        {items.length >= 3 && (
          <TouchableOpacity
            onPress={() => router.push("/nursery-audit")}
            testID="nursery-audit-button"
            style={styles.auditBtn}
          >
            <Share2 color={colors.primary} size={16} />
            <Text style={styles.auditText}>Share</Text>
          </TouchableOpacity>
        )}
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
          ListHeaderComponent={
            matchedRecalls.length > 0 ? (
              <View testID="recall-banner-list" style={{ marginBottom: spacing.md }}>
                {matchedRecalls.map(({ recall, scans }: any) => (
                  <Card key={recall.id} style={styles.recallCard} testID={`recall-banner-${recall.id}`}>
                    <View style={styles.recallHead}>
                      <AlertTriangle color={colors.dangerCrimson} size={20} />
                      <Text style={styles.recallTitle}>Recall alert</Text>
                      <View style={[styles.sevBadge, recall.severity === "high" ? { backgroundColor: colors.dangerCrimson } : { backgroundColor: colors.warningAmber }]}>
                        <Text style={styles.sevText}>{recall.severity}</Text>
                      </View>
                    </View>
                    <Text style={styles.recallName}>{recall.productName}</Text>
                    <Text style={styles.recallDesc}>{recall.description}</Text>
                    <Text style={styles.recallMeta}>Source: {recall.source} • {recall.region}</Text>
                    <Text style={styles.recallMatched}>Matches {scans.length} saved scan{scans.length > 1 ? "s" : ""} in your Nursery.</Text>
                  </Card>
                ))}
              </View>
            ) : null
          }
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
  header: { padding: spacing.lg, paddingBottom: spacing.sm, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  h1: { fontSize: 26, fontWeight: "700", color: colors.headers },
  sub: { color: colors.muted, marginTop: 4 },
  auditBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primaryDim, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full },
  auditText: { color: colors.primary, fontWeight: "700", fontSize: 13 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl },
  emptyH: { fontSize: 18, fontWeight: "700", color: colors.headers, marginTop: spacing.md },
  emptySub: { color: colors.muted, marginTop: 4, textAlign: "center" },
  scorePill: { width: 52, height: 52, borderRadius: radius.full, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  scoreText: { fontWeight: "700", fontSize: 18 },
  name: { fontWeight: "600", fontSize: 15, color: colors.headers },
  kind: { color: colors.muted, fontSize: 13, marginTop: 2, textTransform: "capitalize" },
});
