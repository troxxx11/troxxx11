/**
 * Global paywall context + modal.
 * Any screen can call usePaywall().show() to open it.
 * Auto-shows when local scan counter hits FREE_LOCAL_LIMIT.
 *
 * The "Unlock Unlimited" dev button resets the local counter (placeholder for
 * RevenueCat / Apple Pay / Google Pay billing wired in the store-setup phase).
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Sparkles, ShieldCheck, X, Lock, Apple } from "lucide-react-native";

import { colors, radius, spacing } from "@/src/theme";
import { Button } from "@/src/components/Button";
import {
  FREE_LOCAL_LIMIT,
  isUnlocked,
  resetScanCount,
  setUnlocked,
  shouldShowPaywall,
} from "@/src/localNursery";

type Ctx = {
  visible: boolean;
  show: () => void;
  hide: () => void;
  checkAndShow: () => Promise<boolean>;
};

const PaywallCtx = createContext<Ctx | null>(null);

const PLANS = [
  {
    id: "monthly",
    title: "Premium Monthly",
    price: "$4.99",
    interval: "month",
    perks: ["Unlimited scans", "Priority OCR", "Recall push alerts", "Pediatrician PDF export"],
    badge: null as string | null,
  },
  {
    id: "yearly",
    title: "Premium Yearly",
    price: "$39.99",
    interval: "year",
    perks: ["Everything in Monthly", "Save 33% vs monthly", "Family sharing (coming soon)"],
    badge: "Best value",
  },
];

export function PaywallProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState<"monthly" | "yearly">("yearly");
  const [unlocking, setUnlocking] = useState(false);

  const show = useCallback(() => setVisible(true), []);
  const hide = useCallback(() => setVisible(false), []);

  const checkAndShow = useCallback(async () => {
    const need = await shouldShowPaywall();
    if (need) setVisible(true);
    return need;
  }, []);

  const onUnlock = async () => {
    // Placeholder for real Apple Pay / Google Pay / RevenueCat purchase flow.
    setUnlocking(true);
    try {
      await setUnlocked(true);
      await resetScanCount();
      setVisible(false);
    } finally { setUnlocking(false); }
  };

  const onApple = () => {
    // Real wiring goes here. For now, route to the existing subscription screen.
    setVisible(false);
    // Defer routing to caller via custom handler if needed.
  };
  const onGoogle = onApple;

  const value = useMemo<Ctx>(() => ({ visible, show, hide, checkAndShow }), [visible, show, hide, checkAndShow]);

  return (
    <PaywallCtx.Provider value={value}>
      {children}
      <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={hide}>
        <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
          <ScrollView contentContainerStyle={styles.scroll}>
            <View style={styles.closeRow}>
              <TouchableOpacity onPress={hide} testID="paywall-close" style={styles.closeBtn}>
                <X color={colors.muted} size={22} />
              </TouchableOpacity>
            </View>

            <View style={styles.heroIcon}><Lock color={colors.primary} size={40} /></View>
            <Text style={styles.h1}>Free limit reached</Text>
            <Text style={styles.sub}>
              You've used your {FREE_LOCAL_LIMIT} free scans. Protect your child's development year-round for just <Text style={{ fontWeight: "800", color: colors.headers }}>$4.99/month</Text>.
            </Text>

            <View style={styles.benefits}>
              <View style={styles.benefitRow}><ShieldCheck color={colors.primary} size={18} /><Text style={styles.benefit}>Unlimited scans across food, cosmetics, cleaning & textiles</Text></View>
              <View style={styles.benefitRow}><Sparkles color={colors.primary} size={18} /><Text style={styles.benefit}>Priority OCR — clearer results, even on tricky labels</Text></View>
              <View style={styles.benefitRow}><ShieldCheck color={colors.primary} size={18} /><Text style={styles.benefit}>EU & FDA recall push alerts on your saved products</Text></View>
            </View>

            <View style={styles.plans}>
              {PLANS.map((p) => {
                const active = selected === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    activeOpacity={0.9}
                    onPress={() => setSelected(p.id as any)}
                    testID={`paywall-plan-${p.id}`}
                    style={[styles.plan, active && styles.planActive]}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                      <Text style={styles.planTitle}>{p.title}</Text>
                      {p.badge && <View style={styles.badge}><Text style={styles.badgeText}>{p.badge}</Text></View>}
                    </View>
                    <Text style={styles.planPrice}>{p.price} <Text style={styles.planInterval}>/{p.interval}</Text></Text>
                    {p.perks.slice(0, 2).map((perk, i) => (
                      <Text key={i} style={styles.planPerk}>• {perk}</Text>
                    ))}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Native pay buttons (placeholder UI — actual native IAP wired via RevenueCat in store-setup) */}
            <TouchableOpacity style={styles.applePay} activeOpacity={0.85} onPress={onApple} testID="paywall-apple-pay">
              <Apple color="#fff" size={18} />
              <Text style={styles.applePayText}>Subscribe with {Platform.OS === "android" ? "Google Pay" : "Apple Pay"}</Text>
            </TouchableOpacity>

            <Text style={styles.legal}>
              Charged via {Platform.OS === "android" ? "Google Play" : "Apple"}. Cancel anytime in your {Platform.OS === "android" ? "Play Store" : "App Store"} settings.
            </Text>

            {/* Temporary dev unlock — replace with native IAP receipt verification */}
            <View style={styles.devSep} />
            <Button
              title={unlocking ? "Unlocking…" : "Unlock Unlimited (Dev)"}
              onPress={onUnlock}
              loading={unlocking}
              variant="secondary"
              testID="paywall-dev-unlock"
            />
            <Text style={styles.devNote}>Dev shortcut — clears your free-scan counter so you can keep testing. Real Apple Pay / Google Pay flow lands when the store accounts go live.</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </PaywallCtx.Provider>
  );
}

export function usePaywall() {
  const v = useContext(PaywallCtx);
  if (!v) throw new Error("usePaywall outside PaywallProvider");
  return v;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  closeRow: { flexDirection: "row", justifyContent: "flex-end" },
  closeBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 20 },
  heroIcon: { alignSelf: "center", width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center", marginTop: spacing.md, marginBottom: spacing.lg },
  h1: { fontSize: 28, fontWeight: "800", color: colors.headers, textAlign: "center", letterSpacing: -0.5 },
  sub: { color: colors.muted, textAlign: "center", marginTop: spacing.sm, lineHeight: 22, fontSize: 15 },
  benefits: { marginVertical: spacing.lg, gap: 10 },
  benefitRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: spacing.sm },
  benefit: { color: colors.body, flex: 1, fontSize: 14 },
  plans: { gap: spacing.sm, marginBottom: spacing.md },
  plan: { borderRadius: radius.lg, padding: spacing.md, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.border },
  planActive: { borderColor: colors.primary, backgroundColor: colors.primaryDim },
  planTitle: { fontSize: 16, fontWeight: "700", color: colors.headers },
  badge: { backgroundColor: colors.warningAmber, paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.full },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: "700" },
  planPrice: { fontSize: 24, fontWeight: "800", color: colors.headers, marginTop: 4 },
  planInterval: { fontSize: 14, color: colors.muted, fontWeight: "400" },
  planPerk: { color: colors.body, marginTop: 4, fontSize: 13 },
  applePay: { backgroundColor: "#000", borderRadius: radius.full, paddingVertical: 16, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, marginTop: spacing.sm },
  applePayText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  legal: { color: colors.muted, textAlign: "center", fontSize: 11, marginTop: spacing.sm, lineHeight: 16 },
  devSep: { height: 1, backgroundColor: colors.border, marginVertical: spacing.lg },
  devNote: { color: colors.muted, textAlign: "center", fontSize: 11, marginTop: spacing.sm, lineHeight: 16 },
});
