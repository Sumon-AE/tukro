import { createContext, useContext, useState, useCallback, useRef } from "react";

const swClass = { cotton: "sw-white", cambric: "sw-white", voile: "sw-white", denim: "sw-denim", check: "sw-check", jersey: "sw-black",
  pique: "sw-black", fleece: "sw-maroon", rayon: "sw-floral", georgette: "sw-floral", twill: "sw-yellow", gabardine: "sw-yellow", khadi: "sw-yellow" };
export function Swatch({ fabricId, thumb, style }) {
  return <div className={"swatch " + (thumb ? "" : swClass[fabricId] || "sw-mixed")} style={style}>{thumb && <img src={thumb} alt="" />}</div>;
}

const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(""); const t = useRef();
  const toast = useCallback(m => { setMsg(m); clearTimeout(t.current); t.current = setTimeout(() => setMsg(""), 3200); }, []);
  return <ToastCtx.Provider value={toast}>{children}<div className={"toast" + (msg ? " on" : "")} role="status" aria-live="polite">{msg}</div></ToastCtx.Provider>;
}
export const useToast = () => useContext(ToastCtx);

export const icons = {
  sell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>,
  dash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>,
  buy: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>,
  myorders: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 7h14l-1.5 12h-11z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>,
  camera: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>,
  mic: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>
};
