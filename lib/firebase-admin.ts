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

type ServiceAccount = {
  project_id?: string;
  client_email?: string;
  private_key?: string;
};

function parseServiceAccountJson(raw: string): ServiceAccount {
  try {
    return JSON.parse(raw) as ServiceAccount;
  } catch {
    const stringValue = (key: string) =>
      raw.match(new RegExp(`"${key}"\\s*:\\s*"([^"]+)"`))?.[1];
    const privateKey = raw.match(/"private_key"\s*:\s*"([\s\S]*?)"\s*[,}]/)?.[1];
    return {
      project_id: stringValue("project_id"),
      client_email: stringValue("client_email"),
      private_key: privateKey?.replace(/\\n/g, "\n").replace(/\r\n/g, "\n"),
    };
  }
}

function getFirebaseApp() {
  const [existingApp] = getApps();
  if (existingApp) return existingApp;

  const credentials = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (credentials?.startsWith("{")) {
    const parsed = parseServiceAccountJson(credentials);
    if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
      throw new Error(
        "GOOGLE_APPLICATION_CREDENTIALS JSON is missing project_id, client_email, or private_key.",
      );
    }
    return initializeApp({
      projectId: parsed.project_id,
      credential: cert({
        projectId: parsed.project_id,
        clientEmail: parsed.client_email,
        privateKey: parsed.private_key,
      }),
    });
  }

  if (credentials && fs.existsSync(credentials)) {
    return initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID || undefined,
      credential: applicationDefault(),
    });
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (projectId && clientEmail && privateKey) {
    return initializeApp({
      projectId,
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  }

  const looksLikeInlineJson = Boolean(credentials?.startsWith("{"));
  const looksLikeFilePath = Boolean(credentials) && !looksLikeInlineJson;
  throw new Error(
    `Firebase Admin credentials are missing/invalid. FIREBASE_PROJECT_ID=${projectId ? "set" : "missing"}, FIREBASE_CLIENT_EMAIL=${clientEmail ? "set" : "missing"}, FIREBASE_PRIVATE_KEY=${privateKey ? "set" : "missing"}, GOOGLE_APPLICATION_CREDENTIALS=${credentials ? (looksLikeFilePath ? "set but not valid JSON/file on server" : "set") : "missing"}. On Vercel use FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY, or set GOOGLE_APPLICATION_CREDENTIALS to the full service-account JSON.`,
  );
}

export function getAdminAuth() {
  return getAuth(getFirebaseApp());
}

export function getAdminDb() {
  return getFirestore(getFirebaseApp());
}
