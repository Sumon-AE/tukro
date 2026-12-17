import { useEffect, useRef, useState } from "react";
import { items, itemById, CATS, unitsOf, unitName, unitHint, kindsOf, fullName } from "../data/fabrics";
import { classifyPhoto, parseSpeech, loadFabricModel, modelReady } from "../lib/ai";
import { addListing, friendly } from "../lib/store";
import { marketPrice, priceCheck } from "../lib/market";
import { wantsFor } from "../lib/match";
import { qtyText, STEP } from "../lib/qty";
import { findItems } from "../lib/fuzzy";
import { shrink } from "../lib/image";
import { startWavRecording } from "../lib/wav";
import { bn, money, num, digitsOnly } from "../lib/bn";
import { Swatch, icons, Pic, useToast, SlideOpen } from "../ui";

const SIZE_BN = { than: "থান", large: "বড় টুকরো", small: "ছোট টুকরো" };
const blank = { fabricId: "", color: "", size: "large", grade: "B", kg: "", price: "", area: "", unit: "", kind: "", bulkMin: "", bulkOff: "" };
// What a seller would say, per unit: an example sentence for the voice step
// (example numbers only, not prices: the fair price box shows the real range)
const SAY_NUM = { kg: ["দুইশো", "আড়াইশো"], gaz: ["পাঁচশো", "বিশ"], gross: ["দশ", "দুইশো"], dozen: ["পঞ্চাশ", "একশো"],
  piece: ["পাঁচশো", "দশ"], cone: ["একশো", "চল্লিশ"], roll: ["দশ", "পাঁচশো"], bosta: ["দশ", "এক হাজার"] };
const sayEg = (u, name) => { const [q, p] = SAY_NUM[u] || SAY_NUM.kg; return `${q} ${name} আছে, ${name} ${p} টাকা, মিরপুর দশ`; };

export default function Sell({ profile, uid, cat, setCat, onBack, listings = [], trades = [], wants = [] }) {
  const toast = useToast();
  const fileRef = useRef(), galleryRef = useRef();   // the camera, or a photo already on the phone
  const [thumb, setThumb] = useState(null);
  const [ai, setAi] = useState(null);         // what the photo model said
  const [scanning, setScanning] = useState(false);
  const [f, setF] = useState({ ...blank, area: profile.area || "" });
  const [said, setSaid] = useState("");
  const [rec, setRec] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const fabric = itemById(f.fabricId);
  const catItems = items.filter(x => x.cat === cat);
  const units = unitsOf(fabric), kinds = kindsOf(fabric);
  const unitId = units.includes(f.unit) ? f.unit : units[0];   // how this lot is counted
  const unit = unitName(fabric, unitId);
  useEffect(() => { setF(x => ({ ...x, fabricId: itemById(x.fabricId)?.cat === cat ? x.fabricId : "" })); }, [cat]);
  // Our own price engine: field survey + live listings, adjusted to this piece's size, grade and area
  const sug = fabric ? marketPrice(fabric.id, { listings, trades, size: f.size, grade: f.grade, area: f.area, unit: unitId, kind: f.kind }) : null;
  const demand = fabric ? wantsFor(fabric.id, wants, uid) : null;  // buyers already waiting for this
  const check = priceCheck(Number(f.price), sug, unit);
  // A new kind or unit: move the price to the new going rate, unless the seller typed a price of their own
  function repick(change) {
    setF(x => {
      const n = { ...x, ...change };
      const old = marketPrice(fabric.id, { listings, trades, size: x.size, grade: x.grade, area: x.area, unit: unitId, kind: x.kind })?.mid;
      const now = marketPrice(fabric.id, { listings, trades, size: n.size, grade: n.grade, area: n.area, unit: n.unit || unitId, kind: n.kind })?.mid;
      const auto = !x.price || Number(x.price) === old;
      if (change.unit && change.unit !== unitId) { n.kg = ""; n.price = auto ? (now || "") : ""; } // 10 kg is not 10 gross
      else if (auto) n.price = now || x.price;
      return n;
    });
  }

  const [confirmed, setConfirmed] = useState(false); // the seller said the AI was right (or fixed it)
  const [editing, setEditing] = useState(false);     // the seller is correcting the AI
  const [query, setQuery] = useState("");
  const picked = useRef(false); // true once the seller taps a fabric, so a late AI answer won't overwrite it
  async function onPhoto(e) {
    const file = e.target.files?.[0]; if (!file) return;
    try { await readPhoto(file); }
    catch { setScanning(false); toast("ছবিটা খোলা যায়নি। আবার তুলুন, বা নিচে নিজে বেছে দিন।"); }
    e.target.value = "";
  }
  async function readPhoto(file) {
    const small = await shrink(file, 640); setThumb(await shrink(file, 240, 0.7));
    setScanning("look"); setAi(null); picked.current = false; setConfirmed(false); setEditing(false); setQuery("");
    const r = await classifyPhoto(small, u => {       // first our model's answer, then Gemini's
      setScanning(false); setAi(u);
      const c = itemById(u.fabricId)?.cat;
      if (c && c !== cat && !picked.current) setCat(c); // the photo shows a button, not fabric: switch kind
      setF(x => ({ ...x, fabricId: picked.current ? x.fabricId : u.fabricId, color: u.color || x.color, size: u.size, grade: u.grade,
        kind: picked.current ? x.kind : (kindsOf(itemById(u.fabricId)).some(k => k.id === u.kind) ? u.kind : ""),
        price: x.price || marketPrice(u.fabricId, { listings, trades, size: u.size, grade: u.grade, area: x.area })?.mid || "" }));
    });
    setScanning(false);
    if (!r) toast("ছবি থেকে কাপড় চেনা যায়নি। নিচে নিজে বেছে দিন।");
  }

  function choose(id) {
    picked.current = true;
    const it = itemById(id);
    if (it && it.cat !== cat) setCat(it.cat);
    setF(v => ({ ...v, fabricId: id, unit: "", kind: v.fabricId === id ? v.kind : "", price: marketPrice(id, { listings, trades, size: v.size, grade: v.grade, area: v.area })?.mid || v.price }));
    setQuery("");
  }

  // leaving the screen while recording turns the microphone off
  const recRef = useRef(null); recRef.current = rec;
  useEffect(() => () => { recRef.current?.stop().catch(() => {}); }, []);
  async function startVoice() {
    if (rec) return stopVoice();
    try {
      const stop = await startWavRecording();
      setRec({ stop }); setSaid("");
    } catch { toast("মাইক্রোফোন চালু করা যায়নি। ব্রাউজারে অনুমতি দিন।"); }
  }
  async function stopVoice() {
    const r = rec; setRec(null); if (!r) return;
    setBusy(true);
    let res = null;
    try {
      const { dataUrl, seconds } = await r.stop();
      if (seconds < 1) { setBusy(false); return toast("খুব ছোট রেকর্ড হয়েছে। চাপ দিয়ে কথা বলুন, শেষ হলে আবার চাপুন।"); }
      res = await parseSpeech({ audio: dataUrl, units });
    } catch { res = null; }
    setBusy(false);
    if (!res) return toast("কথা বোঝা যায়নি, আবার বলুন বা নিচে লিখে দিন।");
    setSaid(res.transcript || "");
    // the seller said "দশ গ্রোস": switch the unit when this item can be sold that way
    const u = units.includes(res.unit) ? res.unit : null;
    if (res.unit && !u && res.qty != null) toast(`এই মাল ${units.map(x => unitName(fabric, x)).join(" বা ")} হিসেবে বিক্রি হয়। পরিমাণ মিলিয়ে নিন।`);
    setF(x => ({ ...x, unit: u || x.unit, kg: res.qty ?? x.kg, price: res.price ?? x.price, area: res.area || x.area }));
  }


  // optional bulk discount: "X or more: Y taka less per unit". Both boxes, or neither.
  const least = STEP[unitId] || 5, bMin = Number(f.bulkMin) || 0, bOff = Number(f.bulkOff) || 0;
  const bulkErr = !bMin && !bOff ? "" : !bMin || !bOff ? "ছাড় দিতে দুটো ঘরই পূরণ করুন, না চাইলে দুটোই খালি রাখুন।"
    : bMin <= least ? `ছাড়ের পরিমাণ সর্বনিম্ন অর্ডারের (${num(least)} ${unit}) চেয়ে বেশি দিন।`
    : Number(f.price) > 0 && bOff >= Number(f.price) ? "ছাড় দামের চেয়ে কম হতে হবে।" : "";
  const ready = f.fabricId && (confirmed || !ai) && Number(f.kg) > 0 && Number(f.price) > 0 && f.area && !bulkErr;
  async function publish() {
    setBusy(true);
    try {
      await addListing({
        sellerId: uid, sellerName: profile.name, shop: profile.shop || profile.name, phone: profile.phone || "",
        fabricId: f.fabricId, fabricBn: fullName(fabric, f.kind), kind: f.kind || null, color: f.color || "", size: f.size, grade: f.grade,
        kg: Number(f.kg), price: Number(f.price), area: f.area, thumb, tags: fabric.uses, cat: fabric.cat, unit: unitId,
        ...(bMin && bOff ? { bulkMin: bMin, bulkOff: bOff } : {}),
        market: sug ? { mid: sug.mid, n: sug.n } : null,
        ai: ai ? { fabricId: ai.fabricId, confidence: ai.confidence, how: ai.how, own: ai.own, server: ai.server, finalId: f.fabricId, corrected: ai.fabricId !== f.fabricId } : null
      });
      toast("বাজারে তোলা হয়েছে। ক্রেতারা এখন দেখতে পাবেন, “আমার মাল”-এ দেখুন।");
      onBack(); // back home, where the new listing shows under "আমার মাল"
      return;
    } catch (e) { toast("প্রকাশ করা যায়নি। " + friendly(e)); }
    setBusy(false);
  }

  return (
    <>
      <div className="pagebar">
        <button className="iconbtn" onClick={onBack} aria-label="ফিরে যান">{icons.back}</button>
        <h1>বিক্রি করুন</h1>
      </div>
      <div className="seg3" role="group" aria-label="কী বিক্রি করবেন">
        {CATS.map(c => <button key={c.id} aria-pressed={cat === c.id} onClick={() => { picked.current = true; setCat(c.id); }}>{c.bn}</button>)}
      </div>
      <p className="lead">কিছু লিখতে হবে না। ছবি তুলুন, মুখে বলুন।</p>

      <div className={"step" + (confirmed ? " done" : "")}>
        <div className="step-head"><span className="step-num">১</span><h2>{cat === "fabric" ? "কাপড়ের ছবি তুলুন" : cat === "acc" ? "জিনিসের ছবি তুলুন" : "চিন্দির ছবি তুলুন"}</h2></div>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
        <input ref={galleryRef} type="file" accept="image/*" hidden onChange={onPhoto} />
        {!thumb && <>
          <div className="photo-two">
            <button className="big" onClick={() => fileRef.current.click()}>{icons.camera} ছবি তুলুন</button>
            <button className="big ghost" onClick={() => galleryRef.current.click()}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 17l-5-5-9 8"/></svg> গ্যালারি থেকে</button>
          </div>
          <button className="linkish" aria-expanded={editing} onClick={() => { setEditing(e => !e); setConfirmed(false); }}>{editing ? "▲ নিজে লেখা বন্ধ করুন" : "ছবি ছাড়া নিজে লিখে দিন"}</button>
        </>}
        {thumb && (
          <div className="scan">
            <Swatch thumb={thumb} />
            <div style={{ flex: 1, minWidth: 0 }}>
              {scanning ? <div className="scan-text">AI দেখছে…</div> :
                fabric ? <>
                  <div className="ai-says">{confirmed ? "আপনি নিশ্চিত করেছেন" : ai && !picked.current ? "AI বলছে" : "আপনি বেছেছেন"}</div>
                  <div className="ai-item">{fullName(fabric, f.kind)}
                    {ai && ai.fabricId === f.fabricId && !picked.current && !confirmed &&
                      <span className={"conf" + (ai.how === "check" ? " warn" : "")}>{ai.how === "check" ? "সম্ভবত" : bn(Math.round(ai.confidence * 100)) + "% নিশ্চিত"}</span>}
                    {confirmed && <span className="conf okc">✓</span>}
                  </div>
                  <div className="ai-meta">{[f.color, cat === "fabric" && SIZE_BN[f.size], "মান " + f.grade].filter(Boolean).join(" · ")}</div>
                </> : <div className="note">কী মাল, নিচে লিখে বেছে দিন।</div>}
              <span className="photo-again"><button className="linkish" onClick={() => fileRef.current.click()}>আবার ছবি তুলুন</button><button className="linkish" onClick={() => galleryRef.current.click()}>গ্যালারি থেকে দিন</button></span>
            </div>
          </div>
        )}

        {ai && ai.how === "both" && f.fabricId === ai.fabricId && !editing && <p className="agree">✓ দুই AI একমত: Gemini আর আমাদের নিজের মডেল দুটোই একই কথা বলছে।</p>}

        {thumb && !scanning && fabric && !editing && !confirmed && (
          <div className="confirm-row">
            <p>ঠিক আছে?</p>
            <button className="yes" onClick={() => setConfirmed(true)}>{icons.check || "✓"} হ্যাঁ, ঠিক আছে</button>
            <button className="no" onClick={() => setEditing(true)}>✎ বদলাব</button>
          </div>
        )}
        {confirmed && !editing && <button className="linkish" onClick={() => { setEditing(true); setConfirmed(false); }}>✎ বদলাতে চাই</button>}

        <SlideOpen open={editing || (thumb && !scanning && !fabric)}>
          <div className="fix">
            {ai && ai.choices.length > 1 && <>
              <p className="note">AI-এর অন্য অনুমান:</p>
              <div className="chips">
                {ai.choices.map(id => { const x = itemById(id); return x && (
                  <button key={id} className={"chip" + (f.fabricId === id ? " on" : "")} onClick={() => choose(id)}>{x.bn}</button>); })}
              </div>
            </>}
            <label className="finder">নিজে লিখুন (বানান ভুল হলেও চলবে)
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="যেমন: জর্জেট, ডেনিম, বোতাম, চিন্দি" autoComplete="off" />
            </label>
            {query && <ul className="found">
              {findItems(query).map(({ item }) => (
                <li key={item.id}><button onClick={() => choose(item.id)}>
                  <b>{item.bn}</b><small>{item.en}</small>
                </button></li>))}
              {findItems(query).length === 0 && <li className="none">মেলেনি। অন্যভাবে লিখুন।</li>}
            </ul>}
            {!query && <div className="chips wrap">{catItems.slice(0, 12).map(x => (
              <button key={x.id} className={"chip" + (f.fabricId === x.id ? " on" : "")} onClick={() => choose(x.id)}>{x.bn}</button>))}</div>}
            {cat === "fabric" && <div className="fix-row"><span>টুকরো</span>
              <div className="pay">{Object.entries(SIZE_BN).map(([k, v]) => <button type="button" key={k} className="chip" aria-pressed={f.size === k} onClick={() => set("size", k)}>{v}</button>)}</div></div>}
            <div className="fix-row"><span>মান</span>
              <div className="pay">{["A", "B", "C"].map(g => <button type="button" key={g} className="chip" aria-pressed={f.grade === g} onClick={() => set("grade", g)}>{g}</button>)}</div></div>
            <label className="finder">রঙ<input value={f.color} onChange={e => set("color", e.target.value)} placeholder="যেমন: নীল, সাদা, নানা রঙ" /></label>
            <button className="big sm" disabled={!f.fabricId} onClick={() => { setEditing(false); setConfirmed(true); }}>ঠিক আছে</button>
          </div>
        </SlideOpen>

        {!thumb && fabric && !editing && <p className="picked-line">আপনি বেছেছেন: <b>{fullName(fabric, f.kind)}</b></p>}
        {fabric && !scanning && (kinds.length > 0 || units.length > 1) && (
          <div className="pick-more">
            {kinds.length > 0 && <div className="fix-row"><span>{fabric.cat === "scrap" ? "কাপড়" : "ধরন"}</span>
              <div className="pay">{kinds.map(k => <button type="button" key={k.id} className="chip" aria-pressed={f.kind === k.id}
                onClick={() => repick({ kind: f.kind === k.id ? "" : k.id })}>{k.bn}</button>)}</div></div>}
            {units.length > 1 && <div className="fix-row"><span>বিক্রি</span>
              <div className="pay">{units.map(u => <button type="button" key={u} className="chip" aria-pressed={unitId === u}
                onClick={() => repick({ unit: u })}>{unitName(fabric, u)} হিসেবে{unitHint(fabric, u) && <small className="chip-hint"> ({unitHint(fabric, u)})</small>}</button>)}</div></div>}
          </div>
        )}

        {demand?.count > 0 && <p className="demand">{bn(demand.count)} জন ক্রেতা এই মাল খুঁজছেন{demand.qty ? `, মোট ${qtyText(demand.qtyBy, fabric.id)}` : ""}। প্রকাশ করলেই তাঁরা দেখতে পাবেন।</p>}
      </div>

      <div className={"step" + (f.kg && f.price && f.area ? " done" : "")}>
        <div className="step-head"><span className="step-num">২</span><h2>মুখে বলুন, ৩টা কথা</h2></div>
        <div className="say3">
          <div className={f.kg ? "ok" : ""}><Pic name="scale" size={30} /><b>কত {unit}</b><span>{f.kg ? num(f.kg) + " " + unit : "যেমন: দুইশো " + unit}</span></div>
          <div className={f.price ? "ok" : ""}><Pic name="money" size={30} /><b>দাম প্রতি {unit}</b><span>{f.price ? "৳" + bn(f.price) : "যেমন: আড়াইশো টাকা"}</span></div>
          <div className={f.area ? "ok" : ""}><Pic name="pin" size={30} /><b>কোথায়</b><span>{f.area || "যেমন: মিরপুর দশ"}</span></div>
        </div>
        <p className="say-eg">একবারে বলুন: <q>{sayEg(unitId, unit)}</q></p>
        <button className={"mic" + (rec ? " listening" : "")} onClick={startVoice} aria-label={rec ? "থামান" : "বলা শুরু করুন"}>{icons.mic}</button>
        <div className="note center">{rec ? "শুনছি… বলা শেষ হলে আবার চাপ দিন" : busy ? "বুঝে নিচ্ছি…" : "চাপ দিন, তারপর বলুন"}</div>
        {said && <div className="said"><b>আপনি বললেন</b>{said}</div>}
        <p className="note center" style={{ margin: "6px 0 0" }}>বলতে না চাইলে নিচে লিখে দিন</p>
      </div>

      <div className="step">
        <div className="step-head"><span className="step-num">৩</span><h2>মিলিয়ে নিন</h2></div>
        <div className="edit">
          <label>পরিমাণ ({unit})<input value={f.kg} inputMode="numeric" onChange={e => set("kg", digitsOnly(e.target.value, true))} /></label>
          <label>দাম (প্রতি {unit}, টাকা)<input value={f.price} inputMode="numeric" onChange={e => set("price", digitsOnly(e.target.value, true))} /></label>
          {sug && <div className={"fair" + (check ? " " + check.level : "")}>
            <b>ন্যায্য দাম {sug.openHigh ? money(sug.low) + "+" : money(sug.low) + "–" + bn(sug.high)} / {unit}</b>
            <small>{sug.why}</small>
            {check && check.level !== "fair" && <p>{check.text}</p>}
            {check?.level === "low" && <button type="button" className="linkish" onClick={() => set("price", String(sug.mid))}>ন্যায্য দাম ৳{bn(sug.mid)} বসান</button>}
          </div>}
          {!sug && fabric && <p className="note">{unit} হিসেবে এই মালের বাজারদর আমাদের কাছে নেই। নিজের দাম দিন।</p>}
          <label>জায়গা<input value={f.area} onChange={e => set("area", e.target.value)} /></label>
          <div className="bulk">
            <b>বেশি নিলে ছাড় (না চাইলে খালি রাখুন)</b>
            <label>কত {unit} বা বেশি নিলে ছাড় পাবে<input value={f.bulkMin} inputMode="numeric" placeholder={"যেমন: " + bn(least * 4)} onChange={e => set("bulkMin", digitsOnly(e.target.value))} /></label>
            <label>প্রতি {unit}-এ কত টাকা কম<input value={f.bulkOff} inputMode="numeric" placeholder="যেমন: ১০" onChange={e => set("bulkOff", digitsOnly(e.target.value))} /></label>
            {bulkErr ? <p className="note warn">{bulkErr}</p>
              : bMin && bOff && Number(f.price) > 0 ? <p className="note ok">✓ {num(bMin)} {unit} বা বেশি নিলে ক্রেতা পাবেন ৳{bn(Number(f.price) - bOff)} / {unit} (৳{bn(f.price)}-এর বদলে)</p>
              : <p className="note">পাইকারি ক্রেতারা বেশি নেন, ছাড় দিলে তাড়াতাড়ি বিক্রি হয়।</p>}
          </div>
        </div>
        <button className="big sm" style={{ marginTop: 14 }} disabled={!ready || busy} onClick={publish}>বাজারে তুলুন</button>
        {!ready && <p className="note center" style={{ marginTop: 8 }}>{!f.fabricId ? "আগে মাল বেছে দিন" : ai && !confirmed ? "উপরে “ঠিক আছে” চাপুন" : (bulkErr && Number(f.kg) > 0 && Number(f.price) > 0 && f.area ? "ছাড়ের ঘর দুটো ঠিক করুন" : "এখনো বাকি: " + [!(Number(f.kg) > 0) && "পরিমাণ", !(Number(f.price) > 0) && "দাম", !f.area && "জায়গা"].filter(Boolean).join(", "))}</p>}
      </div>
    </>
  );
}
