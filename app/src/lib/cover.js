// One full-screen "please wait" cover for the moments the app hands over to someone else (a payment page,
// Google's sign-in) or changes who is signed in, so a wait never looks like a frozen app.
// A cover can be "held" with a tag (cover(title, note, "in")): then only release("in") lifts it, once the app
// has really drawn the next screen, so nothing half-finished shows through in between.
let timer = 0;
export function cover(title, note = "", hold = "") {
  let el = document.getElementById("pay-cover");
  if (!title) {                              // hide: fade out, then remove
    if (!el || el.classList.contains("gone")) return;
    el.classList.add("gone"); clearTimeout(timer);
    timer = setTimeout(() => { if (el.classList.contains("gone")) el.remove(); }, 220);
    return;
  }
  clearTimeout(timer);
  if (!el) {
    el = document.createElement("div");
    el.id = "pay-cover"; el.className = "pay-cover"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    el.innerHTML = '<div class="pay-box"><span class="pay-spin" aria-hidden="true"></span><b></b><small></small></div>';
    document.body.appendChild(el);
  }
  el.classList.remove("gone");
  el.dataset.hold = hold;
  el.querySelector("b").textContent = title;
  const s = el.querySelector("small"); s.textContent = note; s.hidden = !note;
}
export const held = tag => document.getElementById("pay-cover")?.dataset.hold === tag;
// lift a held cover after the next screen has been painted (two frames), never before
export function release(tag) {
  if (!held(tag)) return;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (held(tag)) cover(""); }));
}
// coming back with the browser's back button (page restored from cache): never leave a cover up
if (typeof window !== "undefined") window.addEventListener("pageshow", e => { if (e.persisted) document.getElementById("pay-cover")?.remove(); });
