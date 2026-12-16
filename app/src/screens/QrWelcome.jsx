// What a visitor sees after scanning Tukro's QR code (the code opens /?from=qr): put Tukro on the phone as an
// app, or carry on in the browser. Bangla first with a short English line, since judges and guests scan it too.
import { useEffect, useState } from "react";
import { useInstall } from "../lib/install";

const fromQr = () => { try { return new URLSearchParams(location.search).get("from") === "qr"; } catch { return false; } };
const standalone = () => window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;
const ios = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

function clearParam() {
  try {
    const q = new URLSearchParams(location.search); q.delete("from");
    history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : ""));
  } catch { /* keep going */ }
}

export default function QrWelcome() {
  const [open, setOpen] = useState(() => fromQr() && !standalone());
  const [how, setHow] = useState(false);       // no one-tap install here: show the two taps to do it by hand
  const app = useInstall();
  useEffect(() => { if (!fromQr()) return; if (!open) clearParam(); }, [open]);
  if (!open) return null;
  const close = () => setOpen(false);
  const install = async () => {
    if (app.can) { await app.install(); close(); return; }
    setHow(true);
  };
  return (
    <div className="qrw" role="dialog" aria-modal="true" aria-labelledby="qrw-title">
      <div className="qrw-card">
        <img src="/icons/icon-192.png" alt="" className="qrw-icon" />
        <h2 id="qrw-title">টুকরো-তে স্বাগতম</h2>
        <p className="qrw-sub">ঝুট কাপড়ের AI বাজার<small lang="en">AI marketplace for garment waste</small></p>
        {!how ? <>
          <button className="qrw-btn main" onClick={install}>
            <b>ফোনে অ্যাপ হিসেবে রাখুন</b><small lang="en">Install the app</small>
          </button>
          <button className="qrw-btn" onClick={close}>
            <b>ব্রাউজারেই চালান</b><small lang="en">Continue in the browser</small>
          </button>
        </> : <>
          <ol className="qrw-how">
            {ios()
              ? <><li>নিচের <b>শেয়ার ⬆</b> বাটন চাপুন <small lang="en">Tap Share</small></li>
                  <li><b>Add to Home Screen</b> চাপুন</li></>
              : <><li>উপরে ডানে <b>⋮</b> মেনু চাপুন <small lang="en">Tap the ⋮ menu</small></li>
                  <li><b>Install app</b> বা <b>Add to Home screen</b> চাপুন</li></>}
          </ol>
          <button className="qrw-btn main" onClick={close}><b>বুঝেছি, এখন অ্যাপ খুলি</b><small lang="en">Got it, open Tukro</small></button>
        </>}
      </div>
    </div>
  );
}
