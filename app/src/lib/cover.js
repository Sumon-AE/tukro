// One full-screen "please wait" cover for the moments the app hands over to someone else (a payment page,
// Google's sign-in) or changes who is signed in, so a wait never looks like a frozen app.
export function cover(title, note = "") {
  let el = document.getElementById("pay-cover");
  if (!title) {                              // hide: fade out, then remove
    if (!el) return;
    el.classList.add("gone"); setTimeout(() => el.remove(), 220); return;
  }
  if (!el) {
    el = document.createElement("div");
    el.id = "pay-cover"; el.className = "pay-cover"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    el.innerHTML = '<div class="pay-box"><span class="pay-spin" aria-hidden="true"></span><b></b><small></small></div>';
    document.body.appendChild(el);
  }
  el.classList.remove("gone");
  el.querySelector("b").textContent = title;
  const s = el.querySelector("small"); s.textContent = note; s.hidden = !note;
}
// coming back with the browser's back button (page restored from cache): never leave a cover up
if (typeof window !== "undefined") window.addEventListener("pageshow", () => document.getElementById("pay-cover")?.remove());
