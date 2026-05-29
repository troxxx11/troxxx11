import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ArrowLeft, Check, Crown } from "lucide-react-native";
import * as WebBrowser from "expo-web-browser";

import { useAuth, authedFetch } from "@/src/auth";
import { Card } from "@/src/components/Card";
import { Button } from "@/src/components/Button";
import { colors, radius, spacing } from "@/src/theme";

const SHIELD = "https://static.prod-images.emergentagent.com/jobs/5bde19a9-9ed9-464a-888f-579069a0f2c6/images/935c289342de36e7a92ddaad15323c4e2a70c9ce6e80a10341ed2f1681250de6.png";

export default function Subscription() {
  const router = useRouter();
  const { token, subscription, refresh } = useAuth();
  const [plans, setPlans] = useState<any[]>([]);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await authedFetch(token!, "/api/subscriptions/plans");
        setPlans(list);
      } catch {}
    })();
  }, [token]);

  const startCheckout = async (planId: string) => {
    setBusyPlan(planId);
    try {
      const res = await authedFetch(token!, "/api/checkout/subscription", {
        method: "POST",
        body: JSON.stringify({ plan: planId }),
      });
      const url = res.checkout_url;
      const sid = res.session_id;
      if (Platform.OS === "web") {
        window.location.href = url;
        return;
      }
      await WebBrowser.openBrowserAsync(url);
      // After return, poll status (Stripe webhook would be more robust in prod)
      try {
        const status = await authedFetch(token!, `/api/checkout/status?session_id=${encodeURIComponent(sid)}`);
        if (status.activated) {
          await refresh();
          alert("Premium activated. Welcome aboard!");
        }
      } catch {}
    } catch (e: any) {
      alert(`Checkout failed: ${e.message}`);
    } finally {
      setBusyPlan(null);
    }
  };

  const isPremium = subscription?.plan?.startsWith("premium");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={["top"]}>
      <View style={styles.topbar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} testID="sub-back"><ArrowLeft color={colors.headers} size={22} /></TouchableOpacity>
        <Text style={styles.topTitle}>Premium</Text>
        <View style={styles.iconBtn} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg }}>
        <Image source={{ uri: SHIELD }} style={styles.hero} resizeMode="contain" />
        <Text style={styles.h1}>{isPremium ? "You're on Premium" : "Unlock unlimited scans"}</Text>
        <Text style={styles.sub}>{isPremium ? "Thank you for supporting SproutScan." : "Scan as much as you want, get priority OCR & recall alerts."}</Text>

        {plans.map(p => {
          const isFree = p.id === "free";
          const current = subscription?.plan === p.id;
          return (
            <Card key={p.id} style={[styles.plan, current && { borderColor: colors.primary, borderWidth: 2 }]}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
                <Text style={styles.planName}>{p.name}</Text>
                {current && <View style={styles.tag}><Text style={styles.tagText}>Current</Text></View>}
                {p.savings && <View style={[styles.tag, { backgroundColor: colors.warningAmber }]}><Text style={[styles.tagText, { color: colors.white }]}>Save {p.savings}</Text></View>}
              </View>
              <Text style={styles.price}>{isFree ? "Free" : `€${p.price}`} <Text style={styles.interval}>/{p.interval}</Text></Text>
              {p.features.map((f: string, i: number) => (
                <View key={i} style={styles.featRow}><Check color={colors.primary} size={16} /><Text style={styles.feat}>{f}</Text></View>
              ))}
              {!isFree && !current && (
                <Button
                  title="Subscribe"
                  onPress={() => startCheckout(p.id)}
                  loading={busyPlan === p.id}
                  testID={`subscribe-${p.id}`}
                  style={{ marginTop: spacing.md }}
                />
              )}
            </Card>
          );
        })}

        <Text style={styles.note}>Powered by Stripe Checkout (test mode). Use card 4242 4242 4242 4242 with any future date and CVC to simulate payment.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  topbar: { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  topTitle: { flex: 1, fontSize: 16, fontWeight: "600", color: colors.headers, textAlign: "center" },
  hero: { width: "100%", height: 180, marginBottom: spacing.md },
  h1: { fontSize: 26, fontWeight: "700", color: colors.headers, textAlign: "center" },
  sub: { color: colors.muted, textAlign: "center", marginTop: spacing.xs, marginBottom: spacing.lg, lineHeight: 22 },
  plan: { marginBottom: spacing.md },
  planName: { fontSize: 18, fontWeight: "700", color: colors.headers },
  tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full, backgroundColor: colors.primaryDim },
  tagText: { color: colors.primary, fontSize: 11, fontWeight: "700" },
  price: { fontSize: 24, fontWeight: "700", color: colors.headers, marginTop: spacing.sm },
  interval: { fontSize: 14, color: colors.muted, fontWeight: "400" },
  featRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.sm },
  feat: { color: colors.body, fontSize: 14 },
  note: { color: colors.muted, fontSize: 12, textAlign: "center", marginTop: spacing.md, lineHeight: 18 },
});
