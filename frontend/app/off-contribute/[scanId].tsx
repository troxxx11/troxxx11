/**
 * "Contribute to OpenFoodFacts" screen — shown when a barcode lookup misses all 5 layers.
 * User can confirm product details and submit back to OFF, growing the community DB.
 */
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Heart, CheckCircle2 } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { colors, spacing } from "@/src/theme";

export default function OffContribute() {
  const { scanId } = useLocalSearchParams<{ scanId: string }>();
  const router = useRouter();
  const { token } = useAuth();
  const [scan, setScan] = useState<any>(null);
  const [productName, setProductName] = useState("");
  const [brand, setBrand] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const s = await authedFetch(token!, `/api/scans/${scanId}`);
        setScan(s);
        setProductName(s.productName === "Unknown product" ? "" : s.productName);
        setIngredients(s.ingredientsText || "");
        setCategory(s.productType === "unknown" ? "" : s.productType);
      } catch {}
    })();
  }, [scanId, token]);

  const submit = async () => {
    if (!productName.trim() || !ingredients.trim()) return;
    setBusy(true);
    try {
      await authedFetch(token!, "/api/off/contribute", {
        method: "POST",
        body: JSON.stringify({ scanId, productName, brand, ingredients, category }),
      });
      setDone(true);
    } catch (e) { console.warn(e); }
    setBusy(false);
  };

  if (done) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={styles.thanks}>
          <CheckCircle2 color={colors.safeGreen} size={72} />
          <Text style={styles.h}>Thank you!</Text>
          <Text style={styles.sub}>You just added a product to the Open Food Facts community database. Every parent scanning this product from now on benefits from your contribution. 🌱</Text>
          <Button title="Done" onPress={() => router.back()} testID="off-done" style={{ marginTop: spacing.lg, width: "100%" }} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.c} keyboardShouldPersistTaps="handled">
          <View style={styles.heroIcon}><Heart color={colors.primary} size={48} /></View>
          <Text style={styles.h1}>Help build a safer world</Text>
          <Text style={styles.sub}>This product wasn't in any public database. Add it to Open Food Facts and every parent worldwide can scan it instantly from now on.</Text>

          {scan?.barcode ? <Text style={styles.code}>Barcode: {scan.barcode}</Text> : null}

          <Input label="Product name" placeholder="e.g. Mustela Stelatopia Cream" value={productName} onChangeText={setProductName} testID="off-name" />
          <Input label="Brand (optional)" placeholder="e.g. Mustela" value={brand} onChangeText={setBrand} testID="off-brand" />
          <Input label="Category (optional)" placeholder="e.g. baby skincare" value={category} onChangeText={setCategory} testID="off-category" />
          <Input
            label="Ingredients list (as printed)"
            placeholder="water, glycerin, butyrospermum parkii..."
            multiline
            numberOfLines={5}
            value={ingredients}
            onChangeText={setIngredients}
            style={{ minHeight: 120, textAlignVertical: "top" }}
            testID="off-ingredients"
          />

          <Button
            title="Contribute to Open Food Facts"
            onPress={submit}
            loading={busy}
            disabled={!productName.trim() || !ingredients.trim()}
            testID="off-submit"
          />
          <Text style={styles.legal}>Submissions become part of the public, free, open OFF database under the Open Database License (ODbL).</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { padding: spacing.lg },
  thanks: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.md },
  heroIcon: { alignSelf: "center", width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  h: { fontSize: 24, fontWeight: "700", color: colors.headers, textAlign: "center" },
  h1: { fontSize: 24, fontWeight: "700", color: colors.headers, textAlign: "center" },
  sub: { color: colors.muted, textAlign: "center", marginTop: spacing.sm, marginBottom: spacing.lg, lineHeight: 22 },
  code: { color: colors.headers, fontWeight: "700", textAlign: "center", marginBottom: spacing.md, backgroundColor: colors.primaryDim, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, alignSelf: "center", overflow: "hidden" },
  legal: { color: colors.muted, fontSize: 11, textAlign: "center", marginTop: spacing.md, lineHeight: 16 },
});
