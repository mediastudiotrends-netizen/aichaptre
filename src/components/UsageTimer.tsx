import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Clock } from "lucide-react";
import { subscribeRewards } from "@/lib/rewards";

// Tracks per-day usage in seconds; enforces 90-min (+bonus) daily limit.
export function UsageTimer() {
  const { t } = useI18n();
  const [used, setUsed] = useState(0); // seconds
  const [limitMin, setLimitMin] = useState(90);
  const [bonusMin, setBonusMin] = useState(0);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    let localUsed = 0;

    const load = async () => {
      const [{ data: prof }, { data: rew }, { data: sess }] = await Promise.all([
        supabase.from("profiles").select("daily_limit_minutes").maybeSingle(),
        supabase.from("rewards").select("bonus_minutes").maybeSingle(),
        supabase.from("usage_sessions").select("seconds_used").eq("session_date", today).maybeSingle(),
      ]);
      if (prof?.daily_limit_minutes) setLimitMin(prof.daily_limit_minutes);
      if (rew?.bonus_minutes) setBonusMin(rew.bonus_minutes);
      if (sess?.seconds_used) { setUsed(sess.seconds_used); localUsed = sess.seconds_used; }
    };
    load();
    const unsub = subscribeRewards(() => { load(); });

    const tick = setInterval(() => {
      if (document.hidden) return;
      localUsed += 5;
      setUsed(localUsed);
    }, 5000);

    // Persist every 30s
    const persist = setInterval(async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from("usage_sessions").upsert({
        user_id: user.id, session_date: today, seconds_used: localUsed, updated_at: new Date().toISOString(),
      }, { onConflict: "user_id,session_date" });
    }, 30000);

    return () => { clearInterval(tick); clearInterval(persist); unsub(); };
  }, []);

  const totalMin = limitMin + bonusMin;
  const usedMin = Math.floor(used / 60);
  const leftMin = Math.max(0, totalMin - usedMin);
  const pct = Math.min(100, (usedMin / totalMin) * 100);
  const timeUp = leftMin <= 0;

  return (
    <div className="rounded-2xl border bg-card/70 p-3">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-semibold"><Clock className="h-3.5 w-3.5" /> {leftMin} {t("minutes_left")}</span>
        <span className="text-muted-foreground">{usedMin}/{totalMin}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={`h-full transition-all ${timeUp ? "bg-destructive" : "bg-gradient-hero"}`} style={{ width: `${pct}%` }} />
      </div>
      {timeUp && <div className="mt-2 text-center text-xs font-semibold text-destructive">{t("time_up")}</div>}
    </div>
  );
}
