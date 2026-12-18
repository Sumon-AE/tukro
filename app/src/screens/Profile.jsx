import { useState, useEffect, useRef } from "react";
import { useInstall } from "../lib/install";
import { cover, held } from "../lib/cover";
import { prepDoor } from "../lib/door";
import { saveProfile, removeMyData } from "../lib/store";
import { signInGoogle, signInEmail, signUpEmail, resetPassword, changePassword, addPassword, joinGoogle, googleOnly, deleteAccount, authError } from "../lib/auth";
import { icons, Pic, useToast } from "../ui";
import { useBack } from "../lib/back";
const BACK = icons.back;

const G = <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4z"/><path fill="#EA4335" d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.1 9 5.1 12 5.1z"/></svg>;

export const GOOGLE_G = G;

// a password box with a "দেখুন / লুকান" button
function PassBox({ value, onChange, auto = "current-password", placeholder = "", id }) {
  const [show, setShow] = useState(false);
  return (
    <span className="pass">
      <input id={id} type={show ? "text" : "password"} value={value} onChange={onChange} autoComplete={auto} minLength={6} placeholder={placeholder} required />
      <button type="button" className="eye" onClick={() => setShow(v => !v)} aria-label={show ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}>{show ? "লুকান" : "দেখুন"}</button>
    </span>
  );
}
// how strong a new password is: 0 empty, 1 too short, 2 fine, 3 strong
const level = v => !v ? 0 : v.length < 6 ? 1 : (/\d/.test(v) && /[a-zA-Z\u0980-\u09FF]/.test(v) && v.length >= 8) ? 3 : 2;
const LEVEL = ["", "খুব ছোট", "চলবে", "শক্ত"];
const Rule = ({ ok, children }) => <li className={ok ? "ok" : ""}><i aria-hidden="true">{ok ? "✓" : "•"}</i>{children}</li>;

// Change password (email accounts): the current one first, then the new one twice
function ChangePassword({ user, onBack }) {
  const [cur, setCur] = useState(""), [n1, setN1] = useState(""), [n2, setN2] = useState("");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [ok, setOk] = useState(false), [sent, setSent] = useState(false);
  const adding = user.provider !== "password"; // a Google account adds a password instead of changing one
  const lv = level(n1);
  const rules = { len: n1.length >= 6, mix: /\d/.test(n1) && /[a-zA-Z\u0980-\u09FF]/.test(n1), same: !!n2 && n1 === n2, fresh: adding || (!!n1 && n1 !== cur) };
  const can = (adding || cur.length >= 6) && rules.len && rules.same && rules.fresh;
  const submit = async e => {
    e.preventDefault(); setBusy(true); setMsg("");
    try { await (adding ? addPassword(n1) : changePassword(cur, n1)); setOk(true); setCur(""); setN1(""); setN2(""); }
    catch (er) { setMsg(authError(er)); }
    setBusy(false);
  };
  const forgot = async () => { setMsg(""); try { await resetPassword(user.email); setSent(true); } catch (er) { setMsg(authError(er)); } };
  if (ok) return (
    <section className="profile acc">
      <div className="acc-done">
        <span className="acc-badge good"><Pic name="check" size={44} /></span>
        <h1>{adding ? "পাসওয়ার্ড যোগ হয়েছে" : "পাসওয়ার্ড বদলানো হয়েছে"}</h1>
        <p>{adding ? "এখন Google দিয়েও ঢুকতে পারবেন, ইমেইল আর এই পাসওয়ার্ড দিয়েও।" : "এরপর থেকে নতুন পাসওয়ার্ড দিয়ে লগইন করবেন।"} অন্য কাউকে পাসওয়ার্ড বলবেন না।</p>
        <button className="big" onClick={onBack}>প্রোফাইলে ফিরে যান</button>
      </div>
    </section>
  );
  return (
    <section className="profile acc">
      <div className="pagebar"><button type="button" className="iconbtn" onClick={onBack} aria-label="ফিরে যান">{BACK}</button><h1>{adding ? "পাসওয়ার্ড যোগ করুন" : "পাসওয়ার্ড বদলান"}</h1></div>
      <div className="acc-head">
        <span className="acc-badge"><Pic name="key" size={34} /></span>
        <div><b>{adding ? "ইমেইল আর পাসওয়ার্ড দিয়েও ঢুকুন" : "অ্যাকাউন্ট নিরাপদ রাখুন"}</b><span>{user.email}</span></div>
      </div>
      <form className="edit pe-form acc-form" onSubmit={submit}>
        {!adding && <div className="fld"><label className="fld-l" htmlFor="pw0">এখনকার পাসওয়ার্ড</label>
          <PassBox id="pw0" value={cur} onChange={e => setCur(e.target.value)} />
          <button type="button" className="linkish acc-forgot" onClick={forgot}>এখনকার পাসওয়ার্ড মনে নেই?</button>
          {sent && <p className="okmsg">{user.email}-এ পাসওয়ার্ড বদলানোর লিংক পাঠানো হয়েছে।</p>}</div>}
        <div className="fld"><label className="fld-l" htmlFor="pw1">নতুন পাসওয়ার্ড</label>
          <PassBox id="pw1" value={n1} onChange={e => setN1(e.target.value)} auto="new-password" placeholder="অন্তত ৬ অক্ষর" />
          {n1 && <div className={"meter lv" + lv} aria-label={"পাসওয়ার্ড: " + LEVEL[lv]}><i /><i /><i /><span>{LEVEL[lv]}</span></div>}</div>
        <div className="fld"><label className="fld-l" htmlFor="pw2">নতুন পাসওয়ার্ড আবার লিখুন</label>
          <PassBox id="pw2" value={n2} onChange={e => setN2(e.target.value)} auto="new-password" /></div>
        <ul className="rules">
          <Rule ok={rules.len}>অন্তত ৬ অক্ষর</Rule>
          <Rule ok={rules.mix}>অক্ষর আর সংখ্যা দুটোই (আরও নিরাপদ)</Rule>
          <Rule ok={rules.same}>দুইবার একই লেখা</Rule>
          {!adding && <Rule ok={rules.fresh}>আগের পাসওয়ার্ডের মতো না</Rule>}
        </ul>
        {msg && <p className="err">{msg}</p>}
        <div className="pe-bar"><button className="big" disabled={!can || busy}>{busy ? "…" : adding ? "পাসওয়ার্ড যোগ করুন" : "পাসওয়ার্ড বদলান"}</button></div>
      </form>
    </section>
  );
}

// Delete the account: say plainly what goes and what stays, offer logging out instead,
// then the password (or Google again), and one last "are you sure?" before anything is deleted
function DeleteAccount({ user, onBack, onLogout }) {
  const toast = useToast();
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [ask, setAsk] = useState(false);
  const email = user.provider === "password";
  const can = !email || pass.length >= 6;
  useBack(ask, () => setAsk(false)); // back closes the question first
  // Each step has its own screen, so nothing ever looks frozen: Google's check (with "বাতিল করুন" once back
  // in the app), then "deleting" until the front door is ready. Closing Google's page or going back
  // returns here within about 3 seconds, with nothing deleted.
  const really = async () => {
    setBusy(true); setMsg("");
    let stop = false, t = 0;
    const cancel = { label: "বাতিল করুন", onClick: () => { stop = true; cover(""); setBusy(false); setAsk(false); } };
    const back = () => {
      if (stop || document.hidden || !held("del")) return;
      clearTimeout(t);
      t = setTimeout(() => { if (!stop && held("del")) cover("যাচাই হচ্ছে…", "", "del", cancel); }, 1500);
    };
    const quiet = () => { clearTimeout(t); window.removeEventListener("focus", back); document.removeEventListener("visibilitychange", back); };
    try {
      await deleteAccount(pass, {
        google: () => {
          cover("Google-এ যাচাই হচ্ছে…", "এই অ্যাকাউন্টটাই বেছে নিন। মত বদলালে পেজটা বন্ধ করে ফিরে আসুন।", "del");
          window.addEventListener("focus", back); document.addEventListener("visibilitychange", back);
        },
        deleting: () => {
          quiet(); prepDoor();
          cover("অ্যাকাউন্ট মুছে ফেলা হচ্ছে…", "", "out");           // lifts when the front door is ready (App.jsx)
          setTimeout(() => { if (held("out")) cover(""); }, 12000); // never stuck
        },
        cleanup: () => removeMyData(user.uid),
        cancelled: () => stop
      });
      quiet();
      toast("অ্যাকাউন্ট মুছে ফেলা হয়েছে।");
    } catch (er) {
      quiet();
      if (stop) return;                                  // cancelled: already back on this page
      cover(""); setBusy(false); setAsk(false);
      if (er?.code !== "auth/popup-closed-by-user" && er?.code !== "auth/cancelled-popup-request") setMsg(authError(er));
    }
  };
  return (
    <section className="profile acc">
      <div className="pagebar"><button type="button" className="iconbtn" onClick={onBack} aria-label="ফিরে যান">{BACK}</button><h1>অ্যাকাউন্ট মুছে ফেলুন</h1></div>
      <div className="acc-head danger">
        <span className="acc-badge bad"><Pic name="warn" size={30} /></span>
        <div><b>মুছে ফেললে আর ফেরানো যাবে না</b><span>{user.email}</span></div>
      </div>
      <div className="acc-split">
        <div className="gone"><b>✕ যা মুছে যাবে</b>
          <ul><li>প্রোফাইল: নাম, দোকান, এলাকা, নম্বর</li><li>বাজারে থাকা আপনার সব মাল আর চাহিদা</li></ul></div>
        <div className="kept"><b>✓ যা থেকে যাবে</b>
          <ul><li>আগের অর্ডারের হিসাব, কারণ অন্য পক্ষেরও লাগে</li></ul></div>
      </div>
      {onLogout && <button className="acc-alt" onClick={onLogout}><Pic name="door" size={24} /><span><b>শুধু কিছুদিন বিরতি চান?</b><small>মুছে না ফেলে লগআউট করুন</small></span><i className="go">›</i></button>}
      <form className="edit pe-form acc-form" onSubmit={e => { e.preventDefault(); if (can) setAsk(true); }}>
        {email ? <div className="fld"><label className="fld-l" htmlFor="del-p">নিশ্চিত করতে আপনার পাসওয়ার্ড দিন</label><PassBox id="del-p" value={pass} onChange={e => setPass(e.target.value)} /></div>
          : <p className="fld-hint">মুছে ফেলার আগে Google আবার জিজ্ঞেস করবে এটা আপনি কিনা।</p>}
        {msg && <p className="err">{msg}</p>}
        <div className="pe-bar acc-bar">
          <button type="button" className="big ghost" onClick={onBack}>না, রেখে দিন</button>
          <button className="big danger" disabled={!can || busy}>চিরতরে মুছুন</button>
        </div>
      </form>
      {ask && <div className="ask" role="alertdialog" aria-modal="true" aria-labelledby="ask-t" onClick={e => e.target === e.currentTarget && !busy && setAsk(false)}>
        <div className="ask-box">
          <span className="acc-badge bad"><Pic name="warn" size={34} /></span>
          <h2 id="ask-t">আপনি কি একেবারে নিশ্চিত?</h2>
          <p>অ্যাকাউন্ট মুছে গেলে আর ফেরানো যাবে না। আবার ব্যবহার করতে নতুন অ্যাকাউন্ট খুলতে হবে।</p>
          <button className="big danger" disabled={busy} onClick={really}>{busy ? "মুছে ফেলা হচ্ছে…" : "হ্যাঁ, মুছে ফেলুন"}</button>
          <button className="big ghost" disabled={busy} onClick={() => setAsk(false)}>না, থাক</button>
        </div>
      </div>}
    </section>
  );
}

// short answers to what people ask most, opened one at a time
const HELP = [
  ["কীভাবে মাল বিক্রি করব?", "বিক্রেতার হোমে “ছবি তুলে বিক্রি করুন” চাপুন। কাপড়ের ছবি তুললে AI কাপড়টা চিনে নেবে, ঠিক না হলে নিজে বদলে দিন। তারপর মুখে বলুন কত কেজি, কত দাম, কোথায়। “বাজারে তুলুন” চাপলেই ক্রেতারা দেখতে পাবেন।"],
  ["কীভাবে কিনব?", "ক্রেতার হোমে কী খুঁজছেন লিখুন, বা “কী বানাবেন?” থেকে একটা চাপুন। AI মানানসই মাল আর দোকান দেখাবে। পছন্দের মালে চাপ দিয়ে পরিমাণ আর টাকা দেওয়ার উপায় বেছে অর্ডার দিন।"],
  ["টাকা কীভাবে দেব বা পাব?", "বিকাশ, নগদ বা ক্যাশ অন ডেলিভারি। মাল হাতে পেয়ে ক্রেতা “মাল বুঝে পেয়েছি” চাপেন, টাকা পেলে বিক্রেতা “টাকা পেয়েছি” চাপেন। তাহলেই লেনদেন শেষ।"],
  ["আমার তথ্য কারা দেখে?", "দোকানের নাম, এলাকা আর মোবাইল নম্বর ক্রেতা-বিক্রেতারা দেখতে পান, যাতে কল বা WhatsApp করা যায়। ইমেইল আর পাসওয়ার্ড কেউ দেখে না। চাইলে প্রোফাইল থেকে অ্যাকাউন্ট মুছে ফেলতে পারেন।"],
  ["ন্যায্য দাম কীভাবে বোঝে?", "আমাদের মাঠ জরিপের দাম, বাজারে এখন থাকা মাল আর শেষ হওয়া লেনদেন মিলিয়ে টুকরো প্রতিটা মালের ন্যায্য দাম হিসাব করে। দাম খুব কম বা বেশি হলে সাবধান করে দেয়।"]
];

// Google in one tap, or email and password; used on the first screen and in the sign-in sheet.
export function LoginPanel({ startMode = "in", onDone }) {
  const [mode, setMode] = useState(startMode); // in | up | reset
  const [email, setEmail] = useState(""), [pass, setPass] = useState(""), [name, setName] = useState("");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), [sent, setSent] = useState(false), [show, setShow] = useState(false);
  const [join, setJoin] = useState(null); // Google picked, but this email already has a password account
  // Every way of signing in goes through here. From the tap until the signed-in app is fully on screen, a solid
  // "signing in" screen stays up (App.jsx lifts it when this account's profile has loaded), so the login buttons
  // never flash and nothing jumps underneath. Failing, or closing Google's window, takes it away at once.
  const run = async (f, stopped = () => false) => {
    setBusy(true); setMsg("");
    if (!held("in")) cover("লগইন হচ্ছে…");          // checking: a light veil, so a wrong password doesn't flash a screen
    try {
      await f();
      if (stopped()) { setBusy(false); return; }      // "বাতিল" was pressed; Google answered anyway: the app simply updates
      cover("লগইন হচ্ছে…", "", "in");                // signed in: solid until the app is ready
      window.dispatchEvent(new Event("tukro-held"));  // the app may be ready already
      setTimeout(() => { if (held("in")) cover(""); }, 10000);  // never stuck, whatever happens
      onDone?.();
    }
    catch (e) {
      if (stopped()) { setBusy(false); return; }
      cover("");
      if (e?.code === "tukro/has-password") { setJoin(e); setEmail(e.email || email); setPass(""); }
      else if (e?.code === "auth/invalid-credential" && mode === "in") setMsg("ইমেইল বা পাসওয়ার্ড মেলেনি। Google দিয়ে অ্যাকাউন্ট খুলে থাকলে উপরের “Google দিয়ে চালিয়ে যান” চাপুন।");
      else if (e?.code !== "auth/popup-closed-by-user" && e?.code !== "auth/cancelled-popup-request") setMsg(authError(e));
    }
    setBusy(false);
  };
  if (join) return (
    // once only: the password proves it is the same person, then Google is added to the same account
    <div className="login-panel">
      <div className="join-box">
        <b>এই ইমেইলে আগে পাসওয়ার্ড দিয়ে অ্যাকাউন্ট খুলেছিলেন</b>
        <p>{join.email && <span className="join-mail">{join.email}</span>}একবার পাসওয়ার্ডটা দিন। এরপর থেকে Google দিয়েও সরাসরি ঢুকতে পারবেন, পাসওয়ার্ড দিয়েও।</p>
      </div>
      <form className="edit" onSubmit={e => { e.preventDefault(); run(() => joinGoogle(join.email || email.trim(), pass, join.cred)); }}>
        {!join.email && <label>ইমেইল<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" inputMode="email" required /></label>}
        <label>পাসওয়ার্ড
          <span className="pass">
            <input type={show ? "text" : "password"} value={pass} onChange={e => setPass(e.target.value)} autoComplete="current-password" minLength={6} required autoFocus />
            <button type="button" className="eye" onClick={() => setShow(v => !v)} aria-label={show ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}>{show ? "লুকান" : "দেখুন"}</button>
          </span></label>
        {msg && <p className="err">{msg}</p>}
        {sent && <p className="okmsg">পাসওয়ার্ড বদলানোর লিংক আপনার ইমেইলে পাঠানো হয়েছে।</p>}
        <button className="big sm" disabled={busy}>{busy ? "…" : "লগইন করুন, Google যুক্ত হবে"}</button>
      </form>
      <div className="login-links">
        <button className="linkish" disabled={busy} onClick={() => { setBusy(true); resetPassword(join.email || email.trim()).then(() => setSent(true), err => setMsg(authError(err))).finally(() => setBusy(false)); }}>পাসওয়ার্ড মনে নেই?</button>
        {join.cred && <button className="linkish" disabled={busy} onClick={() => run(() => googleOnly(join.cred))}>শুধু Google দিয়ে ঢুকি</button>}
        <button className="linkish" onClick={() => { setJoin(null); setMsg(""); setSent(false); }}>‹ ফিরে যান</button>
      </div>
      {join.cred && <p className="note small">“শুধু Google দিয়ে ঢুকি” চাপলে পুরনো পাসওয়ার্ড আর কাজ করবে না। পরে প্রোফাইল থেকে নতুন পাসওয়ার্ড যোগ করা যাবে।</p>}
    </div>
  );
  // Google's sign-in opens in its own window. While it is open, a solid cover says what is happening. If the person
  // closes that window or goes back, the app notices within about 3 seconds (lib/auth watchGoogle) and the cover
  // lifts. Once they are back, a "বাতিল করুন" button also appears, so the wait is never a frozen screen.
  const google = () => {
    let done = false, cancelled = false, t = 0;
    const cancel = { label: "বাতিল করুন", onClick: () => { cancelled = true; cover(""); setBusy(false); } };
    cover("Google খুলছে…", "Google-এর পেজে আপনার অ্যাকাউন্ট বেছে নিন।", "in");
    const back = () => {
      if (done || cancelled || document.hidden || !held("in")) return;
      clearTimeout(t);
      t = setTimeout(() => { if (!done && !cancelled && held("in")) cover("লগইন হচ্ছে…", "", "in", cancel); }, 1500);
    };
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", back);
    run(signInGoogle, () => cancelled).finally(() => {
      done = true; clearTimeout(t);
      window.removeEventListener("focus", back); document.removeEventListener("visibilitychange", back);
    });
  };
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
    <div className="login-panel">
      {mode !== "reset" && <>
        <button className="google" disabled={busy} onClick={google}>{G} {busy ? "Google খুলছে…" : "Google দিয়ে চালিয়ে যান"}</button>
        <div className="or"><span>অথবা ইমেইল দিয়ে</span></div>
      </>}
      {mode === "reset" && <p className="note">আপনার ইমেইল দিন, পাসওয়ার্ড বদলানোর লিংক পাঠাব।</p>}
      <form className="edit" onSubmit={submit}>
        {mode === "up" && <label>আপনার নাম<input value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></label>}
        <label>ইমেইল<input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" inputMode="email" placeholder="you@gmail.com" required /></label>
        {mode !== "reset" && <label>পাসওয়ার্ড
          <span className="pass">
            <input type={show ? "text" : "password"} value={pass} onChange={e => setPass(e.target.value)} autoComplete={mode === "up" ? "new-password" : "current-password"} minLength={6} placeholder={mode === "up" ? "অন্তত ৬ অক্ষর" : ""} required />
            <button type="button" className="eye" onClick={() => setShow(v => !v)} aria-label={show ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}>{show ? "লুকান" : "দেখুন"}</button>
          </span></label>}
        {msg && <p className="err">{msg}</p>}
        {sent && <p className="okmsg">পাসওয়ার্ড বদলানোর লিংক আপনার ইমেইলে পাঠানো হয়েছে।</p>}
        <button className="big sm" disabled={busy}>{busy ? "…" : mode === "up" ? "অ্যাকাউন্ট খুলুন" : mode === "reset" ? "লিংক পাঠান" : "লগইন"}</button>
      </form>
      <div className="login-links">
        {mode === "in" && <><button className="linkish" onClick={() => { setMode("up"); setMsg(""); }}>নতুন অ্যাকাউন্ট খুলুন</button><button className="linkish" onClick={() => { setMode("reset"); setMsg(""); }}>পাসওয়ার্ড ভুলে গেছেন?</button></>}
        {mode !== "in" && <button className="linkish" onClick={() => { setMode("in"); setSent(false); setMsg(""); }}>{mode === "up" ? "আগেই অ্যাকাউন্ট আছে? লগইন করুন" : "লগইনে ফিরে যান"}</button>}
      </div>
    </div>
  );
}

// Asked when a guest who is only looking around wants to sell, order or leave a want.
export function LoginSheet({ reason, onClose, onDone }) {
  return (
    <div className="sheet on" role="dialog" aria-modal="true" aria-label="লগইন" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sheet-body login">
        <button className="close" onClick={onClose} aria-label="বন্ধ করুন">✕</button>
        <h2>লগইন করুন</h2>
        <p className="note">{reason || "বিক্রি বা অর্ডার করতে একটা অ্যাকাউন্ট লাগবে।"}</p>
        <LoginPanel onDone={onDone} />
      </div>
    </div>
  );
}

// The profile page, the way bKash and Nagad show it: first your details, and a "বদলান" button.
// Only after that tap do the boxes open for editing, then "সংরক্ষণ করুন". The very first time
// (right after signing in) the boxes are open at once, as a short welcome form.
const PERSON = <svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><circle cx="12" cy="8" r="4.2" fill="currentColor"/><path d="M3.8 21c.6-4.4 4-7 8.2-7s7.6 2.6 8.2 7z" fill="currentColor"/></svg>;
// the places where jhut is traded: tap one instead of typing
const AREAS = ["মিরপুর", "সাভার", "আশুলিয়া", "গাজীপুর", "টঙ্গী", "নারায়ণগঞ্জ", "কেরানীগঞ্জ", "ইসলামপুর", "উত্তরা", "চট্টগ্রাম"];
const toEn = v => (v || "").replace(/[০-৯]/g, d => "০১২৩৪৫৬৭৮৯".indexOf(d)).replace(/[\s-]/g, "");
// a Bangladeshi mobile: 01 and 9 more digits (also accepts +880 / 880 in front, and Bangla digits)
const phoneOk = v => !v.trim() || /^(\+?880)?01[3-9]\d{8}$/.test(toEn(v));

export function ProfileForm({ user, initial, role = "seller", stats, onDone, onSaved, onCancel, onLogout, onSwitch }) {
  const [mode, setMode] = useState(initial ? "view" : "edit");
  const app = useInstall();
  useEffect(() => { document.querySelector(".screen.on")?.scrollTo(0, 0); }, [mode]); // each page opens at its top
  useBack(!!initial && mode !== "view", () => { setP(initial); setMode("view"); }); // back from editing, password or delete shows the details again
  const [p, setP] = useState(initial || { name: user.name || "", role, shop: "", area: "", phone: "" });
  // the name typed when the account was opened can arrive a moment later: fill it if the box is still empty
  useEffect(() => { if (!initial && user.name) setP(v => v.name ? v : { ...v, name: user.name }); }, [user.name]);
  // the saved profile arrived after this page opened: show it, never empty boxes over real details
  const hadInitial = useRef(!!initial);
  useEffect(() => { if (initial && !hadInitial.current) { hadInitial.current = true; setP(initial); setMode("view"); } }, [initial]);
  const set = k => e => setP({ ...p, [k]: e.target.value });
  const phoneGood = phoneOk(p.phone);
  const ok = p.name.trim() && p.area.trim() && phoneGood;
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [done, setDone] = useState(false);
  const save = async e => {
    e.preventDefault(); setBusy(true); setErr("");
    const rec = { ...p, name: p.name.trim(), shop: p.shop.trim(), area: p.area.trim(), phone: p.phone.trim(), role };
    try {
      await saveProfile(user.uid, rec);
      if (initial) { onSaved?.(rec); setMode("view"); setDone(true); } else onDone(rec);
    } catch { setErr("সংরক্ষণ হয়নি। ইন্টারনেট দেখে আবার চাপুন।"); }
    setBusy(false);
  };
  const seller = role === "seller";
  const shopLabel = seller ? "দোকানের নাম" : "ব্যবসা বা পেজের নাম";
  const photo = <span className="me-photo">{user.photo ? <img src={user.photo} alt="" referrerPolicy="no-referrer" /> : PERSON}</span>;

  if (mode === "password") return <ChangePassword user={user} onBack={() => setMode("view")} />;
  if (mode === "delete") return <DeleteAccount user={user} onBack={() => setMode("view")} onLogout={onLogout} />;
  if (mode === "view") return (
    <section className="profile pv">
      <div className="pagebar">
        <button type="button" className="iconbtn" onClick={onCancel} aria-label="ফিরে যান">{BACK}</button>
        <h1>আমার প্রোফাইল</h1>
      </div>
      <div className={"me-hero me-" + role}>
        {photo}
        <div className="me-who">
          <b>{p.shop || p.name}</b>
          {p.shop && <span>{p.name}</span>}
          <i className="me-role">{seller ? "বিক্রেতা" : "ক্রেতা"}{p.area ? " · " + p.area : ""}</i>
        </div>
      </div>
      {stats && <div className="me-stats">{stats.map(([n, t]) => <div key={t}><b>{n}</b><span>{t}</span></div>)}</div>}
      {done && <p className="okmsg">তথ্য সংরক্ষণ হয়েছে।</p>}
      <div className="me-sec"><h2>আমার তথ্য</h2><button className="chip-btn" onClick={() => { setDone(false); setMode("edit"); }}>✎ বদলান</button></div>
      <ul className="me-list">
        <li><Pic name="person" size={24} /><span><small>আপনার নাম</small><b>{p.name || "—"}</b></span></li>
        <li><Pic name="shop" size={24} /><span><small>{shopLabel}</small><b>{p.shop || "—"}</b></span></li>
        <li><Pic name="pin" size={24} /><span><small>এলাকা</small><b>{p.area || "—"}</b></span></li>
        <li><Pic name="phone" size={24} /><span><small>মোবাইল নম্বর</small><b>{p.phone || "—"}</b></span></li>
        {user.email && <li><Pic name="mail" size={24} /><span><small>লগইন</small><b className="mail">{user.email}</b></span></li>}
      </ul>
      <div className="me-sec"><h2>অ্যাকাউন্ট ও নিরাপত্তা</h2></div>
      <div className="me-actions tight">
        {user.provider === "password"
          ? <button className="me-row" onClick={() => setMode("password")}><Pic name="key" size={26} /><span><b>পাসওয়ার্ড বদলান</b><small>এখনকার পাসওয়ার্ড দিয়ে নতুনটা বসান</small></span><i className="go">›</i></button>
          : <>
            <div className="me-row static">{G}<span><b>Google দিয়ে লগইন</b><small>পাসওয়ার্ড লাগে না, Google-ই নিরাপদ রাখে</small></span></div>
            <button className="me-row" onClick={() => setMode("password")}><Pic name="key" size={26} /><span><b>পাসওয়ার্ড যোগ করুন</b><small>চাইলে ইমেইল আর পাসওয়ার্ড দিয়েও ঢুকতে পারবেন</small></span><i className="go">›</i></button>
          </>}
        <button className="me-row" onClick={() => setMode("delete")}><Pic name="warn" size={26} /><span><b>অ্যাকাউন্ট মুছে ফেলুন</b><small>প্রোফাইল আর বাজারের মাল মুছে যাবে</small></span><i className="go">›</i></button>
      </div>
      <div className="me-sec"><h2>সাহায্য</h2></div>
      <div className="help">{HELP.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
      <div className="me-sec"><h2>অন্যান্য</h2></div>
      <div className="me-actions tight">
        {app.can && <button className="me-row" onClick={app.install}><Pic name="mobile" size={26} /><span><b>ফোনে অ্যাপ হিসেবে রাখুন</b><small>হোম স্ক্রিনে আইকন, এক চাপে খুলবে</small></span><i className="go">›</i></button>}
        {onSwitch && <button className="me-row" onClick={onSwitch}><Pic name={seller ? "bag" : "scrap"} size={26} />
          <span><b>{seller ? "ক্রেতা হিসেবে ঢুকুন" : "বিক্রেতা হিসেবে ঢুকুন"}</b><small>{seller ? "কাপড় বা এক্সেসরিজ কিনতে" : "নিজের ঝুট বিক্রি করতে"}</small></span><i className="go">›</i></button>}
        {onLogout && <button className="me-row out" onClick={onLogout}><Pic name="door" size={26} /><span><b>লগআউট</b><small>অন্য অ্যাকাউন্টে ঢুকতে</small></span><i className="go">›</i></button>}
      </div>
      <p className="me-foot">টুকরো · ঝুট আবার কাজে লাগাই <i className="sdg-tag">SDG ১২.৫</i></p>
    </section>
  );

  return (
    <section className={"profile pe" + (initial ? "" : " first")}>
      <div className="pagebar">
        {onCancel && <button type="button" className="iconbtn" onClick={initial ? () => { setP(initial); setErr(""); setMode("view"); } : onCancel} aria-label="ফিরে যান">{BACK}</button>}
        <h1>{initial ? "তথ্য বদলান" : "একটু পরিচয় দিন"}</h1>
      </div>
      {!initial && <div className="pe-hello">
        <Pic name="wave" size={40} />
        <div><b>স্বাগতম{user.name ? ", " + user.name : ""}!</b><span>{seller ? "ক্রেতারা এই তথ্য দেখে আপনার মাল কিনবেন, ফোন করবেন।" : "বিক্রেতারা এই তথ্য দেখে আপনার কাছে মাল পাঠাবেন।"} এক মিনিটের কাজ, একবারই লাগবে।</span></div>
      </div>}
      <form className="edit pe-form" onSubmit={save}>
        <label className="fld"><span className="fld-l"><Pic name="person" size={20} />আপনার নাম</span>
          <input value={p.name} onChange={set("name")} required autoComplete="name" placeholder="যেমন: রহিম উদ্দিন" /></label>
        <label className="fld"><span className="fld-l"><Pic name="shop" size={20} />{shopLabel}{!seller && <em>না থাকলে খালি রাখুন</em>}</span>
          <input value={p.shop} onChange={set("shop")} placeholder={seller ? "যেমন: ভাই ভাই ট্রেডার্স" : ""} /></label>
        <div className="fld"><label className="fld-l" htmlFor="pf-area"><Pic name="pin" size={20} />এলাকা</label>
          <input id="pf-area" value={p.area} onChange={set("area")} required placeholder="লিখুন বা নিচ থেকে বাছুন" />
          <div className="area-chips">{AREAS.map(a => <button type="button" key={a} className={"area-chip" + (p.area.startsWith(a) ? " on" : "")} onClick={() => setP({ ...p, area: a })}>{a}</button>)}</div>
        </div>
        <label className="fld"><span className="fld-l"><Pic name="phone" size={20} />মোবাইল নম্বর</span>
          <input value={p.phone} onChange={set("phone")} inputMode="tel" placeholder="০১৭XXXXXXXX" autoComplete="tel" aria-invalid={!phoneGood} />
          <small className={phoneGood ? "fld-hint" : "fld-hint bad"}>{phoneGood ? (seller ? "ক্রেতারা এই নম্বরে কল বা WhatsApp করবেন" : "বিক্রেতারা এই নম্বরে যোগাযোগ করবেন") : "নম্বরটা ঠিক নেই। ০১ দিয়ে শুরু, মোট ১১ অঙ্ক।"}</small></label>
        {err && <p className="err">{err}</p>}
        <div className="pe-bar">
          <button className="big" disabled={!ok || busy}>{busy ? "…" : initial ? "সংরক্ষণ করুন" : "শুরু করি"}</button>
          {initial ? <button type="button" className="linkish" onClick={() => { setP(initial); setErr(""); setMode("view"); }}>বাতিল</button>
            : onCancel && <button type="button" className="linkish" onClick={onCancel}>পরে করব</button>}
        </div>
      </form>
    </section>
  );
}
