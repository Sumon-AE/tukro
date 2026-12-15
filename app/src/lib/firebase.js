// Firebase setup. The web config is not secret (it ships to every browser);
// security comes from firestore.rules. A .env.local value overrides the file, if present.
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";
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
if (auth) auth.languageCode = "bn"; // Google's sign-in window and the password-reset email in Bangla
// ignoreUndefinedProperties: an empty field (say, a listing saved by an older version without a colour)
// is simply left out instead of making the whole order or deal fail to save
export const db = isLive ? initializeFirestore(app, { ignoreUndefinedProperties: true }) : null;
