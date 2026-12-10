// Shared play-session timer state (device-local only, no tracking).
const DEADLINE = "aic_session_deadline";
const TOTAL = "aic_session_total_min";
export const TIMER_EVENT = "aic-session-timer";

export type SessionState = { deadline: number | null; totalMin: number };

export function readSession(): SessionState {
  if (typeof window === "undefined") return { deadline: null, totalMin: 0 };
  const d = Number(localStorage.getItem(DEADLINE) || 0);
  const m = Number(localStorage.getItem(TOTAL) || 0);
  if (!d || d <= Date.now()) return { deadline: null, totalMin: m };
  return { deadline: d, totalMin: m };
}

export function startSession(minutes: number) {
  if (typeof window === "undefined") return;
  localStorage.setItem(DEADLINE, String(Date.now() + minutes * 60000));
  localStorage.setItem(TOTAL, String(minutes));
  window.dispatchEvent(new CustomEvent(TIMER_EVENT));
}

export function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(DEADLINE);
  window.dispatchEvent(new CustomEvent(TIMER_EVENT));
}
