/**
 * Hook to register the device for Emergent Push Notifications after login.
 * Per playbook: always use getDevicePushTokenAsync (NOT expo push token).
 * Web is a no-op.
 */
import { useEffect } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

import { useAuth } from "@/src/auth";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL!;

export function usePushRegistration() {
  const { token, user } = useAuth();

  useEffect(() => {
    if (Platform.OS === "web") return;
    if (!token || !user) return;
    (async () => {
      try {
        const perm = await Notifications.requestPermissionsAsync();
        if (perm.status !== "granted") return;
        const t = await Notifications.getDevicePushTokenAsync();
        await fetch(`${BACKEND_URL}/api/register-push`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ platform: Platform.OS, device_token: t.data }),
        });
      } catch (e) {
        console.warn("Push registration failed (non-blocking)", e);
      }
    })();
  }, [token, user]);
}
