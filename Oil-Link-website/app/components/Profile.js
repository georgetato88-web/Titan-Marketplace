"use client";
import { supabase } from "../lib/supabase";
import { PROVINCES, ROLES } from "../lib/format";
import { Badge, Field, Form, Heading } from "./ui";

export default function Profile({ me, contact, run, say }) {
  function save(v, form) {
    const roles = Object.keys(ROLES).filter((r) => form.elements["role_" + r].checked);
    if (!roles.length) return say("Choose at least one role.", true);
    return run(supabase.rpc("save_business", {
      p_name: v.name, p_town: v.town, p_province: v.province, p_roles: roles,
      p_phone: v.phone, p_reg: v.reg, p_min_litres: Number(v.min || 0),
    }), "Business profile saved.").then(() => false);
  }
  return (
    <section className="panel">
      <Heading title={me ? "Business profile" : "Tell us about your business"}
        text="An administrator verifies each business before it can trade. Changing the name, registration number or adding a role sends it back for review." />
      {me && <p>Verification status: <Badge status={me.status} /></p>}
      <Form onSubmit={save}>
        <Field label="Business name"><input name="name" required minLength={2} maxLength={120} defaultValue={me?.name} /></Field>
        <Field label="Company registration number (optional)"><input name="reg" defaultValue={contact?.registration_number} /></Field>
        <Field label="Contact phone"><input name="phone" type="tel" required defaultValue={contact?.phone} /></Field>
        <Field label="Town"><input name="town" required minLength={2} maxLength={80} defaultValue={me?.town} /></Field>
        <Field label="Province"><select name="province" defaultValue={me?.province}>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Buyers: smallest collection you accept (litres)"><input name="min" type="number" min="0" defaultValue={me?.min_litres ?? 0} /></Field>
        <fieldset className="wide"><legend>What does your business do?</legend>
          {Object.entries(ROLES).map(([key, label]) => <label key={key} className="check"><input type="checkbox" name={"role_" + key} defaultChecked={me?.roles.includes(key)} /> {label}</label>)}
        </fieldset>
        <button className="primary">Save profile</button>
      </Form>
    </section>
  );
}
