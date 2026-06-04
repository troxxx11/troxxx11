import { Redirect } from "expo-router";
import { useAuth } from "@/src/auth";
import { useGoogleAuthCallback } from "@/src/hooks/useGoogleAuthCallback";
import { usePushRegistration } from "@/src/hooks/usePushRegistration";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { colors } from "@/src/theme";

export default function Index() {
  useGoogleAuthCallback();
  usePushRegistration();
  const { loading, user } = useAuth();
  if (loading) {
    return (
      <View style={styles.c}><ActivityIndicator color={colors.primary} size="large" /></View>
    );
  }
  if (!user) return <Redirect href="/auth/login" />;
  if (!user.onboarded) return <Redirect href="/onboarding/welcome" />;
  return <Redirect href="/tabs/scan" />;
}

const styles = StyleSheet.create({ c: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background } });
