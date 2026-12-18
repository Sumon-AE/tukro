// Sign-in. Like the big shopping apps, anyone can look around first: the app quietly gives every visitor a
// guest session. An account (Google, or email and password) is only asked for when they sell or order.
// A guest who then signs in keeps what they did as a guest (the guest session is upgraded, not replaced).
import { auth, isLive } from "./firebase";
import {
  GoogleAuthProvider, EmailAuthProvider, signInWithPopup, signInAnonymously, signOut as fbSignOut, onIdTokenChanged, signInWithCredential,
  linkWithPopup, linkWithCredential, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, updateProfile,
  reauthenticateWithCredential, reauthenticateWithPopup, updatePassword, deleteUser
} from "firebase/auth";

const LOCAL_UID = "tukro-local-uid", LOCAL_ACC = "tukro-local-account";
const local = () => { try { return { uid: localStorage.getItem(LOCAL_UID), acc: JSON.parse(localStorage.getItem(LOCAL_ACC) || "null") }; } catch { return {}; } };
const localSubs = new Set();
const emitLocal = () => localSubs.forEach(f => f());

export function watchUser(cb) {
  if (!isLive) {
    const f = () => {
      let { uid, acc } = local();
      if (!uid) { uid = "local-" + Math.random().toString(36).slice(2, 10); try { localStorage.setItem(LOCAL_UID, uid); } catch {} }
      cb({ uid, local: true, anon: !acc, name: acc?.name || "", email: acc?.email || "", provider: acc?.email === "demo@gmail.com" ? "google.com" : "password" });
    };
    f(); localSubs.add(f); return () => localSubs.delete(f);
  }
  // onIdTokenChanged, not onAuthStateChanged: when a guest links Google or email the uid stays the same,
  // so only the token change tells us the guest has become a real account
  return onIdTokenChanged(auth, u => {
    if (!u) { signInAnonymously(auth).catch(() => cb(null)); return; } // every visitor gets a quiet guest session
    const photo = u.photoURL || u.providerData.find(p => p.photoURL)?.photoURL || "";
    // provider: "password" (email) or "google.com"; decides whether "change password" applies
    const provider = u.providerData.some(p => p.providerId === "password") ? "password" : u.providerData[0]?.providerId || "";
    cb({ uid: u.uid, anon: u.isAnonymous, name: u.displayName || u.providerData.find(p => p.displayName)?.displayName || "", email: u.email || "", photo, provider });
  });
}

const BN = {
  "auth/invalid-email": "ইমেইল ঠিক নেই।",
  "auth/missing-password": "পাসওয়ার্ড দিন।",
  "auth/weak-password": "পাসওয়ার্ড অন্তত ৬ অক্ষরের দিন।",
  "auth/email-already-in-use": "এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। পাসওয়ার্ড দিয়ে লগইন করুন, আর Google দিয়ে খুলে থাকলে “Google দিয়ে চালিয়ে যান” চাপুন।",
  "auth/invalid-credential": "ইমেইল বা পাসওয়ার্ড মেলেনি।",
  "auth/provider-already-linked": "Google আগেই এই অ্যাকাউন্টে যুক্ত আছে।",
  "auth/wrong-password": "পাসওয়ার্ড মেলেনি।",
  "auth/requires-recent-login": "নিরাপত্তার জন্য আবার লগইন করে চেষ্টা করুন।",
  "auth/user-mismatch": "অন্য অ্যাকাউন্ট বেছে নিয়েছেন। যেটা দিয়ে ঢুকেছেন সেটা বাছুন।",
  "auth/user-not-found": "এই ইমেইলে কোনো অ্যাকাউন্ট নেই।",
  "auth/too-many-requests": "অনেকবার চেষ্টা হয়েছে। একটু পরে আবার চেষ্টা করুন।",
  "auth/popup-closed-by-user": "লগইন বন্ধ করা হয়েছে।",
  "auth/network-request-failed": "ইন্টারনেট সংযোগ দেখুন।",
  "auth/operation-not-allowed": "এই লগইন পদ্ধতি এখনো চালু করা হয়নি।",
  "auth/credential-already-in-use": "এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। “লগইন” থেকে ঢুকুন।",
  "auth/popup-blocked": "লগইনের জানালা খুলতে দেয়নি। আবার চাপুন।",
  "auth/cancelled-popup-request": "লগইন বন্ধ করা হয়েছে।",
  "auth/unauthorized-domain": "এই ঠিকানা থেকে Google লগইন এখনো চালু করা হয়নি। ইমেইল দিয়ে লগইন করুন।",
  "auth/web-storage-unsupported": "এই ব্রাউজারে লগইন হয় না। Chrome-এ খুলুন।",
  "auth/operation-not-supported-in-this-environment": "এই অ্যাপের ভেতরের ব্রাউজারে Google লগইন হয় না। Chrome-এ খুলুন, বা ইমেইল দিয়ে লগইন করুন।"
};
export const authError = e => BN[e?.code] || "লগইন করা যায়নি। আবার চেষ্টা করুন।";

// Google's sign-in window. When the person closes it (or goes back) without choosing, Firebase only notices after a
// long wait, up to 18 seconds on a phone (it checks every 10 s, then waits 8 s more), and the app looks frozen.
// So we keep the window Firebase opens and check it ourselves: once it is closed and no answer has come
// within a moment, the attempt counts as closed. (A real answer always comes within that moment.)
export function watchGoogle(task, grace = 3000) {
  const open = window.open;
  let win = null, timer = 0, done = false;
  return new Promise((resolve, reject) => {
    const patched = function (...a) {
      const w = open.apply(window, a);
      if (!win && w) { win = w; window.open = open; poll(); }
      return w;
    };
    const finish = (f, v) => {
      if (done) return;
      done = true; clearTimeout(timer);
      if (window.open === patched) window.open = open;
      f(v);
    };
    const poll = () => {
      if (done) return;
      if (win.closed) { timer = setTimeout(() => finish(reject, { code: "auth/popup-closed-by-user" }), grace); return; }
      timer = setTimeout(poll, 300);
    };
    window.open = patched;
    Promise.resolve().then(task).then(v => finish(resolve, v), e => finish(reject, e));
  });
}

export async function signInGoogle() {
  // local mode (no Firebase, for testing on a laptop): pretend a Google account signed in
  if (!isLive) { try { localStorage.setItem(LOCAL_ACC, JSON.stringify({ email: "demo@gmail.com", name: "" })); } catch {} emitLocal(); return; }
  const p = new GoogleAuthProvider();
  const u = auth.currentUser;
  if (u?.isAnonymous) {
    try { const r = await watchGoogle(() => linkWithPopup(u, p)); await r.user.getIdToken(true); return r; } // keep the guest's data; fresh token
    catch (e) {
      const cred = GoogleAuthProvider.credentialFromError(e);
      // this Google account already has a Tukro account: sign in to it with the same credential,
      // without opening a second popup (phones block a popup that the user did not tap for)
      if (e.code === "auth/credential-already-in-use" && cred) return signInWithCredential(auth, cred);
      // the same email has an account made with email and password. Signing in with Google straight away
      // would make Firebase drop that password, so the app asks for the password once and joins Google to
      // the same account: from then on both ways open it.
      if (e.code === "auth/email-already-in-use" || e.code === "auth/account-exists-with-different-credential")
        throw { code: "tukro/has-password", email: e.customData?.email || "", cred };
      throw e;
    }
  }
  return watchGoogle(() => signInWithPopup(auth, p));
}
// The once-only step above: sign in with the password, then add Google to that same account
export async function joinGoogle(email, password, cred) {
  const r = await signInWithEmailAndPassword(auth, email, password);
  try { if (cred) await linkWithCredential(r.user, cred); else await watchGoogle(() => linkWithPopup(r.user, new GoogleAuthProvider())); }
  catch (e) { if (e.code !== "auth/provider-already-linked") throw e; }
  await r.user.getIdToken(true);
  return r;
}
// Forgot that password: open the account with Google only (Firebase then drops the old password;
// a new one can be added later from the profile)
export const googleOnly = cred => signInWithCredential(auth, cred);
// A Google account adds a password, so it can also open with email and password
export async function addPassword(next) {
  if (!isLive) return;
  const u = auth.currentUser, cred = EmailAuthProvider.credential(u.email, next);
  try { await linkWithCredential(u, cred); }
  catch (e) { if (e.code !== "auth/requires-recent-login") throw e; await watchGoogle(() => reauthenticateWithPopup(u, new GoogleAuthProvider())); await linkWithCredential(u, cred); }
  await u.getIdToken(true);
}

export async function signUpEmail(email, password, name) {
  if (!isLive) { try { localStorage.setItem(LOCAL_ACC, JSON.stringify({ email, name })); } catch {} emitLocal(); return; }
  const u = auth.currentUser, cred = EmailAuthProvider.credential(email, password);
  const r = u?.isAnonymous ? await linkWithCredential(u, cred) : await createUserWithEmailAndPassword(auth, email, password);
  if (name) await updateProfile(r.user, { displayName: name }).catch(() => {});
  await r.user.getIdToken(true); // fresh token (with the name), so the app and the database see the new account at once
  return r;
}
export async function signInEmail(email, password) {
  if (!isLive) { try { localStorage.setItem(LOCAL_ACC, JSON.stringify({ email, name: "" })); } catch {} emitLocal(); return; }
  return signInWithEmailAndPassword(auth, email, password);
}
// Change the password: for safety Firebase wants the current one again first
export async function changePassword(current, next) {
  if (!isLive) { if (current.length < 6) throw { code: "auth/wrong-password" }; return; }
  const u = auth.currentUser;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, current));
  await updatePassword(u, next);
}
// Delete the account. First it must be really them: the password, or Google's window again (the steps tell
// the screen what to show: `google` while that window is open, `deleting` once confirmed). Then their listings and
// profile are removed and the account deleted; a fresh guest session starts by itself.
// `cancelled()` lets the screen stop it: a Google answer that arrives after "cancel" deletes nothing.
export async function deleteAccount(password, { google, deleting, cleanup, cancelled } = {}) {
  if (!isLive) {
    deleting?.(); await cleanup?.();
    try { localStorage.removeItem(LOCAL_ACC); localStorage.removeItem(LOCAL_UID); } catch {}
    await new Promise(r => setTimeout(r, 300)); emitLocal(); return;
  }
  const u = auth.currentUser;
  if (u.providerData.some(p => p.providerId === "password")) await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password));
  else { google?.(); await watchGoogle(() => reauthenticateWithPopup(u, new GoogleAuthProvider())); }
  if (cancelled?.()) throw { code: "auth/popup-closed-by-user" };
  deleting?.();
  await cleanup?.();
  await deleteUser(u);
}
export async function resetPassword(email) {
  if (!isLive) return;
  return sendPasswordResetEmail(auth, email);
}
export async function signOut() {
  // local mode behaves like the real one: a moment later a fresh guest session, no reload
  if (!isLive) { try { localStorage.removeItem(LOCAL_ACC); localStorage.removeItem(LOCAL_UID); } catch {} await new Promise(r => setTimeout(r, 300)); emitLocal(); return; }
  return fbSignOut(auth); // a new guest session starts by itself
}
