import { Fragment, useEffect, useRef, useState } from "react";
import { watchUser, signOut } from "./lib/auth";
import { getProfile, watchListings, watchOrders, watchWants, watchTrades } from "./lib/store";
import { isLive } from "./lib/firebase";
import { LoginSheet, ProfileForm } from "./screens/Profile";
import SellerHome from "./screens/SellerHome";
import Sell from "./screens/Sell";
import Buy from "./screens/Buy";
import Orders from "./screens/Orders";
import Dashboard from "./screens/Dashboard";
import { icons } from "./ui";
import { bn } from "./lib/bn";

const TABS = {
  seller: [{ id: "home", label: "হোম", icon: icons.home }, { id: "orders", label: "অর্ডার", icon: icons.orders }, { id: "dash", label: "হিসাব", icon: icons.dash }],
  buyer: [{ id: "buy", label: "বাজার", icon: icons.buy }, { id: "myorders", label: "আমার অর্ডার", icon: icons.orders }]
};

export default function App() {
  const [user, setUser] = useState(undefined);       // undefined = loading; every visitor gets at least a guest session
  const [profile, setProfile] = useState(undefined);
  const [editing, setEditing] = useState(false);
  const [login, setLogin] = useState(null);          // why we are asking to sign in, or null
  const [after, setAfter] = useState(null);          // what to do once signed in
  const [role, setRole] = useState("buyer");
  const [screen, setScreen] = useState("buy");
  const [sellCat, setSellCat] = useState("fabric");  // which kind of item the seller is listing
  const [listings, setListings] = useState([]);
  const [sellOrders, setSellOrders] = useState([]);
  const [buyOrders, setBuyOrders] = useState([]);
  const [wants, setWants] = useState([]);     // what buyers are looking for
  const [trades, setTrades] = useState([]);   // finished deals, for the price engine
  const [look] = useState(() => { try { return new URLSearchParams(location.search).get("look") || "bazar"; } catch { return "bazar"; } });

  useEffect(() => watchUser(setUser), []);
  useEffect(() => {
    if (!user) return;
    setProfile(undefined);
    getProfile(user.uid).then(p => { setProfile(p); if (p?.role) pickRole(p.role); });
  }, [user?.uid, user?.anon]);
  useEffect(() => { if (!user) return; return watchListings(setListings); }, [user?.uid]);
  useEffect(() => { if (!user) return; return watchOrders(user.uid, "sellerId", setSellOrders); }, [user?.uid]);
  useEffect(() => { if (!user) return; return watchOrders(user.uid, "buyerId", setBuyOrders); }, [user?.uid]);
  useEffect(() => { if (!user) return; return watchWants(setWants); }, [user?.uid]);
  useEffect(() => { if (!user) return; return watchTrades(setTrades); }, [user?.uid]);

  const scroller = useRef(null);
  useEffect(() => { scroller.current?.scrollTo(0, 0); }, [screen, role, editing]); // every new screen starts at the top
  function pickRole(r) { setRole(r); setScreen(r === "seller" ? "home" : "buy"); }

  // Selling and ordering need an account and a profile; looking around does not
  const ready = user && !user.anon && profile;
  function needAccount(reason, then) {
    if (ready) return true;
    setAfter(then || role); // by default come back to where they were
    if (!user || user.anon) setLogin(reason); else setEditing(true);
    return false;
  }
  useEffect(() => { // signed in: close the sheet, ask for a profile if there is none, then continue
    if (!login || !user || user.anon || profile === undefined) return;
    setLogin(null);
    if (!profile) setEditing(true); else if (after) { go(after); setAfter(null); }
  }, [user, profile, login]);

  const sellerTodo = sellOrders.filter(o => o.status === 0 || o.status === 1 || o.status === 3).length;
  const buyerTodo = buyOrders.filter(o => o.status === 2).length;
  // what to continue with after login: "sell:<cat>" opens the sell screen; anything else just returns
  function go(a) {
    if (a?.startsWith("sell:")) { setRole("seller"); setSellCat(a.slice(5)); setScreen("sell"); }
    else if (a === "buyer" || a === "seller") { if (a !== role) pickRole(a); }
  }
  const startSell = cat => { if (!needAccount("বিক্রি করতে লগইন করুন। একবার করলেই হবে।", "sell:" + cat)) return; setSellCat(cat); setScreen("sell"); };

  const mine = user ? listings.filter(l => l.sellerId === user.uid) : [];
  const guestProfile = profile || { name: "", area: "", shop: "" };
  return (
    <div className="app" data-look={look}>
      <header className="top">
        <span className="brand">টুকরো</span>
        {profile?.area && <span className="loc">{icons.pin}{profile.area}</span>}
        {!profile?.area && <span className="loc" />}
        <div className="role" role="group" aria-label="আপনি এখন">
          <button aria-pressed={role === "seller"} onClick={() => pickRole("seller")}>বিক্রেতা{sellerTodo > 0 && role !== "seller" && <i className="dot" />}</button>
          <button aria-pressed={role === "buyer"} onClick={() => pickRole("buyer")}>ক্রেতা{buyerTodo > 0 && role !== "buyer" && <i className="dot" />}</button>
        </div>
        {ready ? <button className="avatar" onClick={() => setEditing(true)} aria-label={"প্রোফাইল: " + (profile.shop || profile.name)}>{(profile.shop || profile.name || "?").trim()[0]}</button>
          : <button className="login-btn" onClick={() => needAccount(undefined, "header")}>লগইন</button>}
      </header>
      {!isLive && <div className="mode-bar">লোকাল মোড: ডেটা শুধু এই ব্রাউজারে</div>}

      <div className="stage">
        <section className="screen on" ref={scroller}>
          {user === undefined ? <p className="note">লোড হচ্ছে…</p> : editing ? (
            <ProfileForm user={user} initial={profile} onLogout={ready ? signOut : null} onCancel={profile ? () => setEditing(false) : () => { setEditing(false); setAfter(null); }}
              roleHint={after?.startsWith("sell:") ? "seller" : role}
              onDone={p => { const first = !profile; setProfile(p); setEditing(false); const a = after; setAfter(null); if (a && a !== "header") go(a); else if (first) pickRole(p.role); }} />
          ) : <>
            {screen === "home" && <SellerHome profile={guestProfile} guest={!ready} mine={mine} todo={sellerTodo} onSell={startSell} onOrders={() => setScreen("orders")} onDash={() => setScreen("dash")} wants={wants} uid={user?.uid} orders={sellOrders} listings={listings} trades={trades} />}
            {screen === "sell" && ready && <Sell profile={profile} uid={user.uid} cat={sellCat} setCat={setSellCat} onBack={() => setScreen("home")} listings={listings} trades={trades} wants={wants} />}
            {screen === "orders" && <><h1>অর্ডার</h1><Orders orders={sellOrders} view="seller" /></>}
            {screen === "dash" && <Dashboard listings={mine} orders={sellOrders} all={listings} onOrders={() => setScreen("orders")} />}
            {screen === "buy" && <Buy listings={listings} profile={guestProfile} uid={user?.uid} trades={trades} wants={wants} needAccount={needAccount} />}
            {screen === "myorders" && <><h1>আমার অর্ডার</h1><Orders orders={buyOrders} view="buyer" /></>}
          </>}
        </section>
      </div>

      {screen !== "sell" && !editing && (
        <nav className="nav" aria-label="প্রধান মেনু" style={{ gridTemplateColumns: `repeat(${TABS[role].length + (role === "seller" ? 1 : 0)},1fr)` }}>
          {TABS[role].map((t, i) => (<Fragment key={t.id}>
            {role === "seller" && i === 1 && <button className="fab" onClick={() => startSell("fabric")} aria-label="ছবি তুলে বিক্রি করুন"><span>{icons.camera}</span>বিক্রি</button>}
            <button aria-current={screen === t.id} onClick={() => setScreen(t.id)}>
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
