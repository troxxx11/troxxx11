import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Trash2, Baby } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { colors, radius, spacing } from "@/src/theme";

const ALLERGENS = ["dairy", "egg", "tree-nut", "peanut", "soy", "wheat", "gluten", "fish", "shellfish", "sesame"];

export default function EditChild() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { token } = useAuth();
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [isPregnancy, setIsPregnancy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const c = await authedFetch(token!, `/api/children/${id}`);
        setName(c.name); setDob(c.dateOfBirth); setAllergies(c.allergies || []);
        setIsPregnancy(!!c.isPregnancy);
      } catch {}
    })();
  }, [id, token]);

  const toggle = (a: string) => setAllergies(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]);

  const save = async () => {
    if (!name.trim()) { setErr("Name required"); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) { setErr(isPregnancy ? "Due date format: YYYY-MM-DD" : "DOB format: YYYY-MM-DD"); return; }
    setErr(null); setLoading(true);
    try {
      const payload = JSON.stringify({ name, dateOfBirth: dob, allergies, skinConditions: [], respiratoryConditions: [], isPregnancy });
      if (id) {
        await authedFetch(token!, `/api/children/${id}`, { method: "PUT", body: payload });
      } else {
        await authedFetch(token!, `/api/children`, { method: "POST", body: payload });
      }
      router.back();
    } catch (e: any) { setErr(e.message); }
    finally { setLoading(false); }
  };

  const del = async () => {
    if (!id) return;
    await authedFetch(token!, `/api/children/${id}`, { method: "DELETE" });
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} testID="ec-back" style={styles.iconBtn}><ArrowLeft color={colors.headers} size={22} /></TouchableOpacity>
        <Text style={styles.topTitle}>{id ? "Edit profile" : "Add profile"}</Text>
        {id ? (
          <TouchableOpacity onPress={del} testID="delete-child" style={styles.iconBtn}><Trash2 color={colors.dangerCrimson} size={20} /></TouchableOpacity>
        ) : <View style={styles.iconBtn} />}
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <View style={styles.preg}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm, flex: 1 }}>
            <Baby color={colors.primary} size={18} />
            <View style={{ flex: 1 }}>
              <Text style={styles.pregLbl}>Pregnancy mode</Text>
              <Text style={styles.pregSub}>Strict ruleset: retinol, salicylic acid, high-mercury fish, etc.</Text>
            </View>
          </View>
          <Switch value={isPregnancy} onValueChange={setIsPregnancy} testID="ec-pregnancy-toggle"
                  thumbColor={isPregnancy ? colors.primary : colors.white}
                  trackColor={{ true: colors.primaryDim, false: colors.border }} />
        </View>

        <Input label={isPregnancy ? "Mother's name (or nickname)" : "Child's name"} value={name} onChangeText={setName} testID="ec-name" />
        <Input label={isPregnancy ? "Estimated due date (YYYY-MM-DD)" : "Date of birth (YYYY-MM-DD)"} value={dob} onChangeText={setDob} testID="ec-dob" />
        <Text style={styles.section}>Allergies</Text>
        <View style={styles.chips}>
          {ALLERGENS.map(a => {
            const on = allergies.includes(a);
            return (
              <TouchableOpacity key={a} onPress={() => toggle(a)} testID={`ec-allergy-${a}`} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{a}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        {err && <Text style={{ color: colors.dangerCrimson, marginBottom: spacing.md, textAlign: "center" }}>{err}</Text>}
        <Button title="Save" onPress={save} loading={loading} testID="ec-save" />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topbar: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  topTitle: { flex: 1, fontSize: 16, fontWeight: "600", color: colors.headers, textAlign: "center" },
  section: { fontWeight: "600", color: colors.headers, marginTop: spacing.sm, marginBottom: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.lg },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.body, fontSize: 13, textTransform: "capitalize" },
  chipTextOn: { color: colors.white, fontWeight: "600" },
  preg: { flexDirection: "row", alignItems: "center", padding: spacing.md, backgroundColor: colors.primaryDim, borderRadius: radius.md, marginBottom: spacing.lg, gap: spacing.sm },
  pregLbl: { fontWeight: "700", color: colors.headers, fontSize: 14 },
  pregSub: { color: colors.muted, fontSize: 11, marginTop: 2 },
});
