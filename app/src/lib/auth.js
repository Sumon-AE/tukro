import { auth, isLive } from "./firebase";
import { GoogleAuthProvider, signInWithPopup, signInAnonymously, onAuthStateChanged, signOut as fbSignOut } from "firebase/auth";

const LOCAL_UID = "tukro-local-uid";
export function watchUser(cb) {
  if (!isLive) {
    let uid = null; try { uid = localStorage.getItem(LOCAL_UID); } catch {}
    cb(uid ? { uid, local: true } : null); return () => {};
  }
  return onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, name: u.displayName, email: u.email } : null));
}
export async function signInGoogle() { return signInWithPopup(auth, new GoogleAuthProvider()); }
export async function signInGuest() {
  if (!isLive) { const uid = "local-" + Math.random().toString(36).slice(2, 10); try { localStorage.setItem(LOCAL_UID, uid); } catch {} location.reload(); return; }
  return signInAnonymously(auth);
}
export async function signOut() {
  if (!isLive) { try { localStorage.removeItem(LOCAL_UID); } catch {} location.reload(); return; }
  return fbSignOut(auth);
}
