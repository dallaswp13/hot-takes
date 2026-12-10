"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const supabase = createClient();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${location.origin}/auth/callback` },
    });
    setBusy(false);
    if (error) setErr(error.message); else setSent(true);
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
    setBusy(false);
    if (error) setErr(error.message); else router.replace("/");
  }

  return (
    <main className="min-h-dvh flex flex-col justify-center px-6 pt-[env(safe-area-inset-top)] max-w-sm mx-auto">
      <h1 className="text-4xl font-black tracking-tight">Hot Takes</h1>
      <p className="text-neutral-400 mt-1 mb-8">Beach Long&apos;s food tier list.</p>
      {!sent ? (
        <form onSubmit={send} className="space-y-3">
          <input type="email" required autoComplete="email" placeholder="you@email.com" value={email}
            onChange={(e) => setEmail(e.target.value)} className="input" />
          <button disabled={busy} className="btn w-full">{busy ? "Sending…" : "Email me a sign-in link"}</button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-3">
          <p className="text-sm text-neutral-300">Check <b>{email}</b>. Tap the link, or type the code from the email here (best if you saved the app to your home screen).</p>
          <input inputMode="numeric" autoComplete="one-time-code" placeholder="Code from the email" value={code}
            onChange={(e) => setCode(e.target.value)} className="input tracking-widest text-center text-lg" />
          <button disabled={busy || code.trim().length < 6} className="btn w-full">{busy ? "Checking…" : "Sign in"}</button>
          <button type="button" onClick={() => { setSent(false); setCode(""); }} className="text-sm text-neutral-400 w-full">Use a different email</button>
        </form>
      )}
      {err && <p className="text-red-400 text-sm mt-3">{err}</p>}
    </main>
  );
}
