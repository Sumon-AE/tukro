import { Fragment, useEffect, useRef, useState } from "react";
import { watchUser, signOut } from "./lib/auth";
import { getProfile, saveProfile, watchListings, watchOrders, watchWants, watchTrades, watchRatings } from "./lib/store";
import { buildInbox } from "./lib/inbox";
import Inbox from "./screens/Inbox";
import { isLive } from "./lib/firebase";
import { LoginSheet, ProfileForm } from "./screens/Profile";
import SellerHome from "./screens/SellerHome";
import Sell from "./screens/Sell";
import Buy from "./screens/Buy";
import Orders from "./screens/Orders";
import Dashboard from "./screens/Dashboard";
import Welcome from "./screens/Welcome";
import { icons, useToast, timeOfDay } from "./ui";
import { bn, num } from "./lib/bn";
import { useBack, exitGuard } from "./lib/back";
import { pending as payPending, done as payDone, clearPay, MSG as PAY_MSG } from "./lib/payreturn";
import { cover, held, release } from "./lib/cover";
import { trustOf, TRUST_RULE } from "./lib/trust";

// a person, like the profile button in bKash and Nagad
const BELL = <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path d="M12 3a6 6 0 0 0-6 6v3.6L4.3 15.4A1 1 0 0 0 5.2 17h13.6a1 1 0 0 0 .9-1.6L18 12.6V9a6 6 0 0 0-6-6Zm-2.4 15.5a2.5 2.5 0 0 0 4.8 0Z" fill="currentColor"/></svg>;
const PERSON = <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="8" r="4.2" fill="currentColor"/><path d="M3.8 21c.6-4.4 4-7 8.2-7s7.6 2.6 8.2 7z" fill="currentColor"/></svg>;

// small helper for remembered choices; localStorage keeps them on this phone, sessionStorage for this visit only.
// Wrapped in try/catch: private windows can refuse storage, and the app must still work.
const store = {
  get(k, visit) { try { return (visit ? sessionStorage : localStorage).getItem(k); } catch { return null; } },
  set(k, v, visit) { try { const s = visit ? sessionStorage : localStorage; v == null ? s.removeItem(k) : s.setItem(k, v); } catch {} }
};

const TABS = {
  seller: [{ id: "home", label: "হোম", icon: icons.home }, { id: "orders", label: "অর্ডার", icon: icons.orders }, { id: "dash", label: "হিসাব", icon: icons.dash }],
  buyer: [{ id: "buy", label: "হোম", icon: icons.home }, { id: "market", label: "বাজার", icon: icons.buy }, { id: "myorders", label: "আমার অর্ডার", icon: icons.orders }]
};

// How deep each screen sits: home and the main tabs first, then inner screens, then the profile
const DEPTH = { home: 0, buy: 0, market: 1, orders: 1, myorders: 1, dash: 1, inbox: 2, sell: 2, profile: 3 };

export default function App() {
  const [user, setUser] = useState(undefined);       // undefined = loading; every visitor gets at least a guest session
  const [profile, setProfile] = useState(undefined);
  const [editing, setEditing] = useState(false);
  const [login, setLogin] = useState(null);          // why we are asking to sign in, or null
  const [after, setAfter] = useState(null);          // what to do once signed in
  // Seller or buyer: picked once on the front door and remembered on this phone. A signed-in
  // person opens straight on their side; switching is on the profile page.
  const savedRole = store.get("tukro-role");
  const [role, setRole] = useState(savedRole === "seller" ? "seller" : "buyer");
  const [screen, setScreen] = useState(savedRole === "seller" ? "home" : "buy");
  const roleKnown = useRef(!!savedRole);
  const [guest, setGuest] = useState(() => store.get("tukro-guest", true) === "1"); // looking around without an account, this visit only
  const [lastRole, setLastRole] = useState(() => store.get("tukro-last-role"));     // someone has signed in on this phone before
  const [skipProfile, setSkipProfile] = useState(false);
  const [seenShown, setSeenShown] = useState(0);     // when the inbox was opened before this time (to mark new notes)
  const [sellCat, setSellCat] = useState("fabric");  // which kind of item the seller is listing
  const [listings, setListings] = useState([]);
  const [sellOrders, setSellOrders] = useState([]);
  const [buyOrders, setBuyOrders] = useState([]);
  const [wants, setWants] = useState([]);     // what buyers are looking for
  const [trades, setTrades] = useState([]);   // finished deals, for the price engine
  const [look] = useState(() => { try { return new URLSearchParams(location.search).get("look") || "bazar"; } catch { return "bazar"; } });

  useEffect(() => watchUser(setUser), []);
  // whose profile is in `profile`: on sign-in the old guest's empty profile is still there for a moment,
  // and must not be taken as "this person has no profile yet"
  const [profileFor, setProfileFor] = useState(null);
  useEffect(() => {
    if (!user) return;
    let live = true;                       // ignore an answer that arrives after the user has changed
    const key = user.uid + (user.anon ? ":guest" : "");
    setProfile(undefined); setProfileFor(null);
    getProfile(user.uid)
      .then(p => { if (live) { setProfile(p); setProfileFor(key); } })
      .catch(() => { if (live) { setProfile(null); setProfileFor(key); } });
    return () => { live = false; };
  }, [user?.uid, user?.anon]);
  useEffect(() => { if (!user) return; return watchListings(setListings); }, [user?.uid]);
  useEffect(() => { if (!user) return; return watchOrders(user.uid, "sellerId", setSellOrders); }, [user?.uid]);
  useEffect(() => { if (!user) return; return watchOrders(user.uid, "buyerId", setBuyOrders); }, [user?.uid]);
  useEffect(() => { if (!user) return; return watchWants(setWants); }, [user?.uid]);
  useEffect(() => { if (!user) return; return watchTrades(setTrades); }, [user?.uid]);
  const [ratings, setRatings] = useState([]);  // buyers' stars for sellers, shown on listings and orders
  useEffect(() => { if (!user) return; return watchRatings(setRatings); }, [user?.uid]);

  const scroller = useRef(null);
  // the start-up mark (index.html) fades out once we know who is signed in
  useEffect(() => {
    if (user === undefined) return;
    const b = document.getElementById("boot"); if (!b) return;
    b.classList.add("gone"); const t = setTimeout(() => b.remove(), 300); return () => clearTimeout(t);
  }, [user]);
  useEffect(() => { scroller.current?.scrollTo(0, 0); }, [screen, role, editing]); // every new screen starts at the top
  // Screen changes slide like a phone app: deeper screens come in from the right, going back comes in from the left
  const viewKey = editing ? "profile" : screen;
  const lastView = useRef(viewKey), dir = useRef("fade");
  if (lastView.current !== viewKey) {
    const a = DEPTH[lastView.current] ?? 1, b = DEPTH[viewKey] ?? 1;
    dir.current = b > a ? "fwd" : b < a ? "back" : "fade";
    lastView.current = viewKey;
  }
  function pickRole(r) {
    setRole(r); setScreen(r === "seller" ? "home" : "buy");
    roleKnown.current = true; store.set("tukro-role", r);
  }
  const signedIn = !!user && !user.anon;
  const atDoor = user !== undefined && !signedIn && !guest;   // not signed in and not just looking: the front door
  const leaveGuest = () => { setGuest(false); store.set("tukro-guest", null, true); setLogin(null); setAfter(null); setEditing(false); };
  // remember that someone signed in here, and on which side, so after logging out only the sign-in is asked
  useEffect(() => { if (signedIn) { store.set("tukro-last-role", role); setLastRole(role); } }, [signedIn, role]);
  // signed in on a new phone: open on the side saved in their profile
  useEffect(() => { if (signedIn && profile?.role && !roleKnown.current) pickRole(profile.role); }, [signedIn, profile]);
  // signed in but no profile yet (checked for this very account): ask the questions once.
  // "auto" marks a form the app opened by itself, so it closes again if the profile turns up after all.
  useEffect(() => {
    if (signedIn && profile === null && profileFor === user.uid && !skipProfile && !editing) setEditing("auto");
    if (editing === "auto" && profile) setEditing(false);
  }, [signedIn, profile, profileFor, skipProfile, user?.uid]);
  // the account is gone (deleted, or signed out somewhere else): close the profile pages and go back to the door
  const wasIn = useRef(false);
  useEffect(() => {
    if (signedIn) { wasIn.current = true; return; }
    if (user === undefined || !wasIn.current) return;
    wasIn.current = false;
    setEditing(false); setAfter(null); setLogin(null); setGuest(false); store.set("tukro-guest", null, true);
  }, [signedIn, user]);
  const home = role === "seller" ? "home" : "buy";
  // Back from a payment page. The payment normally runs in its own window (lib/pay.js), so this window never left
  // the app: the result arrives the moment that window writes it (a "storage" event) or this window is shown again.
  // If the phone opened the payment in this window instead, the result comes in the address (/?paid=ID).
  // Either way: "আমার অর্ডার" in place, the result said at once, never a reload. Closed without a result: say so at
  // once, and keep watching the order for a short while in case the money still arrives.
  const ordersRef = useRef(buyOrders); ordersRef.current = buyOrders;
  const [resume, setResume] = useState(0);            // remounts the screen, so no button stays stuck "busy"
  const watching = useRef(0);
  const showPay = (key, orderId) => {
    cover(""); pickRole("buyer"); setScreen("myorders");
    if (key === "opened") return;                     // the payment window is open: wait on "আমার অর্ডার"
    toast(PAY_MSG[key] || PAY_MSG.payfail);
    clearInterval(watching.current);
    if (key === "paid" || !orderId) return;
    const until = Date.now() + 20000;
    watching.current = setInterval(() => {
      const o = ordersRef.current.find(x => x.id === orderId);
      if (o?.paid) toast(PAY_MSG.paid);
      if (o?.paid || Date.now() > until) clearInterval(watching.current);
    }, 600);
  };
  useEffect(() => {
    if (!signedIn) return;
    const q = new URLSearchParams(location.search);
    const key = ["paid", "paycancel", "payfail"].find(k => q.has(k));
    if (key) { clearPay(); history.replaceState(history.state, "", location.pathname); showPay(key, q.get(key)); }
    const check = force => {
      if (document.hidden && force !== true) return;
      const d = payDone(), p = payPending();
      if (d) { clearPay(); showPay(d.k, d.o); return; }
      if (!p || Date.now() - p.at < 1500) return;     // nothing outstanding, or we are only just leaving for it
      clearPay();
      const o = ordersRef.current.find(x => x.id === p.o);
      showPay(o?.paid ? "paid" : "unfinished", p.o);
    };
    const onStore = e => { if (e.key === "tukro-pay-done" && e.newValue) check(); };   // shown now if on screen, else when the app is shown again
    const onPay = e => { if (e.detail.k !== "opened") clearPay(); showPay(e.detail.k, e.detail.o); };
    const onShow = e => { if (e.persisted) setResume(n => n + 1); check(); };  // restored from cache: unstick buttons
    check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("storage", onStore);
    window.addEventListener("tukro-pay", onPay);
    return () => {
      document.removeEventListener("visibilitychange", check); window.removeEventListener("pageshow", onShow);
      window.removeEventListener("storage", onStore); window.removeEventListener("tukro-pay", onPay);
      clearInterval(watching.current);
    };
  }, [signedIn]);
  // Logging out or in: a solid screen stays until the next screen (the front door, or the signed-in app with this
  // account's profile) is drawn and has finished sliding in, so nothing half-done ever shows.
  const artReady = useRef(null);
  useEffect(() => { if (atDoor) release("out", artReady.current); }, [atDoor]);
  const inReady = signedIn && profileFor === user?.uid;
  const inReadyRef = useRef(false); inReadyRef.current = inReady;
  useEffect(() => { if (inReady) release("in"); }, [inReady]);
  useEffect(() => {
    const f = () => { if (inReadyRef.current) release("in"); };
    window.addEventListener("tukro-held", f); return () => window.removeEventListener("tukro-held", f);
  }, []);
  const logout = () => {
    cover("লগআউট হচ্ছে…", "", "out");
    // the front door's picture, ready before the door shows, so it doesn't pop in afterwards
    const img = new Image(); img.src = `/art/scene-${timeOfDay().art}.webp`;
    artReady.current = Promise.race([img.decode?.() || Promise.resolve(), new Promise(r => setTimeout(r, 1500))]);
    signOut().catch(() => cover(""));
    setTimeout(() => { if (held("out")) cover(""); }, 6000);
  };
  // the phone's back button: closes a sheet, then an inner screen, then home; a guest goes back to
  // the front door; on home (or the door) it asks before leaving the app
  useBack(guest && !signedIn, leaveGuest);
  useBack(!atDoor && screen !== home, () => setScreen(home));
  useBack(!!editing, () => { setEditing(false); setAfter(null); });
  useBack(login !== null, () => { setLogin(null); setAfter(null); });
  const toast = useToast();
  useEffect(() => exitGuard(() => toast("বের হতে আবার Back চাপুন")), []);

  // Selling and ordering need an account and a profile; looking around does not
  const ready = user && !user.anon && profile;
  function needAccount(reason, then) {
    if (ready) return true;
    setAfter(then || role); // by default come back to where they were
    if (!user || user.anon) setLogin(reason); else setEditing(true);
    return false;
  }
  useEffect(() => { // signed in: close the sheet, ask for a profile if there is none, then continue
    if (login === null || !user || user.anon || profile === undefined) return;
    setLogin(null);
    if (profile && after) { go(after); setAfter(null); }
  }, [user, profile, login]);

  const sellerTodo = sellOrders.filter(o => o.status === 0 || o.status === 1 || o.status === 3).length;
  const buyerTodo = buyOrders.filter(o => o.status === 2).length;
  // what to continue with after login: "sell:<cat>" opens the sell screen; anything else just returns
  function go(a) {
    if (a?.startsWith("sell:")) { pickRole("seller"); setSellCat(a.slice(5)); setScreen("sell"); }
    else if (a === "buyer" || a === "seller") { if (a !== role) pickRole(a); }
  }
  const startSell = cat => { if (!needAccount("বিক্রি করতে লগইন করুন। একবার করলেই হবে।", "sell:" + cat)) return; setSellCat(cat); setScreen("sell"); };

  const mine = user ? listings.filter(l => l.sellerId === user.uid) : [];
  if (user === undefined) return (
    <div className="app" data-look={look}><div className="splash"><span className="front-brand">টুকরো</span><span className="splash-dot" /></div></div>
  );
  if (atDoor) return (
    <div className="app" data-look={look}>
      <Welcome lastRole={lastRole} onRole={pickRole} onGuest={r => { pickRole(r); setGuest(true); store.set("tukro-guest", "1", true); }} />
    </div>
  );
  const guestProfile = profile || { name: "", area: "", shop: "" };
  // the inbox: news for this side, and how many are new since the bell was last opened
  const inbox = signedIn ? buildInbox({ role, uid: user.uid, orders: role === "seller" ? sellOrders : buyOrders, wants, listings, notify: profile?.notify || {} }) : [];
  const unread = inbox.filter(n => n.t > (profile?.seenAt || 0)).length;
  const openInbox = () => {
    setEditing(false); setSeenShown(profile?.seenAt || 0); setScreen("inbox");
    const seenAt = Date.now() / 1000;
    if (profile) { setProfile(p => ({ ...p, seenAt })); saveProfile(user.uid, { seenAt }).catch(() => {}); }
  };
  const setNotify = notify => { if (!profile) return; setProfile(p => ({ ...p, notify })); saveProfile(user.uid, { notify }).catch(() => {}); };
  const goFrom = g => g?.startsWith("sell:") ? startSell(g.slice(5)) : setScreen(g || home);
  // three numbers on the profile page, from this person's own listings and orders
  const kgDone = list => list.filter(o => o.status >= 4 && (o.unit || "kg") === "kg").reduce((n, o) => n + (Number(o.qty) || 0), 0);
  const profileStats = role === "seller"
    ? [[bn(mine.filter(l => l.kgLeft > 0).length), "মাল বাজারে"], [bn(sellOrders.filter(o => o.status >= 4).length), "বিক্রি হয়েছে"], [num(kgDone(sellOrders)) + " কেজি", "ঝুট বাঁচালেন"]]
    : [[bn(buyOrders.length), "অর্ডার"], [bn(buyOrders.filter(o => o.status >= 4).length), "হাতে পেয়েছেন"], [num(kgDone(buyOrders)) + " কেজি", "ঝুট কাজে লাগালেন"]];
  const myTrust = trustOf(user?.uid, ratings, trades);
  return (
    <div className="app" data-look={look}>
      <header className="top">
        <button className="brand" onClick={() => { setEditing(false); setScreen(home); }} aria-label="টুকরো, হোমে যান">টুকরো</button>
        <span className={"side side-" + role}>{role === "seller" ? "বিক্রেতা" : "ক্রেতা"}</span>
        {/* a trusted seller wears the badge right beside "বিক্রেতা" */}
        {role === "seller" && signedIn && myTrust.trusted && <span className="side-trust" title={TRUST_RULE}>✓ বিশ্বস্ত</span>}
        {signedIn && <button className="bell-btn" onClick={openInbox} aria-label={unread ? `নোটিফিকেশন, ${bn(unread)}টা নতুন` : "নোটিফিকেশন"}>
          {BELL}{unread > 0 && <span className="dot">{unread > 9 ? "৯+" : bn(unread)}</span>}</button>}
        {signedIn ? <button className="me-btn" onClick={() => setEditing(true)} aria-label="আমার প্রোফাইল">
            {user.photo ? <img src={user.photo} alt="" referrerPolicy="no-referrer" /> : PERSON}</button>
          : <button className="login-btn" onClick={() => needAccount(undefined, "header")}>লগইন</button>}
      </header>
      {!isLive && <div className="mode-bar">লোকাল মোড: ডেটা শুধু এই ব্রাউজারে</div>}

      <div className="stage">
        <section className="screen on" ref={scroller}>
          <div key={viewKey + "-" + resume} className={"view view-" + dir.current}>
          {user === undefined ? <p className="note">লোড হচ্ছে…</p> : editing ? (
            <ProfileForm user={user} initial={profile} role={role} stats={profileStats}
              onLogout={signedIn ? logout : null}
              onSwitch={() => { setEditing(false); pickRole(role === "seller" ? "buyer" : "seller"); }}
              onCancel={profile ? () => setEditing(false) : () => { setEditing(false); setAfter(null); setSkipProfile(true); }}
              onSaved={p => setProfile(p)}
              onDone={p => { setProfile(p); setEditing(false); const a = after; setAfter(null); if (a && a !== "header") go(a); }} />
          ) : <>
            {screen === "home" && <SellerHome profile={guestProfile} guest={!ready} mine={mine} todo={sellerTodo} onSell={startSell} onOrders={() => setScreen("orders")} onDash={() => setScreen("dash")} wants={wants} uid={user?.uid} orders={sellOrders} listings={listings} trades={trades} ratings={ratings} />}
            {screen === "sell" && !ready && <div className="empty">বিক্রি করতে লগইন করুন। <button className="linkish" onClick={() => startSell(sellCat)}>লগইন</button></div>}
            {screen === "sell" && ready && <Sell profile={profile} uid={user.uid} cat={sellCat} setCat={setSellCat} onBack={() => setScreen("home")} listings={listings} trades={trades} wants={wants} />}
            {screen === "orders" && <><h1>অর্ডার</h1><Orders orders={sellOrders} view="seller" ratings={ratings} /></>}
            {screen === "dash" && <Dashboard listings={mine} orders={sellOrders} all={listings} trades={trades} onOrders={() => setScreen("orders")} />}
            {screen === "buy" && <Buy listings={listings} profile={guestProfile} uid={user?.uid} trades={trades} ratings={ratings} wants={wants} needAccount={needAccount} onMarket={() => setScreen("market")} />}
            {screen === "market" && <Buy view="market" listings={listings} profile={guestProfile} uid={user?.uid} trades={trades} ratings={ratings} wants={wants} needAccount={needAccount} />}
            {screen === "inbox" && <Inbox items={inbox} seenAt={seenShown} role={role} notify={profile?.notify || {}} onGo={goFrom} onNotify={setNotify} />}
            {screen === "myorders" && <><h1>আমার অর্ডার</h1><Orders orders={buyOrders} view="buyer" ratings={ratings} /></>}
          </>}
          </div>
        </section>
      </div>

      {(screen !== "sell" || !ready) && !editing && (
        <nav className="nav" aria-label="প্রধান মেনু" style={{ gridTemplateColumns: `repeat(${TABS[role].length + (role === "seller" ? 1 : 0)},1fr)` }}>
          {TABS[role].map((t, i) => (<Fragment key={t.id}>
            {role === "seller" && i === 1 && <button className="fab" onClick={() => startSell("fabric")} aria-label="ছবি তুলে বিক্রি করুন"><span>{icons.camera}</span>বিক্রি</button>}
            <button aria-current={screen === t.id} onClick={() => { setEditing(false); if (screen === t.id) scroller.current?.scrollTo({ top: 0, behavior: "smooth" }); setScreen(t.id); }}>
              <span className="nav-ic">{t.icon}
                {t.id === "orders" && sellerTodo > 0 && <i className="count">{bn(sellerTodo)}</i>}
                {t.id === "myorders" && buyerTodo > 0 && <i className="count">{bn(buyerTodo)}</i>}
              </span>{t.label}
            </button></Fragment>
          ))}
        </nav>
      )}
      {login !== null && <LoginSheet reason={login} onClose={() => { setLogin(null); setAfter(null); }} />}
    </div>
  );
}
