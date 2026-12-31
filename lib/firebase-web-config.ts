export interface FirebaseWebConfig {
  apiKey: string;
  authDomain: string;
}

export function getFirebaseWebConfig(): FirebaseWebConfig | null {
  const apiKey = process.env.FIREBASE_WEB_API_KEY;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!apiKey || !projectId) return null;
  return { apiKey, authDomain: `${projectId}.firebaseapp.com` };
}
