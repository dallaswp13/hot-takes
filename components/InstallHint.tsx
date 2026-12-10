"use client";
import { useEffect, useState } from "react";

type PromptEvent = Event & { prompt: () => Promise<void> };

/** Nudges people to save the app to their home screen, once, until dismissed. */
export default function InstallHint() {
  const [show, setShow] = useState<"ios" | "android" | null>(null);
  const [evt, setEvt] = useState<PromptEvent | null>(null);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
    let dismissed = false;
    try { dismissed = localStorage.getItem("ht-install-dismissed") === "1"; } catch {}
    if (standalone || dismissed) return;
    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) setShow("ios");
    const onPrompt = (e: Event) => { e.preventDefault(); setEvt(e as PromptEvent); setShow("android"); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (!show) return null;
  const close = () => { try { localStorage.setItem("ht-install-dismissed", "1"); } catch {} setShow(null); };
  return (
    <div className="card p-4 flex gap-3 items-start border-orange-500/40">
      <span className="text-2xl">📲</span>
      <div className="flex-1 text-sm">
        <div className="font-bold">Put Hot Takes on your home screen</div>
        {show === "ios" ? (
          <p className="text-neutral-400 mt-1">In Safari, tap <b>Share</b> (the square with the arrow), then <b>Add to Home Screen</b>. Sign in there with the code from your email.</p>
        ) : (
          <button onClick={async () => { await evt?.prompt(); close(); }} className="btn text-xs py-2 mt-2">Install</button>
        )}
      </div>
      <button onClick={close} className="text-neutral-500 px-1" aria-label="Dismiss">✕</button>
    </div>
  );
}
