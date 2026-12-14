import { useState } from "react";
import { saveProfile } from "../lib/store";
import { signInGoogle, signInEmail, signUpEmail, resetPassword, authError } from "../lib/auth";
import { isLive } from "../lib/firebase";
import { icons } from "../ui";
const BACK = icons.back;

const G = <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4z"/><path fill="#EA4335" d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.1 9 5.1 12 5.1z"/></svg>;

// Asked only when someone sells or orders. Google in one tap, or email and password.
export function LoginSheet({ reason, onClose, onDone }) {
  const [mode, setMode] = useState("in"); // in | up | reset
  const [email, setEmail] = useState(""), [pass, setPass] = useState(""), [name, setName] = useState("");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [sent, setSent] = useState(false);
  const run = async f => { setBusy(true); setMsg(""); try { await f(); onDone?.(); } catch (e) { setMsg(authError(e)); } setBusy(false); };
  const submit = e => {
    e.preventDefault();
    if (mode === "reset") {
      setBusy(true); setMsg("");
      resetPassword(email.trim()).then(() => setSent(true), err => setMsg(authError(err))).finally(() => setBusy(false));
      return;
    }
    run(() => mode === "up" ? signUpEmail(email.trim(), pass, name.trim()) : signInEmail(email.trim(), pass));
  };
  return (
    <div className="sheet on" role="dialog" aria-modal="true" aria-label="লগইন" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet-body login">
        <button className="close" onClick={onClose} aria-label="বন্ধ করুন">✕</button>
        <h2>{mode === "up" ? "নতুন অ্যাকাউন্ট" : mode === "reset" ? "পাসওয়ার্ড ভুলে গেছেন?" : "লগইন করুন"}</h2>
        <p className="note">{reason || "বিক্রি বা অর্ডার করতে একটা অ্যাকাউন্ট লাগবে।"}</p>
        {mode !== "reset" && isLive && <>
          <button className="google" disabled={busy} onClick={() => run(signInGoogle)}>{G} Google দিয়ে চালিয়ে যান</button>
          <div className="or"><span>অথবা ইমেইল দিয়ে</span></div>
        </>}
        <form className="edit" onSubmit={submit}>
          {mode === "up" && <label>আপনার নাম<input value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></label>}
          <label>ইমেইল<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" inputMode="email" required /></label>
          {mode !== "reset" && <label>পাসওয়ার্ড<input type="password" value={pass} onChange={e => setPass(e.target.value)} autoComplete={mode === "up" ? "new-password" : "current-password"} minLength={6} required /></label>}
          {msg && <p className="err">{msg}</p>}
          {sent && <p className="okmsg">পাসওয়ার্ড বদলানোর লিংক আপনার ইমেইলে পাঠানো হয়েছে।</p>}
          <button className="big sm" disabled={busy}>{busy ? "…" : mode === "up" ? "অ্যাকাউন্ট খুলুন" : mode === "reset" ? "লিংক পাঠান" : "লগইন"}</button>
        </form>
        <div className="login-links">
          {mode === "in" && <><button className="linkish" onClick={() => setMode("up")}>নতুন অ্যাকাউন্ট খুলুন</button><button className="linkish" onClick={() => setMode("reset")}>পাসওয়ার্ড ভুলে গেছেন?</button></>}
          {mode !== "in" && <button className="linkish" onClick={() => { setMode("in"); setSent(false); setMsg(""); }}>লগইনে ফিরে যান</button>}
        </div>
      </div>
    </div>
  );
}

// First time after signing in: three quick questions
export function ProfileForm({ user, initial, onDone, onCancel, onLogout, roleHint = "seller" }) {
  const [p, setP] = useState(initial || { name: user.name || "", role: roleHint, shop: "", area: "", phone: "" });
  const set = k => e => setP({ ...p, [k]: e.target.value });
  const ok = p.name.trim() && p.area.trim();
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const save = async e => {
    e.preventDefault(); setBusy(true); setErr("");
    try { await saveProfile(user.uid, p); onDone(p); }
    catch { setErr("সংরক্ষণ হয়নি। ইন্টারনেট দেখে আবার চাপুন।"); }
    setBusy(false);
  };
  return (
    <section className="profile">
      <div className="pagebar">
        {onCancel && <button type="button" className="iconbtn" onClick={onCancel} aria-label="ফিরে যান">{BACK}</button>}
        <h1>{initial ? "আপনার পরিচয়" : "একটু পরিচয় দিন"}</h1>
      </div>
      <p className="lead">একবার দিলেই হবে। ক্রেতা আর বিক্রেতা এটা দেখে যোগাযোগ করবেন।</p>
      <form className="edit" onSubmit={save}>
        <div className="seg big-seg" role="group" aria-label="আপনি মূলত">
          <button type="button" aria-pressed={p.role === "seller"} onClick={() => setP({ ...p, role: "seller" })}><b>বিক্রেতা</b><small>ঝুট বিক্রি করি</small></button>
          <button type="button" aria-pressed={p.role === "buyer"} onClick={() => setP({ ...p, role: "buyer" })}><b>ক্রেতা</b><small>কাপড় কিনি</small></button>
        </div>
        <label>আপনার নাম<input value={p.name} onChange={set("name")} required autoComplete="name" /></label>
        <label>{p.role === "seller" ? "দোকানের নাম" : "ব্যবসা বা পেজের নাম (না থাকলে খালি রাখুন)"}<input value={p.shop} onChange={set("shop")} /></label>
        <label>এলাকা<input value={p.area} onChange={set("area")} placeholder="যেমন: মিরপুর ১০" required /></label>
        <label>মোবাইল নম্বর<input value={p.phone} onChange={set("phone")} inputMode="tel" placeholder="০১৭XXXXXXXX" autoComplete="tel" /></label>
        {err && <p className="err">{err}</p>}
        <button className="big sm" disabled={!ok || busy} style={{ marginTop: 8 }}>{busy ? "…" : "সংরক্ষণ করুন"}</button>
        {onCancel && <button type="button" className="linkish" onClick={onCancel}>{initial ? "ফিরে যান" : "পরে করব"}</button>}
      </form>
      {onLogout && <div className="logout"><span>{user.email}</span><button className="linkish" onClick={onLogout}>লগআউট</button></div>}
    </section>
  );
}
