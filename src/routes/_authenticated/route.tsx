import { createFileRoute, Outlet, redirect, Link, useRouter, useLocation } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import bensonImg from "@/assets/benson.png";
import { useI18n } from "@/lib/i18n";
import { MessageCircle, Sparkles, BookOpen, Gamepad2, Settings, LogOut, Trophy, Home, ShieldCheck } from "lucide-react";
import { TimerButton } from "@/components/TimerButton";
import { TimeUpGate } from "@/components/TimeUpGate";
import { getRewards, subscribeRewards } from "@/lib/rewards";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  const { t, dir } = useI18n();
  const router = useRouter();
  const loc = useLocation();
  const [points, setPoints] = useState(0);
  const { user } = Route.useRouteContext();
  const isGuest = !!user.is_anonymous;

  useEffect(() => {
    const load = () => { getRewards().then(({ points: p }) => setPoints(p)); };
    load();
    const unsub = subscribeRewards(load);
    const sub = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.navigate({ to: "/auth" });
    });
    return () => { unsub(); sub.data.subscription.unsubscribe(); };
  }, [router]);

  const signOut = async () => {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  };

  const nav = [
    { to: "/home", icon: Home, label: t("home") },
    { to: "/chat", icon: MessageCircle, label: t("chat") },
    { to: "/create-image", icon: Sparkles, label: t("create_image") },
    { to: "/learn", icon: BookOpen, label: t("learn") },
    { to: "/games", icon: Gamepad2, label: t("games") },
    { to: "/rewards", icon: Trophy, label: t("rewards_center") },
    { to: "/parent", icon: ShieldCheck, label: t("parent_dashboard") },
    { to: "/settings", icon: Settings, label: t("settings") },
  ] as const;

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className={`hidden w-64 shrink-0 flex-col border-e bg-card/60 p-4 backdrop-blur md:flex ${dir === "rtl" ? "border-l" : "border-r"}`}>
        <Link to="/home" className="mb-6 flex items-center gap-3">
          <img src={bensonImg} alt="" width={40} height={40} />
          <span className="text-lg font-extrabold">AI chaptr</span>
        </Link>
        <nav className="flex flex-col gap-1">
          {nav.map((n) => {
            const active = loc.pathname.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} className={`flex items-center gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${active ? "bg-primary text-primary-foreground shadow-glow" : "hover:bg-muted"}`}>
                <n.icon className="h-4 w-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto space-y-3">
          <div className="rounded-2xl bg-gradient-hero p-4 text-primary-foreground">
            <div className="flex items-center gap-2 text-xs opacity-90"><Trophy className="h-4 w-4" /> {t("rewards")}</div>
            <div className="mt-1 text-2xl font-extrabold">{points} <span className="text-sm opacity-80">{t("points")}</span></div>
          </div>
          <TimerButton />
          <button onClick={signOut} className="flex w-full items-center justify-center gap-2 rounded-2xl border py-2 text-sm hover:bg-destructive/10 hover:text-destructive">
            <LogOut className="h-4 w-4" /> {t("signout")}
          </button>
        </div>
      </aside>

      <TimeUpGate />

      {/* Mobile top bar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-2 border-b bg-card/60 p-3 backdrop-blur md:hidden">
          <Link to="/home" className="flex items-center gap-2">
            <img src={bensonImg} alt="" width={32} height={32} />
            <span className="font-extrabold">AI chaptr</span>
          </Link>
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
              <Trophy className="h-3.5 w-3.5" /> {points}
            </div>
            <TimerButton compact />
            <Link to="/settings" className="rounded-full p-2 hover:bg-muted" aria-label={t("settings")}>
              <Settings className="h-5 w-5" />
            </Link>
            <button onClick={signOut} className="rounded-full p-2 hover:bg-destructive/10 hover:text-destructive" aria-label={t("signout")}>
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 border-b bg-card/60 px-3 py-2 md:hidden">
          {nav.filter((n) => n.to === "/parent" || n.to === "/rewards").map((n) => (
            <Link key={n.to} to={n.to} aria-current={loc.pathname === n.to ? "page" : undefined}
              className={`flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-2xl px-2 py-2 text-center text-xs font-bold ${loc.pathname === n.to ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary hover:bg-primary/20"}`}>
              <n.icon className="h-4 w-4 shrink-0" />
              <span className="min-w-0 break-words">{n.label}</span>
            </Link>
          ))}
        </div>
        {isGuest && (
          <div className="flex flex-wrap items-center justify-center gap-2 bg-primary/10 px-3 py-2 text-center text-xs font-semibold text-primary">
            <span className="rounded-full bg-primary px-2 py-0.5 text-primary-foreground">{t("guest_badge")}</span>
            <span>{t("guest_note")}</span>
            <Link to="/auth" search={{ mode: "signup" }} className="underline">{t("guest_create_account")}</Link>
          </div>
        )}
        <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
          <Outlet />
        </main>
        {/* Mobile bottom nav */}
        <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t bg-card/95 py-2 backdrop-blur md:hidden">
          {nav.slice(0, 5).map((n) => {
            const active = loc.pathname.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold ${active ? "text-primary" : "text-muted-foreground"}`}>
                <n.icon className="h-5 w-5" /> {n.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
