import { useState } from "react";
import { Pic, timeOfDay } from "../ui";
import { LoginPanel } from "./Profile";
import { useBack } from "../lib/back";

// The front door. Shown only to someone who is not signed in:
//  - first time on this phone: pick a side (seller or buyer), then sign in or open an account;
//  - after logging out: straight to the sign-in, the side already remembered.
// A signed-in person never sees it; the app opens on their own side.
// No name is shown here: before signing in, the app does not know who is holding the phone.
export default function Welcome({ lastRole, onRole, onGuest }) {
  const t = timeOfDay();
  const [role, setRole] = useState(lastRole || null);
  const [step, setStep] = useState(lastRole ? "login" : "pick");
  const returning = !!lastRole;
  useBack(step === "login" && !returning, () => setStep("pick")); // back from sign-in goes to the choice

  const pick = r => { setRole(r); onRole(r); setStep("login"); };
  const card = (r, icon, title, sub) => (
    <button className={"pick pick-" + r} onClick={() => pick(r)}>
      <span className="pick-ic"><Pic name={icon} size={38} /></span>
      <span className="pick-txt"><b>{title}</b><small>{sub}</small></span>
      <span className="pick-go" aria-hidden="true">›</span>
    </button>
  );
  return (
    <div className={"front hero-" + t.art + " step-" + step}>
      <div className="front-art" style={{ backgroundImage: `url(/art/scene-${t.art}.webp)` }}>
        <span className="front-hi">{t.hi}</span>
      </div>
      <section className="front-panel">
        <h1 className="front-brand">টুকরো</h1>
        <p className="front-tag">ঝুট কাপড়, এক্সেসরিজ আর চিন্দির বাজার</p>

        {step === "pick" ? <>
          <h2 className="front-q">আপনি কী করতে চান?</h2>
          {card("seller", "scrap", "আমি বিক্রেতা", "ঝুট, এক্সেসরিজ, চিন্দি বিক্রি করব")}
          {card("buyer", "bag", "আমি ক্রেতা", "কাপড়, এক্সেসরিজ, চিন্দি কিনব")}
          <ul className="front-facts">
            <li><Pic name="camera" size={22} /><span>ছবি তুললেই<br />কাপড় চেনে</span></li>
            <li><Pic name="mic" size={22} /><span>মুখে বললেই<br />দাম বসে</span></li>
            <li><Pic name="recycle" size={22} /><span>ঝুট ফেলা কমে<br /><i className="sdg-tag">SDG ১২.৫</i></span></li>
          </ul>
        </> : <>
          <div className="front-side">
            <span className={"side side-" + role}>{role === "seller" ? "বিক্রেতা" : "ক্রেতা"}</span>
            <b>{returning ? "আবার স্বাগতম! লগইন করুন" : "লগইন করুন বা নতুন অ্যাকাউন্ট খুলুন"}</b>
          </div>
          <LoginPanel startMode="in" />
          <div className="front-links">
            <button className="linkish" onClick={() => setStep("pick")}>{returning ? "ক্রেতা/বিক্রেতা বদলান" : "‹ ফিরে যান"}</button>
            <button className="linkish" onClick={() => onGuest(role)}>লগইন ছাড়া একটু দেখে নিন</button>
          </div>
        </>}
      </section>
    </div>
  );
}
