import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Gamepad2, Lock, Trophy, Dog, Worm, Timer, Play, Cat } from "lucide-react";
import { toast } from "sonner";
import { getRewards, spendPoints, addBonusMinutes, subscribeRewards } from "@/lib/rewards";

export const Route = createFileRoute("/_authenticated/games/")({
  component: Games,
});

const GAMES = [
  { key: "benson-life", nameKey: "benson_life", Icon: Cat, cost: 40, to: "/games/benson-life" as const },
  { key: "dog-nono", nameKey: "dog_nono", Icon: Dog, cost: 20, to: "/games/dog-nono" as const },
  { key: "taaban", nameKey: "taaban", Icon: Worm, cost: 50, to: "/games/taaban" as const },
  { key: "bonus-time", nameKey: "bonus_30_min", Icon: Timer, cost: 30, to: null },
];

function Games() {
  const { t } = useI18n();
  const [points, setPoints] = useState(0);
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = async () => {
    const [{ points: p }, { data: unlocks }] = await Promise.all([
      getRewards(),
      supabase.from("unlocked_items").select("item_key"),
    ]);
    setPoints(p);
    if (unlocks) setUnlocked(new Set(unlocks.map((u) => u.item_key)));
  };
  useEffect(() => { refresh(); return subscribeRewards(() => { refresh(); }); }, []);

  const unlock = async (g: typeof GAMES[number]) => {
    if (points < g.cost) { toast.error(t("need_points", { n: g.cost })); return; }
    setBusy(g.key);
    try {
      const paid = await spendPoints(g.cost);
      if (!paid) { toast.error(t("not_enough_points")); return; }
      if (g.key === "bonus-time") {
        await addBonusMinutes(30);
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) await supabase.from("unlocked_items").upsert({ user_id: user.id, item_key: g.key }, { onConflict: "user_id,item_key" });
      }
      toast.success(t("unlocked_now"));
      await refresh();
    } finally { setBusy(null); }
  };

  return (
    <div className="mx-auto max-w-3xl px-5 py-6">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow"><Gamepad2 className="h-6 w-6" /></div>
          <h1 className="text-2xl font-extrabold">{t("games")}</h1>
        </div>
        <div className="flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 font-bold text-primary"><Trophy className="h-4 w-4" /> {points} {t("points")}</div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {GAMES.map((g) => {
          const isUnlocked = unlocked.has(g.key) || g.key === "bonus-time";
          const Ico = g.Icon;
          return (
            <div key={g.key} className="relative overflow-hidden rounded-3xl border bg-card p-6 shadow-card">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Ico className="h-9 w-9" />
              </div>
              <div className="mt-3 text-lg font-extrabold">
                {g.key === "benson-life" ? "حياة بنسون / Benson's Life" : g.key === "dog-nono" ? "Dog nono" : t(g.nameKey)}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{g.cost} {t("points")}</div>
              {isUnlocked && g.to ? (
                <Link to={g.to} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-glow">
                  <Play className="h-3.5 w-3.5" /> {t("play")}
                </Link>
              ) : (
                <button onClick={() => unlock(g)} disabled={points < g.cost} className="mt-3 inline-flex items-center gap-1.5 rounded-full border px-5 py-2 text-sm font-semibold disabled:opacity-50">
                  <Lock className="h-3.5 w-3.5" /> {t("unlock_at", { n: g.cost })}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
