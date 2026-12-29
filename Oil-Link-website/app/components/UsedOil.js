"use client";
import { supabase } from "../lib/supabase";
import { PROVINCES, day, litres, rand, today } from "../lib/format";
import { Badge, Empty, Field, Form, Heading } from "./ui";

export function Sell({ me, data, run }) {
  const mine = data.requests.filter((r) => r.seller_id === me.id);
  return (
    <>
      {me.status === "verified" && (
        <section className="panel">
          <Heading title="Request a collection" text="Verified buyers can see your town and quantity. Your street address is shown only to the buyer you accept." />
          <Form onSubmit={(v) => run(supabase.rpc("create_request", {
            p_litres: Number(v.litres), p_condition: v.condition, p_frequency: v.frequency, p_date: v.date || null,
            p_town: v.town, p_province: v.province, p_address: v.address, p_notes: v.notes,
          }), "Collection request posted.")}>
            <Field label="Estimated litres"><input name="litres" type="number" min="1" step="0.1" required /></Field>
            <Field label="Oil condition"><select name="condition"><option>Unfiltered</option><option>Filtered</option><option>Other</option></select></Field>
            <Field label="How often"><select name="frequency"><option>Once-off</option><option>Weekly</option><option>Fortnightly</option><option>Monthly</option></select></Field>
            <Field label="Preferred date (optional)"><input name="date" type="date" min={today()} /></Field>
            <Field label="Town"><input name="town" required defaultValue={me.town} /></Field>
            <Field label="Province"><select name="province" defaultValue={me.province}>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select></Field>
            <Field label="Collection address" wide><input name="address" required /></Field>
            <Field label="Notes (optional)" wide><input name="notes" maxLength={500} /></Field>
            <button className="primary">Post request</button>
          </Form>
        </section>
      )}
      <Heading title="My collection requests" />
      {!mine.length && <Empty>No requests yet.</Empty>}
      {mine.map((r) => <Request key={r.id} r={r} data={data} run={run} />)}
    </>
  );
}

function Request({ r, data, run }) {
  const offers = data.offers.filter((o) => o.request_id === r.id && (r.status === "open" ? o.status === "pending" : o.status === "accepted"));
  const col = data.collections.find((c) => c.request_id === r.id);
  return (
    <article className="card">
      <header><h3>#{r.ref} · {litres(r.litres)} · {r.town}</h3><Badge status={r.status} /></header>
      <p className="muted">{r.condition}, {r.frequency.toLowerCase()} · preferred {day(r.preferred_date)}</p>
      {r.status === "open" && !offers.length && <Empty>Waiting for offers.</Empty>}
      {offers.map((o) => {
        const buyer = data.byId[o.buyer_id];
        const expired = new Date(o.expires_at) < new Date();
        return (
          <div className="row" key={o.id}>
            <div>
              <strong>{rand(o.price_per_litre)} per litre</strong> <span className="muted">about {rand(o.price_per_litre * r.litres)}</span>
              <p>{buyer?.name ?? "Buyer"}{buyer && `, ${buyer.town}`} · collects {day(o.collection_date)} · {o.terms}</p>
              {r.status === "open" && <p className="muted">{expired ? "Offer expired" : "Valid until " + day(o.expires_at)}</p>}
            </div>
            {r.status === "open" && !expired && <button className="primary" onClick={() => confirm("Accept this offer? The other offers will be declined.") && run(supabase.rpc("accept_offer", { p_offer: o.id }), "Offer accepted.")}>Accept</button>}
          </div>
        );
      })}
      {col && <p>Measured: <strong>{litres(col.actual_litres)}</strong>{offers[0] && <> · due <strong>{rand(col.actual_litres * offers[0].price_per_litre)}</strong></>} · payment {col.payment_status}</p>}
      {col?.dispute_reason && <p className="warn">Disputed: {col.dispute_reason}</p>}
      <div className="actions">
        {r.status === "open" && <button className="ghost" onClick={() => confirm("Cancel this request?") && run(supabase.rpc("cancel_request", { p_id: r.id }), "Request cancelled.")}>Cancel request</button>}
        {r.status === "measured" && <>
          <button className="primary" onClick={() => run(supabase.rpc("review_collection", { p_request: r.id, p_confirm: true, p_reason: null }), "Quantity confirmed.")}>Confirm quantity</button>
          <button className="ghost" onClick={() => { const why = prompt("What is wrong with the measured quantity?"); if (why) run(supabase.rpc("review_collection", { p_request: r.id, p_confirm: false, p_reason: why }), "Dispute recorded."); }}>Dispute</button>
        </>}
        {r.status === "completed" && col?.payment_status === "unpaid" && <button className="primary" onClick={() => confirm("Confirm that you have received payment?") && run(supabase.rpc("mark_paid", { p_request: r.id }), "Payment recorded.")}>Mark payment received</button>}
      </div>
    </article>
  );
}

export function BuyerDesk({ me, data, run }) {
  const open = data.requests
    .filter((r) => r.status === "open" && r.seller_id !== me.id)
    // own province first, then requests that meet the minimum quantity
    .sort((a, b) => (b.province === me.province) - (a.province === me.province) || (b.litres >= me.min_litres) - (a.litres >= me.min_litres));
  const mine = data.offers.filter((o) => o.buyer_id === me.id && o.status === "accepted");
  return (
    <>
      <Heading title="My collections" text="Offers that sellers accepted." />
      {!mine.length && <Empty>No accepted offers yet.</Empty>}
      {mine.map((o) => {
        const r = data.requests.find((x) => x.id === o.request_id);
        if (!r) return null;
        const col = data.collections.find((c) => c.request_id === r.id);
        const address = data.addresses.find((a) => a.request_id === r.id)?.address;
        return (
          <article className="card" key={o.id}>
            <header><h3>#{r.ref} · {data.byId[r.seller_id]?.name ?? "Seller"}</h3><Badge status={r.status} /></header>
            <p>{address}, {r.town} · {day(o.collection_date)} · {rand(o.price_per_litre)} per litre</p>
            {col && <p>Measured {litres(col.actual_litres)} · {rand(col.actual_litres * o.price_per_litre)} · payment {col.payment_status}</p>}
            {col?.dispute_reason && <p className="warn">Seller disputes: {col.dispute_reason}</p>}
            {["accepted", "measured", "disputed"].includes(r.status) && (
              <Form className="inline" onSubmit={(v) => run(supabase.rpc("record_collection", { p_request: r.id, p_litres: Number(v.litres) }), "Quantity recorded. The seller must now confirm it.")}>
                <input name="litres" type="number" min="0.1" step="0.1" required placeholder="Measured litres" aria-label="Measured litres" />
                <button className="primary">{col ? "Correct quantity" : "Record collection"}</button>
              </Form>
            )}
          </article>
        );
      })}
      <Heading title="Open requests" text="Sellers in your province are listed first." />
      {!open.length && <Empty>No open requests right now.</Empty>}
      {open.map((r) => {
        const offer = data.offers.find((o) => o.request_id === r.id && o.buyer_id === me.id && o.status === "pending");
        return (
          <article className="card" key={r.id}>
            <header><h3>#{r.ref} · {litres(r.litres)} · {r.town}, {r.province}</h3>{r.litres < me.min_litres && <span className="badge">below your minimum</span>}</header>
            <p className="muted">{data.byId[r.seller_id]?.name} · {r.condition}, {r.frequency.toLowerCase()} · preferred {day(r.preferred_date)}{r.notes && " · " + r.notes}</p>
            {offer && <p>Your offer: <strong>{rand(offer.price_per_litre)} per litre</strong>, valid until {day(offer.expires_at)}. A new offer replaces it.</p>}
            <Form className="inline" onSubmit={(v) => run(supabase.rpc("make_offer", { p_request: r.id, p_price: Number(v.price), p_date: v.date, p_terms: v.terms, p_valid_days: Number(v.days) }), "Offer sent.")}>
              <input name="price" type="number" min="0.01" step="0.01" required placeholder="Rand per litre" aria-label="Rand per litre" />
              <label>Collect on <input name="date" type="date" min={today()} required /></label>
              <input name="terms" required maxLength={500} placeholder="Terms, e.g. EFT on collection" aria-label="Terms" />
              <label>Valid <input name="days" type="number" min="1" max="30" defaultValue="7" className="short" /> days</label>
              <button className="primary">Send offer</button>
            </Form>
          </article>
        );
      })}
    </>
  );
}
