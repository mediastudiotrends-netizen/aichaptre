import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n, LANGS, type Lang } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { Settings as SettingsIcon, Save, Sun, Moon, Globe, Zap, Clock, Shield, Volume2, Play } from "lucide-react";
import { toast } from "sonner";
import { BENSON_VOICES, speak } from "@/lib/speak";
import { startSession } from "@/lib/session-timer";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

function SettingsPage() {
  const { t, lang, setLang } = useI18n();
  const { theme, setTheme } = useTheme();
  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState(8);
  const [speed, setSpeed] = useState("balanced");
  const [limit, setLimit] = useState(90);
  const [autoSpeak, setAutoSpeak] = useState(false);
  const [voice, setVoice] = useState("alloy");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from("profiles").select("child_name,child_age,speed_mode,daily_limit_minutes,language,theme").maybeSingle().then(({ data }) => {
      if (!data) return;
      setChildName(data.child_name || ""); setChildAge(data.child_age || 8);
      setSpeed(data.speed_mode || "balanced"); setLimit(data.daily_limit_minutes || 90);
    });
    if (typeof window !== "undefined") {
      setAutoSpeak(localStorage.getItem("aic_auto_speak") === "1");
      setVoice(localStorage.getItem("aic_voice") || "alloy");
    }
  }, []);

  const save = async () => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const capped = Math.min(90, Math.max(15, limit));
    await supabase.from("profiles").update({
      child_name: childName, child_age: childAge, speed_mode: speed,
      daily_limit_minutes: capped, language: lang, theme,
    }).eq("id", user.id);
    localStorage.setItem("aic_auto_speak", autoSpeak ? "1" : "0");
    localStorage.setItem("aic_voice", voice);
    setLimit(capped);
    startSession(capped);
    toast.success(`${t("saved")} · ${String(capped).padStart(2, "0")}:00`);
    setSaving(false);
  };

  const preview = async () => {
    try { await speak("مرحباً، أنا بنسون، رفيقك الذكي. Hi, I am Benson.", voice); }
    catch (e) { toast.error(String(e)); }
  };

  return (
    <div className="mx-auto max-w-3xl px-5 py-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow"><SettingsIcon className="h-6 w-6" /></div>
        <h1 className="text-2xl font-extrabold">{t("settings")}</h1>
      </div>

      <div className="space-y-4">
        <Section icon={<Shield className="h-4 w-4" />} title={t("account")}>
          <Field label={t("child_name")}><input value={childName} onChange={(e) => setChildName(e.target.value)} className="w-full rounded-xl border bg-input/40 px-3 py-2 outline-none focus:border-primary" /></Field>
          <Field label={t("child_age")}><input type="number" min={4} max={13} value={childAge} onChange={(e) => setChildAge(+e.target.value)} className="w-full rounded-xl border bg-input/40 px-3 py-2 outline-none focus:border-primary" /></Field>
        </Section>

        <Section icon={<Sun className="h-4 w-4" />} title={t("theme")}>
          <div className="flex gap-2">
            <Toggle active={theme === "light"} onClick={() => setTheme("light")} icon={<Sun className="h-4 w-4" />} label={t("light")} />
            <Toggle active={theme === "dark"} onClick={() => setTheme("dark")} icon={<Moon className="h-4 w-4" />} label={t("dark")} />
          </div>
        </Section>

        <Section icon={<Globe className="h-4 w-4" />} title={t("language")}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {LANGS.map((l) => (
              <button key={l.code} onClick={() => setLang(l.code as Lang)} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${lang === l.code ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}>{l.label}</button>
            ))}
          </div>
        </Section>

        <Section icon={<Zap className="h-4 w-4" />} title={t("speed")}>
          <div className="flex gap-2">
            {(["fast", "balanced", "smart"] as const).map((s) => (
              <Toggle key={s} active={speed === s} onClick={() => setSpeed(s)} label={t(s)} />
            ))}
          </div>
        </Section>

        <Section icon={<Volume2 className="h-4 w-4" />} title={t("voice_selection")}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {BENSON_VOICES.map((v) => (
              <Toggle key={v.id} active={voice === v.id} onClick={() => setVoice(v.id)} label={v.label} />
            ))}
          </div>
          <label className="mt-3 flex items-center justify-between rounded-xl border bg-input/30 px-3 py-2 text-sm">
            <span className="font-semibold">{t("auto_speak")}</span>
            <input type="checkbox" checked={autoSpeak} onChange={(e) => setAutoSpeak(e.target.checked)} className="h-5 w-5 accent-[color:var(--primary)]" />
          </label>
          <button onClick={preview} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border bg-muted py-2 text-sm font-semibold hover:bg-accent">
            <Play className="h-4 w-4" /> {t("speak")}
          </button>
        </Section>

        <Section icon={<Clock className="h-4 w-4" />} title={t("daily_limit")}>
          <input type="range" min={15} max={90} step={5} value={limit} onChange={(e) => setLimit(+e.target.value)} className="w-full accent-[color:var(--primary)]" />
          <div className="mt-1 text-center text-lg font-bold">{limit} min</div>
          <p className="text-xs text-muted-foreground">{t("parent_settings")} · حد أقصى قانوني 90 دقيقة</p>
        </Section>

        <button onClick={save} disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-bold text-primary-foreground shadow-glow disabled:opacity-50">
          <Save className="h-4 w-4" /> {t("save")}
        </button>
      </div>
    </div>
  );
}

function Section({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border bg-card p-5 shadow-card">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold uppercase text-muted-foreground">{icon} {title}</div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><div className="mb-1 text-xs font-semibold text-muted-foreground">{label}</div>{children}</label>;
}
function Toggle({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon?: React.ReactNode; label: string }) {
  return <button onClick={onClick} className={`flex flex-1 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${active ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}>{icon}{label}</button>;
}
