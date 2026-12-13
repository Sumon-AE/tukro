// Firebase setup. The web config is not secret (it ships to every browser);
// security comes from firestore.rules. A .env.local value overrides the file, if present.
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { firebaseConfig } from "./firebaseConfig";

const env = import.meta.env;
const cfg = {
  apiKey: env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  projectId: env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  appId: env.VITE_FIREBASE_APP_ID || firebaseConfig.appId
};

// Without a config the app runs in "local mode": data lives in this browser only
export const isLive = Boolean(cfg.apiKey && cfg.projectId);
export const app = isLive ? initializeApp(cfg) : null;
export const auth = isLive ? getAuth(app) : null;
export const db = isLive ? getFirestore(app) : null;
