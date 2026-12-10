import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import bensonImg from "@/assets/benson.png";
import { useI18n } from "@/lib/i18n";
import { GoogleIcon } from "@/components/GoogleIcon";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: z.object({ mode: z.enum(["signin", "signup"]).optional() }),
  component: AuthPage,
});

function AuthPage() {
  const { t } = useI18n();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">(search.mode ?? "signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState(8);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session && !data.session.user.is_anonymous) navigate({ to: "/home" }); });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data: cur } = await supabase.auth.getSession();
      if (mode === "signup" && cur.session?.user.is_anonymous) {
        // Turn the guest account into a real one, keeping the child's progress.
        const { error } = await supabase.auth.updateUser({ email, password, data: { child_name: childName } }, { emailRedirectTo: window.location.origin });
        if (error) throw error;
        await supabase.from("profiles").update({ child_name: childName, child_age: childAge, parent_email: email }).eq("id", cur.session.user.id);
        toast.success(t("saved"));
        navigate({ to: "/home" });
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { child_name: childName || t("default_child") },
          },
        });
        if (error) throw error;
        // Update profile with age
        const { data: { user } } = await supabase.auth.getUser();
        if (user) await supabase.from("profiles").update({ child_name: childName, child_age: childAge }).eq("id", user.id);
        toast.success(t("saved"));
        navigate({ to: "/home" });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/home" });
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const google = async () => {
    setLoading(true);
    const res = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (res.error) toast.error(String(res.error.message ?? res.error));
    if (!res.redirected && !res.error) navigate({ to: "/home" });
    setLoading(false);
  };

  const guest = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInAnonymously({ options: { data: { child_name: t("default_child") } } });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    navigate({ to: "/home" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border bg-card/80 p-8 shadow-glow backdrop-blur">
        <Link to="/" className="mb-6 flex flex-col items-center gap-3 text-center">
          <img src={bensonImg} alt="" width={80} height={80} />
          <div className="text-2xl font-extrabold">AI chaptr</div>
        </Link>
        <div className="mb-6 flex rounded-full bg-muted p-1">
          <button onClick={() => setMode("signin")} className={`flex-1 rounded-full py-2 text-sm font-semibold ${mode === "signin" ? "bg-primary text-primary-foreground" : ""}`}>{t("signin")}</button>
          <button onClick={() => setMode("signup")} className={`flex-1 rounded-full py-2 text-sm font-semibold ${mode === "signup" ? "bg-primary text-primary-foreground" : ""}`}>{t("signup")}</button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <>
              <input required value={childName} onChange={(e) => setChildName(e.target.value)} placeholder={t("child_name")} className="w-full rounded-2xl border bg-input/40 px-4 py-3 outline-none focus:border-primary" />
              <input type="number" min={4} max={13} value={childAge} onChange={(e) => setChildAge(+e.target.value)} placeholder={t("child_age")} className="w-full rounded-2xl border bg-input/40 px-4 py-3 outline-none focus:border-primary" />
            </>
          )}
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("parent_email")} className="w-full rounded-2xl border bg-input/40 px-4 py-3 outline-none focus:border-primary" />
          <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("password")} className="w-full rounded-2xl border bg-input/40 px-4 py-3 outline-none focus:border-primary" />
          <button disabled={loading} type="submit" className="w-full rounded-full bg-primary py-3 font-bold text-primary-foreground shadow-glow disabled:opacity-50">
            {loading ? "..." : mode === "signup" ? t("signup") : t("signin")}
          </button>
        </form>
        <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /><span>{t("or")}</span><span className="h-px flex-1 bg-border" />
        </div>
        <button onClick={google} disabled={loading} className="flex w-full items-center justify-center gap-3 rounded-full border-2 bg-card py-2.5 font-semibold hover:bg-muted disabled:opacity-50">
          <GoogleIcon className="h-5 w-5" /> {t("google_signin")}
        </button>
        <button onClick={guest} disabled={loading} className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border-2 border-dashed py-2.5 font-semibold hover:bg-muted disabled:opacity-50">
          {t("guest_mode")}
        </button>
        <p className="mt-2 text-center text-xs text-muted-foreground">{t("guest_note")}</p>
      </div>
    </div>
  );
}
