import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Sparkles, Loader2, Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { IMAGE_REFUSAL, blockedImagePrompt } from "@/lib/image-policy";
import { addPoints } from "@/lib/rewards";

export const Route = createFileRoute("/_authenticated/create-image")({
  component: CreateImage,
});

const SUGGESTION_KEYS = ["img_sug_1", "img_sug_2", "img_sug_3", "img_sug_4"];

function CreateImage() {
  const { t } = useI18n();
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const gen = async () => {
    if (!prompt.trim()) return;
    setLoading(true); setImage(null); setNote(null);
    try {
      if (blockedImagePrompt(prompt)) { setNote(t("cat_refusal")); return; }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setNote(t("signin")); return; }
      const res = await fetch("/api/image", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json().catch(() => ({}));
            if (data.blocked) {
        setNote(t("cat_refusal"));
        return;
      }
      if (!data.image) {
        setNote(data.message || t("image_retry_note"));
        return;
      }

      setImage(data.image);
      await addPoints(5);
    } catch {
      setNote(t("image_error_note"));
    } finally { setLoading(false); }
  };

  return (
    <div className="mx-auto max-w-3xl px-5 py-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow">
          <Sparkles className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">{t("create_image")}</h1>
          <p className="text-sm text-muted-foreground">+5 {t("points")}</p>
        </div>
      </div>

      <div className="rounded-3xl border bg-card p-5 shadow-card">
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={t("describe_image")}
          className="w-full resize-none rounded-2xl border bg-input/40 p-4 outline-none focus:border-primary" rows={3} maxLength={200} />
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTION_KEYS.map((k) => {
            const s = t(k);
            return (
              <button key={k} onClick={() => setPrompt(s)} className="rounded-full border bg-muted/40 px-3 py-1 text-xs hover:bg-accent">{s}</button>
            );
          })}
        </div>


        <button onClick={gen} disabled={loading || !prompt.trim()} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 font-bold text-primary-foreground shadow-glow disabled:opacity-50">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> {t("generating")}</> : <><Sparkles className="h-4 w-4" /> {t("generate")}</>}
        </button>
      </div>

      {note && (
        <div className="mt-6 rounded-3xl border bg-primary/5 p-5 text-sm font-semibold leading-relaxed text-foreground shadow-card">
          {note}
        </div>
      )}

      {image && (
        <div className="mt-6 overflow-hidden rounded-3xl border bg-card shadow-glow">
          <img src={image} alt={prompt} className="w-full" />
          <div className="p-4">
            <a href={image} download="ai-chaptr.png" className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold hover:bg-muted">
              <Download className="h-4 w-4" /> Download
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
