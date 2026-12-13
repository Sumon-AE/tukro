import { useState } from "react";
import { saveProfile } from "../lib/store";
import { signInGoogle, signInGuest } from "../lib/auth";
import { isLive } from "../lib/firebase";

export function SignIn() {
  const [busy, setBusy] = useState(false);
  const go = async f => { setBusy(true); try { await f(); } catch (e) { alert(e.message); } setBusy(false); };
  return (
    <section className="screen on">
      <h1>টুকরো-তে স্বাগতম</h1>
      <p className="lead">গার্মেন্টস ঝুট কাপড় কেনাবেচার AI বাজার। শুরু করতে লগইন করুন।</p>
      <div className="choice">
        {isLive && <button className="big" disabled={busy} onClick={() => go(signInGoogle)}>Google দিয়ে লগইন</button>}
        <button className={"big" + (isLive ? " alt" : "")} disabled={busy} onClick={() => go(signInGuest)}>অতিথি হিসেবে দেখুন</button>
      </div>
      {!isLive && <p className="note" style={{ marginTop: 14 }}>লোকাল মোড: Firebase যুক্ত হয়নি, ডেটা শুধু এই ব্রাউজারে থাকবে।</p>}
    </section>
  );
}

export function ProfileForm({ user, initial, onDone }) {
  const [p, setP] = useState(initial || { name: user.name || "", role: "seller", shop: "", area: "", phone: "" });
  const set = k => e => setP({ ...p, [k]: e.target.value });
  const ok = p.name.trim() && p.area.trim();
  const save = async e => { e.preventDefault(); await saveProfile(user.uid, p); onDone(p); };
  return (
    <section className="screen on">
      <h1>আপনার পরিচয়</h1>
      <p className="lead">একবার দিলেই হবে। ক্রেতা আর বিক্রেতা এটা দেখে যোগাযোগ করবেন।</p>
      <form className="edit" onSubmit={save}>
        <label>আপনি মূলত
          <div className="seg" style={{ marginTop: 4 }}>
            <button type="button" aria-pressed={p.role === "seller"} onClick={() => setP({ ...p, role: "seller" })}>বিক্রেতা</button>
            <button type="button" aria-pressed={p.role === "buyer"} onClick={() => setP({ ...p, role: "buyer" })}>ক্রেতা</button>
          </div>
        </label>
        <label>আপনার নাম<input value={p.name} onChange={set("name")} required /></label>
        <label>{p.role === "seller" ? "দোকানের নাম" : "ব্যবসা বা পেজের নাম (না থাকলে খালি রাখুন)"}<input value={p.shop} onChange={set("shop")} /></label>
        <label>এলাকা<input value={p.area} onChange={set("area")} placeholder="যেমন: মিরপুর ১০" required /></label>
        <label>ফোন (ঐচ্ছিক)<input value={p.phone} onChange={set("phone")} inputMode="tel" /></label>
        <button className="big sm" disabled={!ok} style={{ marginTop: 8 }}>সংরক্ষণ করুন</button>
      </form>
    </section>
  );
}
