import { useEffect, useState } from "react";
import { watchUser, signOut } from "./lib/auth";
import { getProfile, watchListings, watchOrders } from "./lib/store";
import { isLive } from "./lib/firebase";
import { SignIn, ProfileForm } from "./screens/Profile";
import Sell from "./screens/Sell";
import Buy from "./screens/Buy";
import Orders from "./screens/Orders";
import Dashboard from "./screens/Dashboard";
import { icons } from "./ui";

const TABS = {
  seller: [{ id: "sell", label: "বিক্রি করুন" }, { id: "dash", label: "আমার হিসাব" }],
  buyer: [{ id: "buy", label: "কাপড় খুঁজুন" }, { id: "myorders", label: "আমার অর্ডার" }]
};

export default function App() {
  const [user, setUser] = useState(undefined);       // undefined = loading
  const [profile, setProfile] = useState(undefined);
  const [editing, setEditing] = useState(false);
  const [role, setRole] = useState("seller");
  const [screen, setScreen] = useState("sell");
  const [listings, setListings] = useState([]);
  const [sellOrders, setSellOrders] = useState([]);
  const [buyOrders, setBuyOrders] = useState([]);

  useEffect(() => watchUser(setUser), []);
  useEffect(() => {
    if (!user) { setProfile(user === null ? null : undefined); return; }
    getProfile(user.uid).then(p => { setProfile(p); if (p?.role) pickRole(p.role); });
  }, [user]);
  useEffect(() => { if (!user) return; return watchListings(setListings); }, [user]);
  useEffect(() => { if (!user) return; return watchOrders(user.uid, "sellerId", setSellOrders); }, [user]);
  useEffect(() => { if (!user) return; return watchOrders(user.uid, "buyerId", setBuyOrders); }, [user]);

  function pickRole(r) { setRole(r); setScreen(r === "seller" ? "sell" : "buy"); }
  const sellerWaiting = sellOrders.some(o => o.status === 0 || o.status === 1 || o.status === 3);
  const buyerWaiting = buyOrders.some(o => o.status === 2);

  let body;
  if (user === undefined || (user && profile === undefined)) body = <section className="screen on"><p className="note">লোড হচ্ছে…</p></section>;
  else if (!user) body = <SignIn />;
  else if (!profile || editing) body = <ProfileForm user={user} initial={profile} onDone={p => { setProfile(p); setEditing(false); pickRole(p.role); }} />;

  return (
    <div className="app">
      <header className="top">
        <span className="brand">টুকরো</span>
        {profile && <button className="who-me" onClick={() => setEditing(true)}>{profile.shop || profile.name}<br />{profile.area}</button>}
      </header>
      {!isLive && <div className="mode-bar">লোকাল মোড: ডেটা শুধু এই ব্রাউজারে</div>}
      {body ? <div className="stage">{body}</div> : <>
        <div className="rolebar">
          <span>আপনি এখন</span>
          <div className="seg" role="group" aria-label="ভূমিকা বেছে নিন">
            <button aria-pressed={role === "seller"} onClick={() => pickRole("seller")}>বিক্রেতা{sellerWaiting && role !== "seller" && <i className="dot" />}</button>
            <button aria-pressed={role === "buyer"} onClick={() => pickRole("buyer")}>ক্রেতা{buyerWaiting && role !== "buyer" && <i className="dot" />}</button>
          </div>
        </div>
        <div className="stage">
          <section className="screen on">
            {screen === "sell" && <Sell profile={profile} uid={user.uid} />}
            {screen === "dash" && <Dashboard listings={listings.filter(l => l.sellerId === user.uid)} orders={sellOrders} />}
            {screen === "buy" && <Buy listings={listings} profile={profile} uid={user.uid} />}
            {screen === "myorders" && <><h1>আমার অর্ডার</h1><Orders orders={buyOrders} view="buyer" /></>}
            <p className="proto"><button className="linkish" onClick={signOut}>লগআউট</button></p>
          </section>
        </div>
        <nav className="nav" aria-label="প্রধান মেনু">
          {TABS[role].map(t => (
            <button key={t.id} aria-current={screen === t.id} onClick={() => setScreen(t.id)}>
              {icons[t.id]}{t.label}
              {t.id === "dash" && sellerWaiting && <i className="dot" />}
              {t.id === "myorders" && buyerWaiting && <i className="dot" />}
            </button>
          ))}
        </nav>
      </>}
    </div>
  );
}
