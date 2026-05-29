import React, { useState } from "react";
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Link, useRouter } from "expo-router";
import { Leaf } from "lucide-react-native";

import { useAuth } from "@/src/auth";
import { Button } from "@/src/components/Button";
import { Input } from "@/src/components/Input";
import { GoogleSignInButton } from "@/src/components/GoogleSignInButton";
import { colors, spacing } from "@/src/theme";

export default function Login() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null); setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/");
    } catch (e: any) {
      setErr(e.message || "Login failed");
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoWrap}>
            <View style={styles.logoIcon}><Leaf color={colors.primary} size={36} /></View>
            <Text style={styles.brand}>SproutScan</Text>
            <Text style={styles.tagline}>Scan anything your child touches.</Text>
          </View>

          <Text style={styles.h1}>Welcome back</Text>

          <Input
            label="Email"
            placeholder="parent@example.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            testID="login-email-input"
          />
          <Input
            label="Password"
            placeholder="Your password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            testID="login-password-input"
          />

          {err && <Text style={styles.err} testID="login-error">{err}</Text>}

          <Button title="Sign In" onPress={submit} loading={loading} testID="login-submit-button" />

          <View style={styles.divider}><View style={styles.line} /><Text style={styles.or}>or</Text><View style={styles.line} /></View>
          <GoogleSignInButton testID="login-google-button" />

          <View style={styles.footer}>
            <Text style={{ color: colors.muted }}>New here? </Text>
            <Link href="/auth/signup" asChild>
              <TouchableOpacity testID="goto-signup-link"><Text style={styles.link}>Create an account</Text></TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, flexGrow: 1, justifyContent: "center" },
  logoWrap: { alignItems: "center", marginBottom: spacing.xl },
  logoIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center", marginBottom: spacing.md },
  brand: { fontSize: 28, fontWeight: "700", color: colors.headers, letterSpacing: -0.5 },
  tagline: { fontSize: 14, color: colors.muted, marginTop: 4 },
  h1: { fontSize: 22, fontWeight: "700", color: colors.headers, marginBottom: spacing.lg, textAlign: "center" },
  err: { color: colors.dangerCrimson, marginBottom: spacing.md, textAlign: "center" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing.lg },
  link: { color: colors.primary, fontWeight: "600" },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  or: { color: colors.muted, fontSize: 12, marginHorizontal: spacing.sm },
});
