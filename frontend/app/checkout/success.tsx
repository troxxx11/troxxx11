import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CheckCircle2, XCircle } from "lucide-react-native";

import { useAuth, authedFetch } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { colors, spacing } from "@/src/theme";

export default function CheckoutSuccess() {
  const { session_id } = useLocalSearchParams<{ session_id?: string }>();
  const router = useRouter();
  const { token, refresh } = useAuth();
  const [state, setState] = useState<"loading" | "ok" | "err">("loading");
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    const tick = async () => {
      if (cancelled) return;
      attempts++;
      try {
        const j = await authedFetch(token!, `/api/checkout/status?session_id=${encodeURIComponent(String(session_id))}`);
        if (j.activated) {
          await refresh();
          setState("ok");
          return;
        }
      } catch (e: any) {
        if (attempts >= 6) { setErr(e.message); setState("err"); return; }
      }
      if (attempts < 10) setTimeout(tick, 1500);
      else setState("err");
    };
    if (session_id && token) tick();
    return () => { cancelled = true; };
  }, [session_id, token, refresh]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={styles.c}>
        {state === "loading" && (<>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.h}>Confirming your payment…</Text>
        </>)}
        {state === "ok" && (<>
          <CheckCircle2 color={colors.safeGreen} size={72} />
          <Text style={styles.h}>You're Premium!</Text>
          <Text style={styles.sub}>Unlimited scans unlocked. Welcome aboard.</Text>
          <Button title="Start Scanning" onPress={() => router.replace("/tabs/scan")} testID="success-continue" />
        </>)}
        {state === "err" && (<>
          <XCircle color={colors.dangerCrimson} size={72} />
          <Text style={styles.h}>Couldn't confirm payment</Text>
          <Text style={styles.sub}>{err || "Please try again or contact support."}</Text>
          <Button title="Back to Plans" onPress={() => router.replace("/subscription")} variant="secondary" testID="success-retry" />
        </>)}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  c: { flex: 1, padding: spacing.xl, alignItems: "center", justifyContent: "center", gap: spacing.md },
  h: { fontSize: 24, fontWeight: "700", color: colors.headers, textAlign: "center", marginTop: spacing.md },
  sub: { color: colors.muted, textAlign: "center", marginBottom: spacing.lg, lineHeight: 22 },
});
