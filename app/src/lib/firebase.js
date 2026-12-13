// Firebase is used only when its config is present in .env.local.
// Without it the app runs in "local mode": data lives in this browser only, so we can build and demo offline.
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const isLive = Boolean(cfg.apiKey && cfg.projectId);
export const app = isLive ? initializeApp(cfg) : null;
export const auth = isLive ? getAuth(app) : null;
export const db = isLive ? getFirestore(app) : null;
