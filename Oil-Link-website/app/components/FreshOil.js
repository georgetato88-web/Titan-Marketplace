"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase";
import { day, litres, rand } from "../lib/format";
import { Badge, Empty, Field, Form, Heading } from "./ui";

export function Shop({ me, data, run }) {
  const hasSale = data.requests.some((r) => r.seller_id === me.id && r.status === "completed");
  const products = data.products
    .filter((p) => p.active && p.supplier_id !== me.id && data.byId[p.supplier_id]?.status === "verified")
    .sort((a, b) => a.price / a.pack_litres - b.price / b.pack_litres);
  return (
    <>
      <Heading title="Buy fresh cooking oil" text="Sorted by shelf price per litre, before discounts and delivery." />
      {!products.length && <Empty>No supplier has listed a product yet.</Empty>}
      <div className="grid">
        {products.map((p) => {
          const supplier = data.byId[p.supplier_id];
          const eligible = !p.discount_requires_sale || hasSale;
          return (
            <article className="card" key={p.id}>
              <header><h3>{p.brand} {p.name}</h3></header>
              <p className="price">{rand(p.price)} <span className="muted">/ {litres(p.pack_litres)} · {rand(p.price / p.pack_litres)} per litre</span></p>
              <p className="muted">{supplier.name}, {supplier.town} · {p.vat_included ? "VAT included" : "No VAT charged"} · delivery {rand(p.delivery_fee)} · minimum {p.min_qty} · {p.stock} in stock</p>
              {Number(p.discount_percent) > 0 && <p className={eligible ? "deal" : "muted"}>{Number(p.discount_percent)}% supplier discount{p.discount_requires_sale && (eligible ? " unlocked by your used-oil sale" : " after your first completed used-oil sale")}</p>}
              {p.stock >= p.min_qty ? (
                <Form className="inline" onSubmit={(v) => {
                  const q = Number(v.qty);
                  const total = p.price * q * (1 - (eligible ? p.discount_percent : 0) / 100) + Number(p.delivery_fee);
                  if (!confirm(`Order ${q} × ${p.brand} ${p.name} for about ${rand(total)}, delivery included?`)) return false;
                  return run(supabase.rpc("place_order", { p_product: p.id, p_qty: q, p_address: v.address }), "Order placed.");
                }}>
                  <input name="qty" type="number" min={p.min_qty} max={p.stock} step="1" required placeholder="Qty" aria-label="Quantity" className="short" />
                  <input name="address" required placeholder="Delivery address" aria-label="Delivery address" />
                  <button className="primary">Order</button>
                </Form>
              ) : <p className="warn">Out of stock</p>}
            </article>
          );
        })}
      </div>
    </>
  );
}

export function Catalogue({ me, data, run }) {
  const [edit, setEdit] = useState(null);
  const mine = data.products.filter((p) => p.supplier_id === me.id);
  return (
    <>
      {me.status === "verified" && (
        <section className="panel">
          <Heading title={edit ? "Edit product" : "Add a product"} />
          <Form key={edit?.id ?? "new"} onSubmit={async (v, form) => {
            const ok = await run(supabase.rpc("save_product", {
              p_id: edit?.id ?? null, p_brand: v.brand, p_name: v.name, p_pack: Number(v.pack), p_price: Number(v.price),
              p_vat: form.elements.vat.checked, p_fee: Number(v.fee), p_min: Number(v.min), p_stock: Number(v.stock),
              p_discount: Number(v.discount), p_requires_sale: form.elements.requires.checked, p_active: form.elements.active.checked,
            }), "Product saved.");
            if (ok) setEdit(null);
            return ok;
          }}>
            <Field label="Brand"><input name="brand" required defaultValue={edit?.brand} /></Field>
            <Field label="Product name"><input name="name" required defaultValue={edit?.name} /></Field>
            <Field label="Container size (litres)"><input name="pack" type="number" min="0.1" step="0.1" required defaultValue={edit?.pack_litres} /></Field>
            <Field label="Price per container (R)"><input name="price" type="number" min="0.01" step="0.01" required defaultValue={edit?.price} /></Field>
            <Field label="Delivery fee per order (R)"><input name="fee" type="number" min="0" step="0.01" required defaultValue={edit?.delivery_fee ?? 0} /></Field>
            <Field label="Minimum order (containers)"><input name="min" type="number" min="1" step="1" required defaultValue={edit?.min_qty ?? 1} /></Field>
            <Field label="Stock (containers)"><input name="stock" type="number" min="0" step="1" required defaultValue={edit?.stock ?? 0} /></Field>
            <Field label="Discount % (you fund it)"><input name="discount" type="number" min="0" max="90" step="0.5" required defaultValue={edit?.discount_percent ?? 0} /></Field>
            <label className="check"><input type="checkbox" name="vat" defaultChecked={edit?.vat_included ?? true} /> Price includes VAT (untick if you do not charge VAT)</label>
            <label className="check"><input type="checkbox" name="requires" defaultChecked={edit?.discount_requires_sale} /> Discount only for customers with a completed used-oil sale</label>
            <label className="check"><input type="checkbox" name="active" defaultChecked={edit?.active ?? true} /> Visible to customers</label>
            <div className="actions wide"><button className="primary">Save product</button>{edit && <button type="button" className="ghost" onClick={() => setEdit(null)}>Stop editing</button>}</div>
          </Form>
        </section>
      )}
      <Heading title="My products" />
      {!mine.length && <Empty>No products yet.</Empty>}
      {mine.map((p) => (
        <article className="card row" key={p.id}>
          <div><strong>{p.brand} {p.name}</strong><p className="muted">{litres(p.pack_litres)} · {rand(p.price)} · {p.stock} in stock{!p.active && " · hidden"}</p></div>
          {me.status === "verified" && <button className="ghost" onClick={() => { setEdit(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button>}
        </article>
      ))}
    </>
  );
}

export function Orders({ me, data, run }) {
  const mine = data.orders.filter((o) => o.customer_id === me.id || o.supplier_id === me.id);
  const move = (o, status) => run(supabase.rpc("update_order", { p_order: o.id, p_status: status }), "Order updated.");
  return (
    <>
      <Heading title="Orders" />
      {!mine.length && <Empty>No orders yet.</Empty>}
      {mine.map((o) => {
        const selling = o.supplier_id === me.id;
        const other = data.byId[selling ? o.customer_id : o.supplier_id];
        return (
          <article className="card" key={o.id}>
            <header><h3>#{o.ref} · {o.quantity} × {o.product_label}</h3><Badge status={o.status} /></header>
            <p>{selling ? "Customer" : "Supplier"}: {other?.name ?? "—"} · {day(o.created_at)} · <strong>{rand(o.total)}</strong> (delivery {rand(o.delivery_fee)}{Number(o.discount_percent) > 0 && `, ${Number(o.discount_percent)}% discount`})</p>
            <p className="muted">Deliver to {o.delivery_address}</p>
            <div className="actions">
              {selling && o.status === "placed" && <><button className="primary" onClick={() => move(o, "accepted")}>Accept</button><button className="ghost" onClick={() => move(o, "declined")}>Decline</button></>}
              {selling && o.status === "accepted" && <button className="primary" onClick={() => move(o, "delivered")}>Mark delivered</button>}
              {!selling && o.status === "placed" && <button className="ghost" onClick={() => move(o, "cancelled")}>Cancel order</button>}
              {!selling && o.status === "delivered" && <button className="primary" onClick={() => move(o, "received")}>Confirm received</button>}
            </div>
          </article>
        );
      })}
    </>
  );
}
