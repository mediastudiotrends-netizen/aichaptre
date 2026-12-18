import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { ParentLock } from "@/components/ParentLock";
import { ShieldCheck, Clock, Trophy, Unlock, Baby } from "lucide-react";

export const Route = createFileRoute("/_authenticated/parent")({
  ssr: false,
  component: ParentPage,
  head: () => ({ meta: [
    { title: "AI chaptr — Parent dashboard" },
    { name: "description", content: "Protected parent controls and child activity in AI chaptr." },
    { property: "og:title", content: "AI chaptr — Parent dashboard" },
    { property: "og:description", content: "Protected parent controls and child activity in AI chaptr." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});


function ParentPage() {
  const { user } = Route.useRouteContext();
  return <ParentLock key={user.id} accountId={user.id}><ParentDashboard /></ParentLock>;
}

type UsageRow = { session_date: string; seconds_used: number };
type Unlocked = { item_key: string; unlocked_at: string };

function ParentDashboard() {
  const { t } = useI18n();
  const [profile, setProfile] = useState<{ child_name: string | null; child_age: number | null; parent_email: string | null; daily_limit_minutes: number | null } | null>(null);
  const [points, setPoints] = useState(0);
  const [bonus, setBonus] = useState(0);
  const [week, setWeek] = useState<UsageRow[]>([]);
  const [todaySecs, setTodaySecs] = useState(0);
  const [unlocked, setUnlocked] = useState<Unlocked[]>([]);

  useEffect(() => {
    (async () => {
      const { data: prof } = await supabase.from("profiles").select("child_name,child_age,parent_email,daily_limit_minutes").maybeSingle();
      if (prof) setProfile(prof);
      const { data: rew } = await supabase.from("rewards").select("points,bonus_minutes").maybeSingle();
      if (rew) { setPoints(rew.points || 0); setBonus(rew.bonus_minutes || 0); }
      const since = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);
      const { data: usage } = await supabase.from("usage_sessions").select("session_date,seconds_used").gte("session_date", since).order("session_date");
      if (usage) {
        setWeek(usage);
        const today = new Date().toISOString().slice(0, 10);
        const t0 = usage.find((u) => u.session_date === today);
        setTodaySecs(t0?.seconds_used || 0);
      }
      const { data: un } = await supabase.from("unlocked_items").select("item_key,unlocked_at").order("unlocked_at", { ascending: false });
      if (un) setUnlocked(un);
    })();
  }, []);

  const dailyLimit = profile?.daily_limit_minutes || 90;
  const todayMin = Math.round(todaySecs / 60);
  const weekMin = Math.round(week.reduce((s, r) => s + (r.seconds_used || 0), 0) / 60);

  return (
    <div className="mx-auto max-w-4xl px-5 py-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow"><ShieldCheck className="h-6 w-6" /></div>
        <div><h1 className="text-2xl font-extrabold">{t("parent_dashboard")}</h1><p className="text-sm text-muted-foreground">{t("child_safe")}</p></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card icon={<Baby className="h-4 w-4" />} title={t("account")}>
          <div className="text-sm space-y-1">
            <div><span className="text-muted-foreground">{t("child_name")}: </span><b>{profile?.child_name || "-"}</b></div>
            <div><span className="text-muted-foreground">{t("child_age")}: </span><b>{profile?.child_age ?? "-"}</b></div>
            <div><span className="text-muted-foreground">{t("parent_email")}: </span><b>{profile?.parent_email || "-"}</b></div>
            <div><span className="text-muted-foreground">{t("daily_limit")}: </span><b>{dailyLimit} min</b></div>
          </div>
        </Card>

        <Card icon={<Trophy className="h-4 w-4" />} title={t("total_points")}>
          <div className="text-4xl font-extrabold text-primary">{points}</div>
          <div className="mt-1 text-xs text-muted-foreground">+{bonus} min bonus</div>
        </Card>

        <Card icon={<Clock className="h-4 w-4" />} title={t("usage_today")}>
          <div className="text-3xl font-extrabold">{todayMin} <span className="text-base text-muted-foreground">/ {dailyLimit} min</span></div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-gradient-hero" style={{ width: `${Math.min(100, (todayMin / dailyLimit) * 100)}%` }} />
          </div>
        </Card>

        <Card icon={<Clock className="h-4 w-4" />} title={t("usage_week")}>
          <div className="text-3xl font-extrabold">{weekMin} min</div>
          <div className="mt-3 flex h-16 items-end gap-1">
            {last7Days().map((d) => {
              const row = week.find((r) => r.session_date === d);
              const m = Math.round((row?.seconds_used || 0) / 60);
              const h = Math.max(4, Math.min(64, (m / dailyLimit) * 64));
              return (
                <div key={d} className="flex flex-1 flex-col items-center gap-1">
                  <div className="w-full rounded-t bg-primary/70" style={{ height: `${h}px` }} title={`${m} min`} />
                  <div className="text-[10px] text-muted-foreground">{d.slice(5)}</div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card icon={<Unlock className="h-4 w-4" />} title={t("unlocked")}>
          {unlocked.length === 0 ? (
            <div className="text-sm text-muted-foreground">-</div>
          ) : (
            <ul className="space-y-1 text-sm">
              {unlocked.map((u) => (
                <li key={u.item_key} className="flex items-center justify-between">
                  <span className="font-semibold">{u.item_key}</span>
                  <span className="text-xs text-muted-foreground">{new Date(u.unlocked_at).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function last7Days() {
  const out: string[] = [];
  for (let i = 6; i >= 0; i--) out.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  return out;
}

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border bg-card p-5 shadow-card">
      <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground">{icon} {title}</div>
      {children}
    </div>
  );
}
