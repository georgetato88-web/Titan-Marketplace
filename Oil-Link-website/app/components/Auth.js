"use client";
import { useState } from "react";
import { supabase } from "../lib/supabase";
import { Field, Form } from "./ui";

export default function Auth({ mode, setMode, say }) {
  const [busy, setBusy] = useState(false);
  async function submit({ email, password }) {
    setBusy(true);
    const redirect = window.location.origin;
    let res;
    if (mode === "register") res = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirect } });
    else if (mode === "reset") res = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect });
    else res = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) return say(res.error.message, true);
    if (mode === "register" && !res.data.session) say("Check your email and click the confirmation link, then sign in.");
    if (mode === "reset") say("If that account exists, a password reset link is on its way.");
    return mode !== "signin";
  }
  return (
    <section className="panel narrow">
      <h2>{{ signin: "Sign in", register: "Create your account", reset: "Reset your password" }[mode]}</h2>
      <Form onSubmit={submit} className="form one" key={mode}>
        <Field label="Email"><input name="email" type="email" required autoComplete="email" /></Field>
        {mode !== "reset" && <Field label="Password (at least 8 characters)"><input name="password" type="password" required minLength={8} autoComplete={mode === "register" ? "new-password" : "current-password"} /></Field>}
        <button className="primary" disabled={busy}>{{ signin: "Sign in", register: "Create account", reset: "Send reset link" }[mode]}</button>
      </Form>
      <p className="links">
        {mode !== "signin" && <button onClick={() => setMode("signin")}>I already have an account</button>}
        {mode !== "register" && <button onClick={() => setMode("register")}>Register a business</button>}
        {mode === "signin" && <button onClick={() => setMode("reset")}>Forgot password?</button>}
      </p>
    </section>
  );
}
