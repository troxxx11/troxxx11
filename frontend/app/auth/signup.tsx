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

export default function Signup() {
  const router = useRouter();
  const { signup } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    if (password.length < 6) { setErr("Password must be at least 6 characters"); return; }
    setErr(null); setLoading(true);
    try {
      await signup(name.trim(), email.trim(), password);
      router.replace("/");
    } catch (e: any) {
      setErr(e.message || "Signup failed");
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoWrap}>
            <View style={styles.logoIcon}><Leaf color={colors.primary} size={36} /></View>
            <Text style={styles.brand}>SproutScan</Text>
          </View>

          <Text style={styles.h1}>Create your account</Text>
          <Text style={styles.sub}>Start scanning safer products for your family in 3 seconds.</Text>

          <Input label="Your name" placeholder="Jane Smith" value={name} onChangeText={setName} testID="signup-name-input" />
          <Input label="Email" placeholder="parent@example.com" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} testID="signup-email-input" />
          <Input label="Password" placeholder="At least 6 characters" secureTextEntry value={password} onChangeText={setPassword} testID="signup-password-input" />

          {err && <Text style={styles.err} testID="signup-error">{err}</Text>}

          <Button title="Create Account" onPress={submit} loading={loading} testID="signup-submit-button" />

          <View style={styles.divider}><View style={styles.line} /><Text style={styles.or}>or</Text><View style={styles.line} /></View>
          <GoogleSignInButton testID="signup-google-button" label="Sign up with Google" />

          <View style={styles.footer}>
            <Text style={{ color: colors.muted }}>Already have one? </Text>
            <Link href="/auth/login" asChild>
              <TouchableOpacity testID="goto-login-link"><Text style={styles.link}>Sign in</Text></TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, flexGrow: 1, justifyContent: "center" },
  logoWrap: { alignItems: "center", marginBottom: spacing.lg },
  logoIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primaryDim, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  brand: { fontSize: 24, fontWeight: "700", color: colors.headers },
  h1: { fontSize: 22, fontWeight: "700", color: colors.headers, marginBottom: spacing.xs, textAlign: "center" },
  sub: { color: colors.muted, textAlign: "center", marginBottom: spacing.lg },
  err: { color: colors.dangerCrimson, marginBottom: spacing.md, textAlign: "center" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: spacing.lg },
  link: { color: colors.primary, fontWeight: "600" },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: spacing.md },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  or: { color: colors.muted, fontSize: 12, marginHorizontal: spacing.sm },
});
