import "server-only";
import fs from "node:fs";
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function getFirebaseApp() {
  const [existingApp] = getApps();
  if (existingApp) return existingApp;

  const credentials = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (credentials?.startsWith("{")) {
    try {
      const parsed = JSON.parse(credentials) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return initializeApp({
          projectId: parsed.project_id,
          credential: cert({
            projectId: parsed.project_id,
            clientEmail: parsed.client_email,
            privateKey: parsed.private_key,
          }),
        });
      }
    } catch {
      throw new Error("GOOGLE_APPLICATION_CREDENTIALS contains invalid JSON.");
    }
  }

  if (credentials && fs.existsSync(credentials)) {
    return initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID || undefined,
      credential: applicationDefault(),
    });
  }

  return initializeApp({
    projectId: process.env.FIREBASE_PROJECT_ID,
    credential: getFirebaseCredentialFromEnvironment(),
  });
}

function getFirebaseCredentialFromEnvironment() {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error(
      "Firebase Admin credentials are missing. On Vercel set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY (or GOOGLE_APPLICATION_CREDENTIALS as inline JSON).",
    );
  }

  return cert({
    projectId,
    clientEmail,
    privateKey,
  });
}

export function getAdminAuth() {
  return getAuth(getFirebaseApp());
}

export function getAdminDb() {
  return getFirestore(getFirebaseApp());
}
