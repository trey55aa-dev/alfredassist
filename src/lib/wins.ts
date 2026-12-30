// The Wins Jar — a tactile celebration of wins. Each win drops a colored token
// into a glass jar that fills up over the year. Deliberately playful: this is
// the "look how far you've come" counterweight to the goal lists.
//
// Local-first like everything else: writes to localStorage immediately, syncs
// through SYNCED_KEYS (alfred.wins) so the jar matches on phone and computer.

import { useSyncExternalStore } from "react";

export interface Win {
  id: string;
  /** What you did — "Ran my first 5K", "Closed the credit card". */
  label: string;
  /** Pastel token color (hsl string). Chosen at creation, kept forever. */
  color: string;
  /** Epoch ms when logged. */
  at: number;
}

const KEY = "alfred.wins";
export const WINS_CHANGED = "alfred.wins:changed";

/** Soft pastel token palette — matches the dreamy vibe of the jar. */
export const WIN_COLORS = [
  "hsl(345 80% 78%)", // rose
  "hsl(265 70% 80%)", // lavender
  "hsl(200 75% 78%)", // sky
  "hsl(160 60% 75%)", // mint
  "hsl(42 90% 76%)",  // butter
  "hsl(20 85% 78%)",  // peach
  "hsl(300 60% 82%)", // orchid
];

export function pickWinColor(seed = Date.now()): string {
  return WIN_COLORS[Math.abs(Math.floor(seed)) % WIN_COLORS.length];
}

export function getWins(): Win[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Win[]) : [];
  } catch {
    return [];
  }
}

function writeWins(wins: Win[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(wins));
  } catch {
    /* quota */
  }
  window.dispatchEvent(new Event(WINS_CHANGED));
}

/** Add a win and return its id (so the UI can animate that token's drop). */
export function addWin(label: string, color?: string): string {
  const trimmed = label.trim();
  if (!trimmed) return "";
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `win_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const win: Win = { id, label: trimmed, color: color ?? pickWinColor(), at: Date.now() };
  writeWins([...getWins(), win]);
  return id;
}

export function removeWin(id: string): void {
  writeWins(getWins().filter((w) => w.id !== id));
}

/* ---------- reactive store (mirrors challenge.ts) ---------- */

function subscribe(cb: () => void): () => void {
  window.addEventListener(WINS_CHANGED, cb);
  window.addEventListener("storage", cb);
  window.addEventListener(`alfred.ls:${KEY}`, cb); // cloud-sync adopt
  return () => {
    window.removeEventListener(WINS_CHANGED, cb);
    window.removeEventListener("storage", cb);
    window.removeEventListener(`alfred.ls:${KEY}`, cb);
  };
}

let cachedRaw: string | null = null;
let cachedWins: Win[] = [];

function getSnapshot(): Win[] {
  const raw = typeof window === "undefined" ? null : localStorage.getItem(KEY);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedWins = getWins();
  }
  return cachedWins;
}

/** Reactive wins list — every jar on screen stays in sync as wins are added. */
export function useWins(): Win[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => []);
}
