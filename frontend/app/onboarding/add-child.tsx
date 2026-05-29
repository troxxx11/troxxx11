import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { useAuth, authedFetch } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { colors, radius, spacing } from "@/src/theme";

const ALLERGENS = ["dairy", "egg", "tree-nut", "peanut", "soy", "wheat", "gluten", "fish", "shellfish", "sesame"];

export default function AddChild() {
  const router = useRouter();
  const { token, markOnboarded } = useAuth();
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");  // YYYY-MM-DD
  const [allergies, setAllergies] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggle = (a: string) => setAllergies(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]);

  const save = async () => {
    if (!name.trim()) { setErr("Please enter a name"); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) { setErr("DOB format: YYYY-MM-DD"); return; }
    setErr(null); setLoading(true);
    try {
      await authedFetch(token!, "/api/children", {
        method: "POST",
        body: JSON.stringify({ name, dateOfBirth: dob, allergies, skinConditions: [], respiratoryConditions: [] }),
      });
      router.push("/onboarding/permissions");
    } catch (e: any) {
      setErr(e.message);
    } finally { setLoading(false); }
  };

  const skip = async () => {
    await markOnboarded();
    router.replace("/tabs/scan");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={styles.c}>
        <Text style={styles.h1}>Tell us about your little one</Text>
        <Text style={styles.sub}>We'll personalize safety alerts based on their allergies.</Text>

        <Input label="Child's name" placeholder="Emma" value={name} onChangeText={setName} testID="child-name-input" />
        <Input label="Date of birth (YYYY-MM-DD)" placeholder="2020-05-14" value={dob} onChangeText={setDob} testID="child-dob-input" />

        <Text style={styles.section}>Known allergies (optional)</Text>
        <View style={styles.chips}>
          {ALLERGENS.map(a => {
            const active = allergies.includes(a);
            return (
              <TouchableOpacity
                key={a}
                onPress={() => toggle(a)}
                testID={`allergy-chip-${a}`}
                style={[styles.chip, active && styles.chipOn]}
              >
                <Text style={[styles.chipText, active && styles.chipTextOn]}>{a}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {err && <Text style={styles.err}>{err}</Text>}
        <Button title="Continue" onPress={save} loading={loading} testID="child-save-button" />
        <TouchableOpacity onPress={skip} style={{ marginTop: spacing.md }} testID="onboarding-skip-button">
          <Text style={{ color: colors.muted, textAlign: "center" }}>Skip for now</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { padding: spacing.lg },
  h1: { fontSize: 24, fontWeight: "700", color: colors.headers, marginBottom: spacing.xs },
  sub: { color: colors.muted, marginBottom: spacing.lg },
  section: { fontWeight: "600", color: colors.headers, marginBottom: spacing.sm, marginTop: spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.lg },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.body, fontSize: 13, textTransform: "capitalize" },
  chipTextOn: { color: colors.white, fontWeight: "600" },
  err: { color: colors.dangerCrimson, marginBottom: spacing.md, textAlign: "center" },
});
