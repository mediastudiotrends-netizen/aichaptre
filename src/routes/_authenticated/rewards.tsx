import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { addBonusMinutes, getRewards, spendPoints, subscribeRewards } from "@/lib/rewards";
import { Trophy, Gift, Timer, Dog, Star, Award, Sparkles, Check } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/rewards")({
  component: RewardsPage,
});

function RewardsPage() {
  const { t } = useI18n();
  const [points, setPoints] = useState(0);
  const [bonus, setBonus] = useState(0);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = async () => {
    const [{ points: p, bonusMinutes: b }, { data: unlocks }] = await Promise.all([
      getRewards(),
      supabase.from("unlocked_items").select("item_key"),
    ]);
    setPoints(p);
    setBonus(b);
    if (unlocks) setUnlocked(new Set(unlocks.map((u) => u.item_key)));
  };
  useEffect(() => { refresh(); return subscribeRewards(() => { refresh(); }); }, []);

  const REWARDS = [
    { key: "bonus15", label: t("reward_bonus_15"), cost: 20, Icon: Timer },
    { key: "bonus30", label: t("reward_bonus_30"), cost: 35, Icon: Timer },
    { key: "dog-nono", label: t("reward_unlock_dog"), cost: 20, Icon: Dog },
  ];

  const redeem = async (r: (typeof REWARDS)[number]) => {
    setBusy(r.key);
    try {
      const ok = await spendPoints(r.cost);
      if (!ok) { toast.error(t("not_enough_points")); return; }
      if (r.key === "bonus15") await addBonusMinutes(15);
      if (r.key === "bonus30") await addBonusMinutes(30);
      if (r.key === "dog-nono") {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) await supabase.from("unlocked_items").insert({ user_id: user.id, item_key: "dog-nono" });
      }
      toast.success(t("redeemed"));
      await refresh();
    } finally { setBusy(null); }
  };

  const BADGES = [
    { key: "first", label: t("badge_first_points"), need: 1, Icon: Sparkles },
    { key: "explorer", label: t("badge_explorer"), need: 25, Icon: Star },
    { key: "star", label: t("badge_star"), need: 60, Icon: Award },
    { key: "champion", label: t("badge_champion"), need: 120, Icon: Trophy },
  ];

  return (
    <div className="mx-auto max-w-3xl px-5 py-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow">
          <Gift className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">{t("rewards_center")}</h1>
          <p className="text-sm text-muted-foreground">{t("earn_more")}</p>
        </div>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-3xl bg-gradient-hero p-5 text-primary-foreground shadow-glow">
          <div className="flex items-center gap-2 text-xs opacity-90"><Trophy className="h-4 w-4" /> {t("your_points")}</div>
          <div className="mt-1 text-4xl font-extrabold">{points}</div>
        </div>
        <div className="rounded-3xl border bg-card p-5 shadow-card">
          <div className="flex items-center gap-2 text-xs text-muted-foreground"><Timer className="h-4 w-4" /> {t("bonus_time")}</div>
          <div className="mt-1 text-4xl font-extrabold">+{bonus} <span className="text-base font-semibold text-muted-foreground">{t("min")}</span></div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {REWARDS.map((r) => {
          const owned = r.key === "dog-nono" && unlocked.has("dog-nono");
          return (
            <div key={r.key} className="rounded-3xl border bg-card p-5 shadow-card">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><r.Icon className="h-6 w-6" /></div>
              <div className="mt-3 font-extrabold">{r.label}</div>
              <div className="mt-1 text-xs text-muted-foreground">{r.cost} {t("points")}</div>
              <button
                onClick={() => redeem(r)}
                disabled={owned || busy === r.key || points < r.cost}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground shadow-glow disabled:opacity-50"
              >
                {owned ? <><Check className="h-4 w-4" /> {t("redeemed")}</> : <><Gift className="h-4 w-4" /> {t("redeem")}</>}
              </button>
            </div>
          );
        })}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-extrabold">{t("badges")}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BADGES.map((b) => {
          const earned = points >= b.need;
          return (
            <div key={b.key} className={`rounded-3xl border p-4 text-center ${earned ? "bg-primary/10" : "bg-muted/30 opacity-60"}`}>
              <b.Icon className={`mx-auto h-8 w-8 ${earned ? "text-primary" : "text-muted-foreground"}`} />
              <div className="mt-2 text-xs font-bold">{b.label}</div>
              <div className="text-[11px] text-muted-foreground">{b.need} {t("points")}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
