import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Download, Images, Loader2, Sparkles, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { blockedImagePrompt } from "@/lib/image-policy";
import { addPoints } from "@/lib/rewards";

export const Route = createFileRoute("/_authenticated/create-image")({
  component: CreateImage,
});

const SUGGESTION_KEYS = ["img_sug_1", "img_sug_2", "img_sug_3", "img_sug_4"];
const DRAWINGS_KEY = "ai-chaptr-recent-drawings";
const MAX_DRAWINGS = 6;

type Drawing = {
  id: string;
  image: string;
  prompt: string;
  createdAt: number;
};

function loadDrawings(): Drawing[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(DRAWINGS_KEY) || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Drawing => {
      if (!item || typeof item !== "object") return false;
      const drawing = item as Partial<Drawing>;
      return typeof drawing.id === "string" && typeof drawing.image === "string" &&
        typeof drawing.prompt === "string" && typeof drawing.createdAt === "number";
    }).slice(0, MAX_DRAWINGS);
  } catch {
    return [];
  }
}

function storeDrawings(drawings: Drawing[]): Drawing[] {
  // Large images can exceed the browser quota; keep as many recent drawings as fit.
  let items = drawings;
  while (true) {
    try {
      localStorage.setItem(DRAWINGS_KEY, JSON.stringify(items));
      return items;
    } catch {
      if (items.length === 0) return [];
      items = items.slice(0, -1);
    }
  }
}

function CreateImage() {
  const { t } = useI18n();
  const [prompt, setPrompt] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [drawings, setDrawings] = useState<Drawing[]>([]);

  useEffect(() => {
    setDrawings(loadDrawings());
  }, []);

  const saveDrawing = (drawingImage: string, drawingPrompt: string) => {
    setDrawings((current) => {
      const drawing: Drawing = {
        id: typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
        image: drawingImage,
        prompt: drawingPrompt,
        createdAt: Date.now(),
      };
      return storeDrawings([drawing, ...current].slice(0, MAX_DRAWINGS));
    });
  };

  const deleteDrawing = (id: string) => {
    setDrawings((current) => storeDrawings(current.filter((drawing) => drawing.id !== id)));
  };

  const openDrawing = (drawing: Drawing) => {
    setImage(drawing.image);
    setPrompt(drawing.prompt);
    setNote(null);
  };

  const gen = async () => {
    if (!prompt.trim()) return;
    const requestedPrompt = prompt.trim();
    setLoading(true); setImage(null); setNote(null);
    try {
      if (blockedImagePrompt(requestedPrompt)) { setNote(t("cat_refusal")); return; }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setNote(t("signin")); return; }
      const res = await fetch("/api/image", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ prompt: requestedPrompt }),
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
      saveDrawing(data.image, requestedPrompt);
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
              <Download className="h-4 w-4" /> {t("download_image")}
            </a>
          </div>
        </div>
      )}

      {drawings.length > 0 && (
        <section className="mt-8" aria-labelledby="recent-drawings-title">
          <div className="mb-3 flex items-center gap-2">
            <Images className="h-5 w-5 text-primary" />
            <h2 id="recent-drawings-title" className="text-xl font-extrabold">{t("recent_drawings")}</h2>
          </div>
          <p className="mb-4 text-xs text-muted-foreground">{t("gallery_device_note")}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {drawings.map((drawing) => (
              <div key={drawing.id} className="group relative overflow-hidden rounded-2xl border bg-card shadow-card">
                <button type="button" onClick={() => openDrawing(drawing)} aria-label={t("open_drawing")} className="block w-full">
                  <img src={drawing.image} alt={drawing.prompt} className="aspect-square w-full object-cover transition-transform group-hover:scale-105" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteDrawing(drawing.id)}
                  aria-label={t("delete_drawing")}
                  title={t("delete_drawing")}
                  className="absolute end-2 top-2 rounded-full bg-background/90 p-2 text-destructive shadow-card hover:bg-accent"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
