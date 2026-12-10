import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import bensonImg from "@/assets/benson.png";
import { useI18n } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";
import { MessageCircle, Sparkles, BookOpen, Gamepad2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/home")({
  component: HomePage,
});

function HomePage() {
  const { t } = useI18n();
  const [childName, setChildName] = useState("");
  useEffect(() => {
    supabase.from("profiles").select("child_name").maybeSingle().then(({ data }) => {
      if (data?.child_name) setChildName(data.child_name);
    });
  }, []);
  const cards = [
    { to: "/chat", icon: MessageCircle, key: "chat", color: "from-purple-500 to-fuchsia-500" },
    { to: "/create-image", icon: Sparkles, key: "create_image", color: "from-pink-500 to-purple-500" },
    { to: "/learn", icon: BookOpen, key: "learn", color: "from-indigo-500 to-purple-500" },
    { to: "/games", icon: Gamepad2, key: "games", color: "from-violet-500 to-pink-500" },
  ] as const;
  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <section className="mb-8 flex flex-col items-center gap-4 rounded-3xl bg-gradient-soft p-8 text-center shadow-card">
        <img src={bensonImg} alt="Benson" width={140} height={140} className="drop-shadow-xl" />
        <div>
          <div className="text-sm text-muted-foreground">{t("hello")}</div>
          <h1 className="text-3xl font-extrabold">{childName || t("my_friend")}</h1>
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <Link key={c.to} to={c.to} className="group relative overflow-hidden rounded-3xl border bg-card p-6 shadow-card transition hover:-translate-y-1 hover:shadow-glow">
            <div className={`absolute -end-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br ${c.color} opacity-20 blur-2xl transition group-hover:opacity-40`} />
            <c.icon className="mb-3 h-10 w-10 text-primary" />
            <div className="text-lg font-extrabold">{t(c.key)}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
