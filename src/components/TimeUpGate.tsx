import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import bensonImg from "@/assets/benson.png";

// Blocks the app when today's cap is reached. Shows Benson's farewell message.
export function TimeUpGate() {
  const { t, dir } = useI18n();
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const check = async () => {
      const [{ data: prof }, { data: rew }, { data: sess }] = await Promise.all([
        supabase.from("profiles").select("daily_limit_minutes").maybeSingle(),
        supabase.from("rewards").select("bonus_minutes").maybeSingle(),
        supabase.from("usage_sessions").select("seconds_used").eq("session_date", today).maybeSingle(),
      ]);
      const total = (prof?.daily_limit_minutes ?? 90) + (rew?.bonus_minutes ?? 0);
      const used = Math.floor((sess?.seconds_used ?? 0) / 60);
      setBlocked(used >= total);
    };
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, []);

  if (!blocked) return null;
  return (
    <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 p-6 backdrop-blur">
      <div className="max-w-md rounded-3xl border bg-card p-8 text-center shadow-glow">
        <img src={bensonImg} alt="Benson" width={128} height={128} className="mx-auto mb-4 drop-shadow-xl" />
        <h2 className="text-2xl font-extrabold leading-snug">{t("adventure_over_title")}</h2>
        <p className="mt-3 text-sm text-muted-foreground">{t("adventure_over_body")}</p>
        <p className="mt-4 text-sm font-semibold text-primary">{t("draw_benson_famous")}</p>
      </div>
    </div>
  );
}
