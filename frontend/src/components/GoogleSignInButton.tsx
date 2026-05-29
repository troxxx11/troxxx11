/**
 * Reusable Google sign-in button using Emergent-managed Google Auth.
 * - Mobile: opens via expo-web-browser with deep link callback
 * - Web: redirects to auth URL, returns with session_id in hash
 */
import React, { useState } from "react";
import { TouchableOpacity, Text, StyleSheet, Platform, Image, ActivityIndicator } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";

import { useAuth } from "@/src/auth";
import { colors, radius, spacing } from "@/src/theme";

const EMERGENT_AUTH = "https://auth.emergentagent.com/";
const GOOGLE_LOGO = "https://upload.wikimedia.org/wikipedia/commons/c/c1/Google_%22G%22_logo.svg";

export function GoogleSignInButton({ label = "Continue with Google", testID = "google-signin-button" }: { label?: string; testID?: string }) {
  const { loginWithGoogleSession } = useAuth();
  const [busy, setBusy] = useState(false);

  const onPress = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const redirectUrl =
        Platform.OS === "web"
          ? `${window.location.origin}/`
          : Linking.createURL("auth");
      const authUrl = `${EMERGENT_AUTH}?redirect=${encodeURIComponent(redirectUrl)}`;

      if (Platform.OS === "web") {
        // Full-page redirect — completion handled by useGoogleAuthCallback on app mount
        window.location.href = authUrl;
        return;
      }

      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
      if (result.type !== "success" || !result.url) {
        setBusy(false);
        return;
      }
      const url = result.url;
      const sessionId = extractSessionId(url);
      if (!sessionId) {
        setBusy(false);
        return;
      }
      await loginWithGoogleSession(sessionId);
    } catch (e) {
      console.error("Google auth failed", e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <TouchableOpacity testID={testID} style={styles.btn} onPress={onPress} disabled={busy} activeOpacity={0.85}>
      {busy ? (
        <ActivityIndicator color={colors.headers} />
      ) : (
        <>
          <Image source={{ uri: GOOGLE_LOGO }} style={styles.logo} />
          <Text style={styles.txt}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

export function extractSessionId(url: string): string | null {
  if (!url) return null;
  // Try hash fragment
  const hashMatch = url.match(/#.*session_id=([^&]+)/);
  if (hashMatch) return decodeURIComponent(hashMatch[1]);
  // Try query string
  const qMatch = url.match(/[?&]session_id=([^&]+)/);
  if (qMatch) return decodeURIComponent(qMatch[1]);
  return null;
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingVertical: 14,
    paddingHorizontal: spacing.xl,
    minHeight: 52,
  },
  logo: { width: 18, height: 18 },
  txt: { fontSize: 15, fontWeight: "600", color: colors.headers },
});
