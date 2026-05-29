/**
 * Web-only hook: on app mount, if URL has session_id (hash/query), exchange for JWT.
 */
import { useEffect, useRef } from "react";
import { Platform } from "react-native";
import { useAuth } from "@/src/auth";
import { extractSessionId } from "@/src/components/GoogleSignInButton";

export function useGoogleAuthCallback() {
  const { loginWithGoogleSession } = useAuth();
  const ran = useRef(false);

  useEffect(() => {
    if (Platform.OS !== "web" || ran.current) return;
    ran.current = true;
    const url = typeof window !== "undefined" ? window.location.href : "";
    const sessionId = extractSessionId(url);
    if (!sessionId) return;
    (async () => {
      try {
        await loginWithGoogleSession(sessionId);
        // Clean URL
        window.history.replaceState(null, "", window.location.pathname);
      } catch (e) {
        console.error("Google callback failed", e);
      }
    })();
  }, [loginWithGoogleSession]);
}
