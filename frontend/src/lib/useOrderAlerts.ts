"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const PREF_KEY = "hospitalia_pref_orderSound";

type AlertKind = "order" | "call";

/**
 * Sound alerts for the staff screen. Browsers only allow audio after a user gesture, so the
 * AudioContext is created on the toggle click (or the first tap/click on the page after a reload).
 * Tones are synthesised with the Web Audio API, so there are no audio files to host.
 */
export function useOrderAlerts() {
  const [enabled, setEnabled] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);

  const ensureContext = useCallback(async () => {
    if (typeof window === "undefined") return null;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!ctxRef.current) ctxRef.current = new Ctor();
    if (ctxRef.current.state === "suspended") {
      try {
        await ctxRef.current.resume();
      } catch {
        /* needs a user gesture */
      }
    }
    const ok = ctxRef.current.state === "running";
    setUnlocked(ok);
    return ok ? ctxRef.current : null;
  }, []);

  const tone = (ctx: AudioContext, freq: number, start: number, duration: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  };

  /** New order: rising two-tone chime. Waiter call: three quick lower beeps (clearly different). */
  const play = useCallback(
    async (kind: AlertKind) => {
      const ctx = await ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime + 0.02;
      if (kind === "order") {
        tone(ctx, 784, t, 0.22);
        tone(ctx, 1175, t + 0.24, 0.42);
      } else {
        tone(ctx, 520, t, 0.14);
        tone(ctx, 520, t + 0.2, 0.14);
        tone(ctx, 520, t + 0.4, 0.14);
      }
    },
    [ensureContext]
  );

  // Restore the saved preference; audio itself stays locked until the next user gesture.
  useEffect(() => {
    try {
      setEnabled(localStorage.getItem(PREF_KEY) === "on");
    } catch {
      /* storage unavailable */
    }
  }, []);

  // After a page reload, the first click/tap anywhere unlocks audio again.
  useEffect(() => {
    if (!enabled || unlocked) return;
    const unlock = () => void ensureContext();
    document.addEventListener("pointerdown", unlock, { once: true });
    document.addEventListener("keydown", unlock, { once: true });
    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
    };
  }, [enabled, unlocked, ensureContext]);

  useEffect(() => () => void ctxRef.current?.close().catch(() => undefined), []);

  const toggle = useCallback(async () => {
    const next = !enabled;
    setEnabled(next);
    try {
      localStorage.setItem(PREF_KEY, next ? "on" : "off");
    } catch {
      /* ignore */
    }
    if (next) await play("order"); // confirmation chime, also unlocks audio inside this click
  }, [enabled, play]);

  return { enabled, unlocked, toggle, play };
}
