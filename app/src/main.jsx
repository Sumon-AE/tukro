import { createRoot } from "react-dom/client";
import "@fontsource/hind-siliguri/400.css";
import "@fontsource/hind-siliguri/500.css";
import "@fontsource/hind-siliguri/600.css";
import "@fontsource/hind-siliguri/700.css";
import "@fontsource/noto-sans-bengali/400.css";
import "@fontsource/noto-sans-bengali/600.css";
import "@fontsource/noto-sans-bengali/700.css";
import "@fontsource/galada/400.css";
import "./proto.css";
import "./app.css";
import "./theme.css";
import "./premium.css";
import App from "./App";
import QrWelcome from "./screens/QrWelcome";
import { ToastProvider } from "./ui";
createRoot(document.getElementById("root")).render(<ToastProvider><App /><QrWelcome /></ToastProvider>);
// Installable app + fast, offline-tolerant start (production only, so local testing always sees fresh code)
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
// An installed app can stay open in the background for days and keep running old code after an update.
// When it comes back to the screen after a few minutes away, it checks for a newer version and, if there is one,
// restarts behind its start-up screen (never in the middle of a payment, a sign-in or a form being typed).
if (import.meta.env.PROD) {
  let away = 0;
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden) { away = Date.now(); return; }
    if (!away || Date.now() - away < 3 * 60 * 1000) return;
    try {
      const busy = document.getElementById("pay-cover") || localStorage.getItem("tukro-pay") || document.activeElement?.matches?.("input,textarea");
      if (busy) return;
      const mine = document.querySelector('script[type="module"][src*="/assets/index-"]')?.getAttribute("src");
      const html = await (await fetch("/", { cache: "no-store" })).text();
      const now = html.match(/\/assets\/index-[\w-]+\.js/)?.[0];
      if (mine && now && mine !== now) location.reload();
    } catch {}
  });
}
