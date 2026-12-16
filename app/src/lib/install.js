// "Install as an app": Chrome offers this once the app qualifies (manifest + service worker). We catch its offer
// early and show our own button in the profile, so a trader can put Tukro on the home screen in one tap.
import { useEffect, useState } from "react";

let offer = null;
const subs = new Set();
const tell = () => subs.forEach(f => f());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); offer = e; tell(); });
  window.addEventListener("appinstalled", () => { offer = null; tell(); });
}
const installed = () => typeof window !== "undefined" &&
  (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true);

export function useInstall() {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump(n => n + 1); subs.add(f); return () => subs.delete(f); }, []);
  return {
    can: !!offer && !installed(),
    install: async () => {
      if (!offer) return false;
      const o = offer; offer = null; tell();
      o.prompt();
      const r = await o.userChoice.catch(() => ({}));
      return r.outcome === "accepted";
    }
  };
}
