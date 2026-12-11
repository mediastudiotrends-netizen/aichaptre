import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import bensonImg from "@/assets/benson.png";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle, Sparkles, BookOpen, Gamepad2, Shield, Globe } from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { t } = useI18n();
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/home" });
    });
  }, [navigate]);

  const features = [
    { icon: MessageCircle, key: "chat" },
    { icon: Sparkles, key: "create_image" },
    { icon: BookOpen, key: "learn" },
    { icon: Gamepad2, key: "games" },
  ] as const;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <img src={bensonImg} alt="Benson" width={44} height={44} className="drop-shadow" />
          <span className="text-xl font-extrabold tracking-tight">AI chaptr</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/auth" className="rounded-full px-4 py-2 text-sm hover:bg-muted">{t("signin")}</Link>
          <Link to="/auth" search={{ mode: "signup" }} className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-glow">{t("signup")}</Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        <section className="grid items-center gap-10 md:grid-cols-2">
          <div className="text-center md:text-start">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-accent/60 px-3 py-1 text-xs font-semibold text-accent-foreground">
              <Shield className="h-3.5 w-3.5" /> {t("child_safe")}
            </div>
            <h1 className="text-4xl font-extrabold leading-tight md:text-6xl">
              {t("app_name")}
              <span className="block bg-gradient-hero bg-clip-text text-transparent">{t("tagline")}</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">{t("hero_desc")}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start">
              <Link to="/auth" search={{ mode: "signup" }} className="rounded-full bg-primary px-7 py-3 font-bold text-primary-foreground shadow-glow transition hover:scale-105">
                {t("start")} ✨
              </Link>
              <Link to="/auth" className="rounded-full border-2 border-primary px-7 py-3 font-bold text-primary transition hover:bg-primary/10">
                {t("signin")}
              </Link>
            </div>
            <div className="mt-6 flex items-center justify-center gap-4 text-xs text-muted-foreground md:justify-start">
              <span className="flex items-center gap-1"><Shield className="h-3 w-3" /> COPPA-friendly</span>
              <span className="flex items-center gap-1"><Globe className="h-3 w-3" /> {t("languages_badge")}</span>
            </div>
          </div>
          <div className="relative flex justify-center">
            <div className="absolute inset-0 -z-10 bg-gradient-hero opacity-30 blur-3xl" />
            <img src={bensonImg} alt="Benson the purple cat mascot" width={420} height={420} className="drop-shadow-2xl animate-in fade-in zoom-in duration-700" />
          </div>
        </section>

        <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <div key={f.key} className="rounded-3xl border bg-card/70 p-5 shadow-card backdrop-blur transition hover:-translate-y-1 hover:shadow-glow">
              <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground">
                <f.icon className="h-6 w-6" />
              </div>
              <div className="font-bold">{t(f.key)}</div>
            </div>
          ))}
        </section>
      </main>
      <footer className="border-t bg-card/30 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} AI chaptr · Made with 💜 for kids
      </footer>
    </div>
  );
}
