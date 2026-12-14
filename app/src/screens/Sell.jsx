import { useEffect, useRef, useState } from "react";
import { fabrics, suggestPrice } from "../data/fabrics";
import { classifyPhoto, parseSpeech, loadFabricModel, modelReady } from "../lib/ai";
import { addListing } from "../lib/store";
import { shrink } from "../lib/image";
import { startWavRecording } from "../lib/wav";
import { bn, money } from "../lib/bn";
import { Swatch, icons, useToast } from "../ui";

const SIZE_BN = { than: "থান", large: "বড় টুকরো", small: "ছোট টুকরো" };
const blank = { fabricId: "", color: "", size: "large", grade: "B", kg: "", price: "", area: "" };

export default function Sell({ profile, uid }) {
  const toast = useToast();
  const fileRef = useRef();
  const [thumb, setThumb] = useState(null);
  const [ai, setAi] = useState(null);         // what the photo model said
  const [scanning, setScanning] = useState(false);
  const [f, setF] = useState({ ...blank, area: profile.area || "" });
  const [said, setSaid] = useState("");
  const [rec, setRec] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));
  const fabric = fabrics.find(x => x.id === f.fabricId);
  const sug = fabric ? suggestPrice(fabric.id, f.size, f.grade) : null;
  useEffect(() => { loadFabricModel().catch(() => {}); }, []); // start downloading our model while the seller gets ready

  const picked = useRef(false); // true once the seller taps a fabric, so a late AI answer won't overwrite it
  async function onPhoto(e) {
    const file = e.target.files?.[0]; if (!file) return;
    const small = await shrink(file, 640); setThumb(await shrink(file, 240, 0.7));
    setScanning(modelReady() ? "look" : "load"); setAi(null); picked.current = false;
    const r = await classifyPhoto(small, u => {       // first our model's answer, then Gemini's
      setScanning(false); setAi(u);
      setF(x => ({ ...x, fabricId: picked.current ? x.fabricId : u.fabricId, color: u.color || x.color, size: u.size, grade: u.grade,
        price: x.price || u.price?.mid || "" }));
    });
    setScanning(false);
    if (!r) toast("ছবি থেকে কাপড় চেনা যায়নি। নিচে নিজে বেছে দিন।");
    e.target.value = "";
  }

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
    const { dataUrl, seconds } = await r.stop();
    if (seconds < 1) { setBusy(false); return toast("খুব ছোট রেকর্ড হয়েছে। চাপ দিয়ে কথা বলুন, শেষ হলে আবার চাপুন।"); }
    const res = await parseSpeech({ audio: dataUrl });
    setBusy(false);
    if (!res) return toast("কথা বোঝা যায়নি, আবার বলুন বা নিচে লিখে দিন।");
    setSaid(res.transcript || "");
    setF(x => ({ ...x, kg: res.kg ?? x.kg, price: res.price ?? x.price, area: res.area || x.area }));
  }


  const ready = f.fabricId && Number(f.kg) > 0 && Number(f.price) > 0 && f.area;
  async function publish() {
    setBusy(true);
    try {
      await addListing({
        sellerId: uid, sellerName: profile.name, shop: profile.shop || profile.name, phone: profile.phone || "",
        fabricId: f.fabricId, fabricBn: fabric.bn, color: f.color || "", size: f.size, grade: f.grade,
        kg: Number(f.kg), price: Number(f.price), area: f.area, thumb, tags: fabric.uses,
        ai: ai ? { fabricId: ai.fabricId, confidence: ai.confidence, how: ai.how, own: ai.own, server: ai.server, finalId: f.fabricId } : null
      });
      toast("লিস্টিং প্রকাশ হয়েছে। ক্রেতারা এখন দেখতে পাবেন।");
      setF({ ...blank, area: profile.area || "" }); setThumb(null); setAi(null); setSaid("");
    } catch (e) { toast("প্রকাশ করা যায়নি: " + e.message); }
    setBusy(false);
  }

  return (
    <>
      <h1>ঝুট বিক্রি করুন</h1>
      <p className="lead">কিছু লিখতে হবে না। ছবি তুলুন, মুখে বলুন।</p>

      <div className={"step" + (f.fabricId ? " done" : "")}>
        <div className="step-head"><span className="step-num">১</span><h2>কাপড়ের ছবি তুলুন</h2></div>
        <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
        {!thumb && <button className="big" onClick={() => fileRef.current.click()}>{icons.camera} ছবি তুলুন</button>}
        {thumb && (
          <div className="scan">
            <Swatch thumb={thumb} />
            <div style={{ flex: 1 }}>
              {scanning ? <div className="scan-text">{scanning === "load" ? "AI মডেল নামছে (শুধু প্রথমবার)…" : "AI কাপড় দেখছে…"}</div> :
                ai ? <dl className="facts">
                  <dt>কাপড়</dt><dd>{fabric ? <>{fabric.bn} {ai.fabricId === f.fabricId && !picked.current &&
                    <span className={"conf" + (ai.how === "check" ? " warn" : "")}>{ai.how === "check" ? "সম্ভবত" : bn(Math.round(ai.confidence * 100)) + "% নিশ্চিত"}</span>}</> : "নিচে বেছে দিন"}</dd>
                  <dt>রঙ</dt><dd>{f.color}</dd>
                  <dt>টুকরো</dt><dd>{SIZE_BN[f.size]}</dd><dt>মান</dt><dd>{f.grade}</dd>
                </dl> : <div className="note">কাপড়ের ধরন নিচে বেছে দিন।</div>}
              <button className="linkish" onClick={() => fileRef.current.click()}>অন্য ছবি দিন</button>
            </div>
          </div>
        )}
        {ai && ai.how === "both" && f.fabricId === ai.fabricId && <p className="note" style={{ marginTop: 8 }}>আমাদের মডেল আর Gemini দুজনেই একই কাপড় বলেছে।</p>}
        {ai && ai.choices.length > 1 && (
          <div className="pick">
            <p className="note">{ai.how === "check" ? "একটু মিলিয়ে নিন। অন্য কাপড় হলে চাপ দিন:" : "ভুল হলে ঠিকটায় চাপ দিন:"}</p>
            <div className="chips">
              {ai.choices.map(id => { const x = fabrics.find(y => y.id === id); return x && (
                <button key={id} className={"chip" + (f.fabricId === id ? " on" : "")}
                  onClick={() => { picked.current = true; setF(v => ({ ...v, fabricId: id, price: suggestPrice(id, v.size, v.grade)?.mid || v.price })); }}>{x.bn}</button>); })}
            </div>
          </div>
        )}
      </div>

      <div className={"step" + (f.kg && f.price ? " done" : "")}>
        <div className="step-head"><span className="step-num">২</span><h2>মুখে বলুন</h2></div>
        <p className="note">যেমন: “দুইশো কেজির মতো আছে, কেজি দুইশো আশি টাকা, মিরপুর দশে”</p>
        <button className={"mic" + (rec ? " listening" : "")} onClick={startVoice} aria-label={rec ? "থামান" : "বলা শুরু করুন"}>{icons.mic}</button>
        <div className="note center">{rec ? "শুনছি… শেষ হলে আবার চাপ দিন" : busy ? "বুঝে নিচ্ছি…" : "চাপ দিয়ে বলুন"}</div>
        {said && <div className="said"><b>আপনি বললেন</b>{said}</div>}
      </div>

      <div className="step">
        <div className="step-head"><span className="step-num">৩</span><h2>মিলিয়ে নিন</h2></div>
        <div className="edit">
          <label>কাপড়
            <select value={f.fabricId} onChange={e => set("fabricId", e.target.value)} style={{ width: "100%", padding: "10px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--surface)", marginTop: 2 }}>
              <option value="">বেছে নিন</option>
              {fabrics.map(x => <option key={x.id} value={x.id}>{x.bn} ({x.en})</option>)}
            </select>
          </label>
          <label>টুকরো
            <div className="pay">{Object.entries(SIZE_BN).map(([k, v]) => <button type="button" key={k} className="chip" aria-pressed={f.size === k} onClick={() => set("size", k)}>{v}</button>)}</div>
          </label>
          <label>মান
            <div className="pay">{["A", "B", "C"].map(g => <button type="button" key={g} className="chip" aria-pressed={f.grade === g} onClick={() => set("grade", g)}>{g}</button>)}</div>
          </label>
          <label>রঙ<input value={f.color} onChange={e => set("color", e.target.value)} /></label>
          <label>পরিমাণ (কেজি)<input value={f.kg} inputMode="numeric" onChange={e => set("kg", e.target.value.replace(/[^\d.]/g, ""))} /></label>
          <label>দাম (প্রতি কেজি, টাকা)<input value={f.price} inputMode="numeric" onChange={e => set("price", e.target.value.replace(/[^\d.]/g, ""))} /></label>
          {sug && <p className="note" style={{ margin: 0 }}>মিরপুরের বাজারদর অনুযায়ী এই কাপড়ের দাম <span className="price">{money(sug.low)}–{bn(sug.high)}</span> প্রতি কেজি।</p>}
          <label>জায়গা<input value={f.area} onChange={e => set("area", e.target.value)} /></label>
        </div>
        <button className="big sm" style={{ marginTop: 14 }} disabled={!ready || busy} onClick={publish}>ঠিক আছে, লিস্টিং প্রকাশ করুন</button>
      </div>
    </>
  );
}
