import React, { useState, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import { Plus, Pencil, FileText } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Card } from "@/src/components/Card";
import { Button } from "@/src/components/Button";
import { colors, spacing } from "@/src/theme";

export default function ProfileTab() {
  const { token, user, subscription } = useAuth();
  const router = useRouter();
  const [children, setChildren] = useState<any[]>([]);

  const load = useCallback(async () => {
    try {
      const list = await authedFetch(token!, "/api/children");
      setChildren(list);
    } catch {}
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.h1}>Family</Text>
        <Text style={styles.sub}>{user?.email} • {subscription?.plan?.replace("_", " ") || "free"}</Text>
      </View>
      <FlatList
        data={children}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
        ListEmptyComponent={<Text style={{ color: colors.muted, textAlign: "center", marginTop: spacing.xl }}>No children added yet.</Text>}
        renderItem={({ item }) => (
          <Card>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cname}>{item.name}{item.isPregnancy ? "  (pregnancy)" : ""}</Text>
                <Text style={styles.cdob}>{item.isPregnancy ? `Due ${item.dateOfBirth}` : `Born ${item.dateOfBirth}`}</Text>
                {item.allergies?.length > 0 && (
                  <Text style={styles.calle}>Allergies: {item.allergies.join(", ")}</Text>
                )}
              </View>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity
                  onPress={() => router.push({ pathname: "/pediatrician-export/[childId]", params: { childId: item.id } })}
                  testID={`export-child-${item.id}`}
                  style={styles.editBtn}
                >
                  <FileText color={colors.primary} size={18} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.push({ pathname: "/edit-child", params: { id: item.id } })}
                  testID={`edit-child-${item.id}`}
                  style={styles.editBtn}
                >
                  <Pencil color={colors.primary} size={18} />
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        )}
      />
      <View style={{ padding: spacing.lg }}>
        <Button title="+ Add Child" onPress={() => router.push("/edit-child")} testID="add-child-button" />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.lg, paddingBottom: spacing.sm },
  h1: { fontSize: 26, fontWeight: "700", color: colors.headers },
  sub: { color: colors.muted, marginTop: 4, textTransform: "capitalize" },
  cname: { fontWeight: "700", fontSize: 16, color: colors.headers },
  cdob: { color: colors.muted, marginTop: 2 },
  calle: { color: colors.body, marginTop: 4, fontSize: 13 },
  editBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center" },
});
