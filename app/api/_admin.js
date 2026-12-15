// Server-side Firebase (Admin SDK), for the few writes no app user may make: marking an order as paid
// after the payment gateway has confirmed it. The key stays in the Vercel env var FIREBASE_SERVICE_ACCOUNT.
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";

function app() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  return initializeApp({ credential: cert(JSON.parse(raw)) });
}
export const db = () => getFirestore(app());
export const auth = () => getAuth(app());
export { FieldValue };
