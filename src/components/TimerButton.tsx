import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { addPoints, subscribeRewards } from "@/lib/rewards";
import { speak, stopSpeaking } from "@/lib/speak";
import { readSession, startSession as storeStart, clearSession, TIMER_EVENT } from "@/lib/session-timer";
import { Clock, X, Coins, Timer, Calendar, Play, Pause, RotateCcw, PartyPopper, BellRing } from "lucide-react";

const PRESETS = [5, 10, 15, 20, 30, 45];

const fmt = (s: number) => {
  const v = Math.max(0, Math.floor(s));
  return `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
};

// Simple built-in alarm (WebAudio) — no external assets, stops on demand.
function useAlarm() {
  const ctxRef = useRef<AudioContext | null>(null);
  const loopRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (loopRef.current !== null) {
      clearInterval(loopRef.current);
      loopRef.current = null;
    }
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    stop();
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      ctxRef.current = ctx;
      const beep = () => {
        if (!ctxRef.current) return;
        [0, 0.28].forEach((offset) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.value = 880;
          const t0 = ctx.currentTime + offset;
          gain.gain.setValueAtTime(0.0001, t0);
          gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
          osc.connect(gain).connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.25);
        });
      };
      beep();
      loopRef.current = window.setInterval(beep, 1400);
    } catch {
      /* audio unavailable */
    }
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { start, stop };
}

// Interactive session timer: pick a duration, count down in mm:ss, ring an alarm at zero.
export function TimerButton({ compact = false }: { compact?: boolean }) {
  const { t, dir } = useI18n();
  const alarm = useAlarm();
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(0);
  const [limitMin, setLimitMin] = useState(90);
  const [bonusMin, setBonusMin] = useState(0);
  const [points, setPoints] = useState(0);

  // Session countdown (deadline based so it never freezes)
  const [pickedMin, setPickedMin] = useState(15);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const deadlineRef = useRef<number | null>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    let localUsed = 0;
    const load = async () => {
      const [{ data: prof }, { data: rew }, { data: sess }] = await Promise.all([
        supabase.from("profiles").select("daily_limit_minutes").maybeSingle(),
        supabase.from("rewards").select("bonus_minutes,points").maybeSingle(),
        supabase.from("usage_sessions").select("seconds_used").eq("session_date", today).maybeSingle(),
      ]);
      if (prof?.daily_limit_minutes) setLimitMin(prof.daily_limit_minutes);
      if (rew?.bonus_minutes) setBonusMin(rew.bonus_minutes);
      if (rew?.points) setPoints(rew.points);
      if (sess?.seconds_used) { setUsed(sess.seconds_used); localUsed = sess.seconds_used; }
    };
    load();
    // Bonus minutes and points are real: refresh as soon as a reward is granted.
    const unsub = subscribeRewards(() => { load(); });
    const tick = setInterval(() => {
      if (document.hidden) return;
      localUsed += 5;
      setUsed(localUsed);
    }, 5000);
    return () => { clearInterval(tick); unsub(); };
  }, []);

  // Countdown loop driven by a wall-clock deadline (accurate, never stalls).
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const dl = deadlineRef.current;
      if (dl === null) return;
      const left = Math.max(0, Math.round((dl - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) setRunning(false);
    }, 250);
    return () => clearInterval(id);
  }, [running]);

  // Finish handling (one voice, one reward, alarm rings until stopped)
  useEffect(() => {
    if (remaining !== 0 || finishedRef.current) return;
    finishedRef.current = true;
    setRunning(false);
    setDone(true);
    setOpen(true);
    alarm.start();
    const reward = Math.max(5, Math.round(pickedMin / 3));
    addPoints(reward).then((p) => { if (p) setPoints(p); });
    stopSpeaking();
    speak(`${t("session_done_title")}. ${t("session_done_body")}`).catch(() => {});
  }, [remaining, pickedMin, t, alarm]);

  const startSession = (m: number) => {
    alarm.stop();
    finishedRef.current = false;
    setDone(false);
    setPickedMin(m);
    deadlineRef.current = Date.now() + m * 60000;
    setRemaining(m * 60);
    setRunning(true);
    storeStart(m);
  };
  const pauseSession = () => {
    if (running) {
      const dl = deadlineRef.current ?? Date.now();
      setRemaining(Math.max(0, Math.round((dl - Date.now()) / 1000)));
      setRunning(false);
    } else if (remaining !== null && remaining > 0) {
      deadlineRef.current = Date.now() + remaining * 1000;
      setRunning(true);
    }
  };
  const resetSession = () => {
    alarm.stop();
    finishedRef.current = false;
    deadlineRef.current = null;
    setDone(false);
    setRunning(false);
    setRemaining(null);
    clearSession();
  };

  // Pick up a session started elsewhere (e.g. saved from Settings) and resume it.
  useEffect(() => {
    const sync = () => {
      const s = readSession();
      if (!s.deadline) return;
      finishedRef.current = false;
      setDone(false);
      if (s.totalMin) setPickedMin(s.totalMin);
      deadlineRef.current = s.deadline;
      setRemaining(Math.max(0, Math.round((s.deadline - Date.now()) / 1000)));
      setRunning(true);
    };
    sync();
    window.addEventListener(TIMER_EVENT, sync);
    return () => window.removeEventListener(TIMER_EVENT, sync);
  }, []);

  const totalMin = limitMin + bonusMin;
  const usedMin = Math.floor(used / 60);
  const usedSec = used % 60;
  const leftMin = Math.max(0, totalMin - usedMin);
  const dayPct = Math.min(100, (usedMin / totalMin) * 100);
  const hh = Math.floor(usedMin / 60);
  const mm = usedMin % 60;
  const usedLabel = `${hh > 0 ? `${hh}h ` : ""}${mm}m ${usedSec}s`;

  const sessionActive = remaining !== null;
  const sessionTotal = pickedMin * 60;
  const pct = sessionActive ? Math.min(100, ((sessionTotal - (remaining ?? 0)) / sessionTotal) * 100) : dayPct;
  const cdLabel = fmt(remaining ?? pickedMin * 60);
  const badgeLabel = sessionActive ? cdLabel : fmt(leftMin * 60);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={compact
          ? "flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-bold tabular-nums text-primary hover:bg-primary/20"
          : "flex w-full items-center justify-center gap-2 rounded-2xl border bg-card/70 py-2.5 text-sm font-semibold tabular-nums hover:bg-muted"}
        aria-label={t("timer")}
      >
        <Clock className="h-4 w-4" /> {badgeLabel}
      </button>

            {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-md p-4 sm:p-6 sm:items-center sm:justify-center overflow-y-auto"
          dir={dir}
          onClick={() => setOpen(false)}
        >
               {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-md p-4 sm:p-6 sm:items-center sm:justify-center overflow-y-auto"
          dir={dir}
          onClick={() => setOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="my-auto max-h-[88vh] w-full max-w-md overflow-y-auto rounded-3xl border bg-card p-6 shadow-glow">
            <div className="mb-5 flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow">
                  <Timer className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold leading-tight">{t("time_control")}</h2>
                  <p className="text-xs text-muted-foreground">{t("time_control_sub")}</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-full p-1.5 hover:bg-muted" aria-label={t("close")}><X className="h-5 w-5" /></button>
            </div>

            {/* Big ring */}
            <div className="relative mx-auto mb-4 flex h-44 w-44 items-center justify-center">
              <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                <circle cx="50" cy="50" r="44" strokeWidth="8" className="fill-none stroke-muted" />
                <circle cx="50" cy="50" r="44" strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 44} strokeDashoffset={2 * Math.PI * 44 * (1 - pct / 100)} className={`fill-none transition-all ${done ? "stroke-destructive" : "stroke-primary"}`} />
              </svg>
              <div className="text-center">
                <div className="text-4xl font-extrabold tabular-nums leading-none">{cdLabel}</div>
                <div className="mt-1.5 text-xs font-semibold text-muted-foreground">
                  {sessionActive ? t("time_remaining") : t("choose_time")}
                </div>
              </div>
            </div>

            {done ? (
              <div className="rounded-2xl border bg-gradient-soft p-4 text-center">
                <PartyPopper className="mx-auto mb-2 h-7 w-7 text-primary" />
                <div className="text-base font-extrabold">{t("session_done_title")}</div>
                <p className="mt-1 text-sm text-muted-foreground">{t("session_done_body")}</p>
                <div className="mt-2 text-sm font-bold text-primary">
                  {t("earned_points", { n: Math.max(5, Math.round(pickedMin / 3)) })}
                </div>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <button onClick={alarm.stop} className="inline-flex items-center gap-1.5 rounded-full bg-destructive px-4 py-2 text-sm font-bold text-destructive-foreground">
                    <BellRing className="h-4 w-4" /> {t("stop_alarm")}
                  </button>
                  <button onClick={resetSession} className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold hover:bg-muted">
                    <RotateCcw className="h-4 w-4" /> {t("new_session")}
                  </button>
                </div>
              </div>
            ) : sessionActive ? (
              <div className="flex gap-2">
                <button onClick={pauseSession} className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground shadow-glow">
                  {running ? <><Pause className="h-4 w-4" /> {t("pause_timer")}</> : <><Play className="h-4 w-4" /> {t("resume_timer")}</>}
                </button>
                <button onClick={resetSession} className="flex items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold hover:bg-muted">
                  <RotateCcw className="h-4 w-4" /> {t("reset_timer")}
                </button>
              </div>
            ) : (
              <div>
                <div className="mb-2 text-sm font-bold">{t("choose_time")}</div>
                <div className="grid grid-cols-3 gap-2">
                  {PRESETS.map((m) => (
                    <button key={m} onClick={() => setPickedMin(m)}
                      className={`rounded-2xl border py-2.5 text-sm font-bold transition ${pickedMin === m ? "border-primary bg-primary text-primary-foreground shadow-glow" : "hover:bg-muted"}`}>
                      {m} {t("min")}
                    </button>
                  ))}
                </div>
                <div className="mt-3 rounded-2xl border bg-muted/30 p-3">
                  <div className="mb-1 flex items-center justify-between text-xs font-semibold text-muted-foreground">
                    <span>{t("custom_time")}</span>
                    <span className="tabular-nums text-foreground">{pickedMin} {t("min")}</span>
                  </div>
                  <input type="range" min={1} max={90} step={1} value={pickedMin}
                    onChange={(e) => setPickedMin(+e.target.value)}
                    className="w-full accent-[color:var(--primary)]" />
                </div>
                <button onClick={() => startSession(pickedMin)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-bold text-primary-foreground shadow-glow">
                  <Play className="h-4 w-4" /> {t("start_timer")}
                </button>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Stat icon={<Clock className="h-4 w-4" />} label={t("used_today")} value={usedLabel} />
              <Stat icon={<Calendar className="h-4 w-4" />} label={t("daily_limit")} value={`${totalMin} ${t("min")}`} />
              <Stat icon={<Timer className="h-4 w-4" />} label={t("bonus_time")} value={`+${bonusMin} ${t("min")}`} />
              <Stat icon={<Coins className="h-4 w-4" />} label={t("total_points")} value={String(points)} />
            </div>

            <div className="mt-4 rounded-2xl bg-muted/40 p-3 text-xs text-muted-foreground">{t("timer_privacy_note")}</div>

            <button onClick={() => setOpen(false)} className="mt-4 w-full rounded-full border py-2.5 text-sm font-bold hover:bg-muted">
              {t("continue_playing")}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-2xl border bg-muted/30 p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 text-sm font-extrabold">{value}</div>
    </div>
  );
}
