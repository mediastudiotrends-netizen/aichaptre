import { supabase } from "@/integrations/supabase/client";
// Benson voice helper.
// Priority: the browser's built-in speech engine (starts instantly, works offline),
// falling back to /api/tts when the browser has no speech engine.
// Only ONE voice can ever play at a time.

let currentAudio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let currentController: AbortController | null = null;
let requestToken = 0;

const VOICE_TUNING: Record<string, { rate: number; pitch: number }> = {
  alloy: { rate: 1, pitch: 1.15 },
  nova: { rate: 1.05, pitch: 1.35 },
  shimmer: { rate: 0.95, pitch: 1.45 },
  echo: { rate: 1, pitch: 0.9 },
  fable: { rate: 1.1, pitch: 1.25 },
};

export function stopSpeaking() {
  requestToken += 1;
  if (typeof window !== "undefined" && window.speechSynthesis) {
    try { window.speechSynthesis.cancel(); } catch { /* ignore */ }
  }
  if (currentController) { currentController.abort(); currentController = null; }
  if (currentAudio) { currentAudio.pause(); currentAudio.src = ""; currentAudio = null; }
  if (currentUrl) { URL.revokeObjectURL(currentUrl); currentUrl = null; }
}

function browserSpeak(text: string, voice: string, lang: string): Promise<boolean> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (!synth) { resolve(false); return; }
    const tune = VOICE_TUNING[voice] ?? VOICE_TUNING.alloy;
    const utter = new SpeechSynthesisUtterance(text.slice(0, 3000));
    utter.lang = lang;
    utter.rate = tune.rate;
    utter.pitch = tune.pitch;
    const voices = synth.getVoices();
    const match = voices.filter((v) => v.lang?.toLowerCase().startsWith(lang.slice(0, 2)));
    if (match.length) {
      const idx = Object.keys(VOICE_TUNING).indexOf(voice);
      utter.voice = match[Math.max(0, idx) % match.length];
    } else if (!voices.length) {
      // Voice list not loaded yet on this device — let the API fallback handle it.
      resolve(false);
      return;
    }
    let settled = false;
    const finish = (ok: boolean) => { if (!settled) { settled = true; resolve(ok); } };
    utter.onend = () => finish(true);
    utter.onerror = () => finish(false);
    try {
      synth.cancel();
      synth.speak(utter);
      // If nothing actually started within a moment, fall back.
      setTimeout(() => { if (!synth.speaking && !synth.pending) finish(false); }, 600);
    } catch { finish(false); }
  });
}

export async function speak(text: string, voice = "alloy", lang?: string): Promise<void> {
  stopSpeaking();
  const myToken = requestToken;
  const clean = text.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, "").trim();
  if (!clean) return;

  const speechLang =
    lang ||
    (typeof document !== "undefined" && document.documentElement.lang) ||
    "ar";
  const langTag = ({ ar: "ar-SA", en: "en-US", fr: "fr-FR", es: "es-ES", tr: "tr-TR", de: "de-DE", it: "it-IT", ro: "ro-RO", ru: "ru-RU", uk: "uk-UA", be: "be-BY", tg: "tg-TJ", fa: "fa-IR", ko: "ko-KR", zh: "zh-CN", ja: "ja-JP" } as Record<string, string>)[speechLang.slice(0, 2)] || speechLang;

  if (typeof window !== "undefined" && window.speechSynthesis) {
    const ok = await browserSpeak(clean, voice, langTag);
    if (myToken !== requestToken) return; // a newer speak() took over
    if (ok) return;
  }

  const controller = new AbortController();
  currentController = controller;
  let res: Response;
  try {
    const { data: { session } } = await supabase.auth.getSession();
    res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
      body: JSON.stringify({ text: clean.slice(0, 2000), voice }),
      signal: controller.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") return;
    throw e;
  }
  if (myToken !== requestToken) return;
  if (!res.ok) throw new Error(await res.text());

  const blob = await res.blob();
  if (myToken !== requestToken) return;

  const url = URL.createObjectURL(blob);
  currentUrl = url;
  const audio = new Audio(url);
  currentAudio = audio;
  currentController = null;
  await new Promise<void>((resolve) => {
    audio.onended = () => {
      if (currentUrl === url) { URL.revokeObjectURL(url); currentUrl = null; }
      if (currentAudio === audio) currentAudio = null;
      resolve();
    };
    audio.onerror = () => resolve();
    audio.play().catch(() => resolve());
  });
}

export const BENSON_VOICES = [
  { id: "alloy", label: "Alloy" },
  { id: "nova", label: "Nova" },
  { id: "shimmer", label: "Shimmer" },
  { id: "echo", label: "Echo" },
  { id: "fable", label: "Fable" },
];
