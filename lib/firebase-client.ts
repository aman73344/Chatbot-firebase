import { getApp, getApps, initializeApp } from "@firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
} from "@firebase/auth";
import type { FirebaseWebConfig } from "@/lib/firebase-web-config";

const GOOGLE_ACCESS_TOKEN_KEY = "googleAccessToken";

function getClientAuth(config: FirebaseWebConfig): Auth {
  const app = getApps().length ? getApp() : initializeApp(config);
  return getAuth(app);
}

export async function signInWithGoogle(config: FirebaseWebConfig): Promise<string> {
  const auth = getClientAuth(config);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (credential?.accessToken) {
    sessionStorage.setItem(GOOGLE_ACCESS_TOKEN_KEY, credential.accessToken);
  }
  return result.user.getIdToken();
}

export async function signOutWithGoogle(config: FirebaseWebConfig): Promise<void> {
  const accessToken = sessionStorage.getItem(GOOGLE_ACCESS_TOKEN_KEY);
  if (accessToken) {
    try {
      await fetch("https://oauth2.googleapis.com/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ token: accessToken }),
      });
    } finally {
      sessionStorage.removeItem(GOOGLE_ACCESS_TOKEN_KEY);
    }
  }
  await signOut(getClientAuth(config));
}
