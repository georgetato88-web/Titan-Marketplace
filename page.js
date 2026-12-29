"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import Auth from "./components/Auth";
import Profile from "./components/Profile";
import { BuyerDesk, Sell } from "./components/UsedOil";
import { Catalogue, Orders, Shop } from "./components/FreshOil";
import { Admin, History } from "./components/Records";
import { Field, Form, Logo } from "./components/ui";

const TABLES = { businesses: "businesses", contacts: "business_private", requests: "collection_requests", addresses: "request_addresses", offers: "offers", collections: "collections", products: "products", orders: "orders", admins: "platform_admins" };

export default function App() {
  const [session, setSession] = useState(undefined);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("home");
  const [authMode, setAuthMode] = useState(null);
  const [recovering, setRecovering] = useState(false);
  const [notice, setNotice] = useState(null);
  const say = useCallback((text, error = false) => setNotice({ text, error }), []);
  const userId = session?.user.id;

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (event === "SIGNED_OUT") { setData(null); setTab("home"); setAuthMode(null); }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    const keys = Object.keys(TABLES);
    const results = await Promise.all(keys.map((k) => supabase.from(TABLES[k]).select("*").order(k === "admins" ? "user_id" : ["contacts"].includes(k) ? "business_id" : ["addresses", "collections"].includes(k) ? "request_id" : "created_at", { ascending: false })));
    const failed = results.find((r) => r.error);
    if (failed) return say("Could not load your data: " + failed.error.message, true);
    const next = Object.fromEntries(keys.map((k, i) => [k, results[i].data]));
    next.byId = Object.fromEntries(next.businesses.map((b) => [b.id, b]));
    next.userId = userId;
    setData(next);
  }, [userId, say]);

  useEffect(() => {
    if (!userId) return;
    load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [userId, load]);

  // Runs one database action, reports the result and refreshes.
  const run = useCallback(async (request, message) => {
    const { error } = await request;
    if (error) say(error.message, true);
    else say(message);
    await load();
    return !error;
  }, [load, say]);

  const ready = data && data.userId === userId;
  const me = ready ? data.businesses.find((b) => b.owner_id === userId) : null;
  const isAdmin = ready && data.admins.length > 0;
  const has = (r) => me?.roles.includes(r);
  const tabs = !session || !ready ? [] : [
    ["home", "Home"],
    has("seller") && ["sell", "Sell used oil"],
    has("buyer") && ["buy", "Buyer desk"],
    has("customer") && ["shop", "Buy fresh oil"],
    has("supplier") && ["products", "My products"],
    (has("customer") || has("supplier")) && ["orders", "Orders"],
    me && ["history", "History"],
    ["profile", "Profile"],
    isAdmin && ["admin", "Admin"],
  ].filter(Boolean);
  const current = tabs.some(([k]) => k === tab) ? tab : "home";
  const go = (t) => { setTab(t); setNotice(null); };
  const props = { me, data, run, say };

  return (
    <main>
      <header className="topbar">
        <button className="brand" onClick={() => { go("home"); setAuthMode(null); }}><Logo /><span>OIL<b>-LINK</b><small>BY TITAN TRADELINK</small></span></button>
        {session ? <button className="ghost light" onClick={() => supabase.auth.signOut()}>Sign out</button> : (
          <div className="actions">
            <button className="ghost light" onClick={() => setAuthMode("signin")}>Sign in</button>
            <button className="primary" onClick={() => setAuthMode("register")}>Register</button>
          </div>
        )}
      </header>
      {tabs.length > 0 && <nav className="tabs" aria-label="Sections">{tabs.map(([k, label]) => <button key={k} className={k === current ? "on" : ""} onClick={() => go(k)}>{label}</button>)}</nav>}
      {session === null && !authMode && <Landing start={() => setAuthMode("register")} signIn={() => setAuthMode("signin")} />}
      <div className="wrap">
        {notice && <p className={notice.error ? "notice error" : "notice"} role="status">{notice.text}</p>}
        {session === null && authMode && <Auth mode={authMode} setMode={setAuthMode} say={say} />}
        {recovering && (
          <section className="panel narrow"><h2>Choose a new password</h2>
            <Form className="form one" onSubmit={async (v) => { const ok = await run(supabase.auth.updateUser({ password: v.password }), "Password changed."); if (ok) setRecovering(false); return ok; }}>
              <Field label="New password"><input name="password" type="password" minLength={8} required autoComplete="new-password" /></Field>
              <button className="primary">Save password</button>
            </Form>
          </section>
        )}
        {session && !ready && <p className="empty">Loading…</p>}
        {ready && !me && !isAdmin && <Profile me={null} {...{ run, say }} />}
        {ready && (me || isAdmin) && <>
          {me && me.status !== "verified" && <p className="notice">{me.status === "pending" ? "Your business is waiting for verification. You can trade once an administrator approves it." : "Your business is suspended. Contact titantradelink@outlook.com."}</p>}
          {current === "home" && <Dashboard {...props} go={go} tabs={tabs} />}
          {current === "sell" && <Sell {...props} />}
          {current === "buy" && <BuyerDesk {...props} />}
          {current === "shop" && <Shop {...props} />}
          {current === "products" && <Catalogue {...props} />}
          {current === "orders" && <Orders {...props} />}
          {current === "history" && <History data={data} />}
          {current === "profile" && <Profile key={me?.id ?? "new"} contact={data.contacts.find((c) => c.business_id === me?.id)} {...props} />}
          {current === "admin" && <Admin {...props} />}
        </>}
      </div>
      <footer><strong>OIL-LINK</strong><p>Titan Tradelink (Pty) Ltd · Inevitably to Succeed</p><small>Payments are made directly between businesses. Support: titantradelink@outlook.com</small></footer>
    </main>
  );
}

function Dashboard({ me, go, tabs }) {
  const text = { sell: "Request a collection and compare offers", buy: "Find sellers, send offers, record collections", shop: "Compare suppliers by price per litre", products: "Manage prices, stock and discounts", orders: "Track deliveries", history: "Review and export your records", admin: "Verify businesses and see all activity", profile: "Business details and roles" };
  return (
    <>
      <div className="heading"><h2>{me ? "Welcome, " + me.name : "Administrator"}</h2><p>What would you like to do today?</p></div>
      <div className="grid">{tabs.slice(1).map(([k, label]) => <button key={k} className="card tile" onClick={() => go(k)}><h3>{label}</h3><p className="muted">{text[k]}</p></button>)}</div>
    </>
  );
}

function Landing({ start, signIn }) {
  return (
    <>
      <section className="hero">
        <p className="eyebrow">SOUTH AFRICA'S COOKING-OIL EXCHANGE</p>
        <h1>Turning every litre into an <span>opportunity.</span></h1>
        <p>Sell used cooking oil to competing buyers and source fresh oil from local suppliers, with every business checked before it trades.</p>
        <div className="actions"><button className="primary" onClick={start}>Register your business</button><button className="ghost light" onClick={signIn}>Sign in</button></div>
      </section>
      <div className="wrap">
        <div className="heading"><h2>How Oil-Link works</h2></div>
        <div className="grid">
          {[["1", "Register", "Add your business and choose your roles. We verify it before you trade."], ["2", "Post or browse", "Request a used-oil collection, or compare fresh-oil products per litre."], ["3", "Compare and accept", "Sellers choose between buyer offers. Suppliers confirm your order."], ["4", "Confirm and record", "Both sides agree the measured litres and keep a clear history."]].map(([n, t, d]) => <article className="card" key={n}><span className="num">{n}</span><h3>{t}</h3><p className="muted">{d}</p></article>)}
        </div>
      </div>
    </>
  );
}
