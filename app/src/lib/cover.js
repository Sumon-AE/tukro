// One full-screen "please wait" cover for the moments the app hands over to someone else (a payment page,
// Google's sign-in) or changes who is signed in, so a wait never looks like a frozen app.
// A cover can be "held" with a tag (cover(title, note, "in")): then it is solid, like the app's start-up screen, so
// nothing that changes underneath shows through, and only release("in") lifts it, once the next screen is drawn
// and has finished sliding in. Without a tag it is a see-through veil (used while a payment page opens).
// `action` ({ label, onClick }) adds one button under the words, such as "বাতিল করুন" while Google's page is open.
let timer = 0;
export function cover(title, note = "", hold = "", action = null) {
  let el = document.getElementById("pay-cover");
  if (!title) {                              // hide: fade out, then remove
    if (!el || el.classList.contains("gone")) return;
    el.classList.add("gone"); clearTimeout(timer);
    timer = setTimeout(() => { if (el.classList.contains("gone")) el.remove(); }, 260);
    return;
  }
  clearTimeout(timer);
  // fade in only when it appears; a cover already up (a light veil turning solid, new words) changes in place,
  // so the screen underneath never shows through for a moment
  const fresh = !el || el.classList.contains("gone");
  if (!el) {
    el = document.createElement("div");
    el.id = "pay-cover"; el.className = "pay-cover"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    el.innerHTML = '<div class="pay-box"><span class="pay-brand" aria-hidden="true">টুকরো</span><span class="pay-spin" aria-hidden="true"></span><b></b><small></small><button type="button" class="pay-act" hidden></button></div>';
    document.body.appendChild(el);
  }
  el.classList.remove("gone");
  if (fresh) { el.classList.remove("fresh"); void el.offsetWidth; el.classList.add("fresh"); } else el.classList.remove("fresh");
  el.classList.toggle("solid", !!hold);
  el.dataset.hold = hold;
  el.querySelector("b").textContent = title;
  const s = el.querySelector("small"); s.textContent = note; s.hidden = !note;
  const btn = el.querySelector(".pay-act");
  btn.hidden = !action; btn.textContent = action?.label || ""; btn.onclick = action ? () => action.onClick() : null;
}
export const held = tag => { const el = document.getElementById("pay-cover"); return !!el && !el.classList.contains("gone") && el.dataset.hold === tag; };
// pictures on the new screen (the account photo, listing photos) that are still loading: wait for them a little,
// so they don't pop in just after the cover lifts
const pictures = () => Promise.race([
  Promise.all([...document.querySelectorAll(".app img")].filter(i => !i.complete && i.getBoundingClientRect().top < innerHeight)
    .map(i => new Promise(r => { i.addEventListener("load", r, { once: true }); i.addEventListener("error", r, { once: true }); }))),
  new Promise(r => setTimeout(r, 900))
]);
// lift a held cover once the next screen is painted, its pictures are in and its slide-in is over, never before
export function release(tag, after = Promise.resolve()) {
  if (!held(tag)) return;
  Promise.resolve(after).catch(() => {}).then(() =>
    requestAnimationFrame(() => requestAnimationFrame(() => pictures().then(() =>
      setTimeout(() => { if (held(tag)) cover(""); }, 300)))));
}
// coming back with the browser's back button (page restored from cache): never leave a cover up
if (typeof window !== "undefined") window.addEventListener("pageshow", e => { if (e.persisted) document.getElementById("pay-cover")?.remove(); });
