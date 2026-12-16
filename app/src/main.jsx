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
