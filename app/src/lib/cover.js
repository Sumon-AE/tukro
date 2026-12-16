// One full-screen "please wait" cover for the moments the app hands over to someone else (a payment page,
// Google's sign-in) or changes who is signed in, so a wait never looks like a frozen app.
// A cover can be "held" with a tag (cover(title, note, "in")): then it is solid, like the app's start-up screen, so
// nothing that changes underneath shows through, and only release("in") lifts it, once the next screen is drawn
// and has finished sliding in. Without a tag it is a see-through veil (used while a payment page opens).
let timer = 0;
export function cover(title, note = "", hold = "") {
  let el = document.getElementById("pay-cover");
  if (!title) {                              // hide: fade out, then remove
    if (!el || el.classList.contains("gone")) return;
    el.classList.add("gone"); clearTimeout(timer);
    timer = setTimeout(() => { if (el.classList.contains("gone")) el.remove(); }, 260);
    return;
  }
  clearTimeout(timer);
  if (!el) {
    el = document.createElement("div");
    el.id = "pay-cover"; el.className = "pay-cover"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    el.innerHTML = '<div class="pay-box"><span class="pay-brand" aria-hidden="true">টুকরো</span><span class="pay-spin" aria-hidden="true"></span><b></b><small></small></div>';
    document.body.appendChild(el);
  }
  el.classList.remove("gone");
  el.classList.toggle("solid", !!hold);
  el.dataset.hold = hold;
  el.querySelector("b").textContent = title;
  const s = el.querySelector("small"); s.textContent = note; s.hidden = !note;
}
export const held = tag => { const el = document.getElementById("pay-cover"); return !!el && !el.classList.contains("gone") && el.dataset.hold === tag; };
// lift a held cover once the next screen is painted and its slide-in is over, never before
export function release(tag, after = Promise.resolve()) {
  if (!held(tag)) return;
  Promise.resolve(after).catch(() => {}).then(() =>
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { if (held(tag)) cover(""); }, 320))));
}
// coming back with the browser's back button (page restored from cache): never leave a cover up
if (typeof window !== "undefined") window.addEventListener("pageshow", e => { if (e.persisted) document.getElementById("pay-cover")?.remove(); });
