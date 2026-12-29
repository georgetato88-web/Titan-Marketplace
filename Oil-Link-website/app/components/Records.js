"use client";
import { supabase } from "../lib/supabase";
import { day, downloadCsv, litres, rand, ROLES } from "../lib/format";
import { Badge, Empty, Heading } from "./ui";

function transactions(data) {
  const sales = data.collections.filter((c) => c.confirmed_at).map((c) => {
    const r = data.requests.find((x) => x.id === c.request_id);
    const o = data.offers.find((x) => x.id === r?.accepted_offer_id);
    if (!r || !o) return null;
    return { date: c.confirmed_at, type: "Used oil", from: data.byId[r.seller_id]?.name, to: data.byId[o.buyer_id]?.name, detail: litres(c.actual_litres), amount: Math.round(c.actual_litres * o.price_per_litre * 100) / 100, status: c.payment_status };
  }).filter(Boolean);
  const orders = data.orders.map((o) => ({ date: o.created_at, type: "Fresh oil", from: data.byId[o.supplier_id]?.name, to: data.byId[o.customer_id]?.name, detail: `${o.quantity} × ${o.product_label}`, amount: o.total, status: o.status }));
  return [...sales, ...orders].sort((a, b) => new Date(b.date) - new Date(a.date));
}

export function History({ data }) {
  const rows = transactions(data);
  return (
    <>
      <Heading title="Transaction history" text="Confirmed used-oil sales and fresh-oil orders." />
      {!rows.length ? <Empty>Nothing to show yet.</Empty> : <>
        <button className="ghost" onClick={() => downloadCsv("oil-link-transactions.csv", [["Date", "Type", "From", "To", "Detail", "Amount ZAR", "Status"], ...rows.map((r) => [r.date.slice(0, 10), r.type, r.from, r.to, r.detail, r.amount, r.status])])}>Download spreadsheet (CSV)</button>
        <div className="scroll"><table>
          <thead><tr><th>Date</th><th>Type</th><th>From</th><th>To</th><th>Detail</th><th>Amount</th><th>Status</th></tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}><td>{day(r.date)}</td><td>{r.type}</td><td>{r.from}</td><td>{r.to}</td><td>{r.detail}</td><td>{rand(r.amount)}</td><td>{r.status}</td></tr>)}</tbody>
        </table></div>
      </>}
    </>
  );
}

export function Admin({ data, run }) {
  const list = [...data.businesses].sort((a, b) => (b.status === "pending") - (a.status === "pending"));
  const set = (b, status) => run(supabase.rpc("set_business_status", { p_id: b.id, p_status: status }), `${b.name}: ${status}.`);
  return (
    <>
      <Heading title="Business verification" text="Check the registration details and phone the business before you verify it." />
      {!list.length && <Empty>No businesses yet.</Empty>}
      {list.map((b) => {
        const c = data.contacts.find((x) => x.business_id === b.id);
        return (
          <article className="card" key={b.id}>
            <header><h3>{b.name}</h3><Badge status={b.status} /></header>
            <p>{b.town}, {b.province} · {b.roles.map((r) => ROLES[r]).join(", ")}</p>
            <p className="muted">{c?.email} · {c?.phone} · Reg: {c?.registration_number || "not given"}</p>
            <div className="actions">
              {b.status !== "verified" && <button className="primary" onClick={() => set(b, "verified")}>Verify</button>}
              {b.status !== "suspended" && <button className="ghost" onClick={() => set(b, "suspended")}>Suspend</button>}
            </div>
          </article>
        );
      })}
      <History data={data} />
    </>
  );
}
