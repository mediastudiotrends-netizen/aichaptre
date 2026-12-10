import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Plus, MessageCircle } from "lucide-react";

export const Route = createFileRoute("/_authenticated/chat/")({
  component: ChatIndex,
});

type Conv = { id: string; title: string | null; updated_at: string };

function ChatIndex() {
  const { t } = useI18n();
  const nav = useNavigate();
  const [convs, setConvs] = useState<Conv[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("conversations").select("id,title,updated_at").order("updated_at", { ascending: false }).then(({ data }) => {
      setConvs((data as Conv[]) || []);
      setLoading(false);
    });
  }, []);

  const create = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("conversations").insert({ user_id: user.id, title: t("new_chat") }).select("id").single();
    if (data) nav({ to: "/chat/$id", params: { id: data.id } });
  };

  return (
    <div className="mx-auto max-w-3xl px-5 py-6">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">{t("chat")}</h1>
        <button onClick={create} className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow">
          <Plus className="h-4 w-4" /> {t("new_chat")}
        </button>
      </div>
      {loading ? <div className="text-center text-muted-foreground">...</div> : convs.length === 0 ? (
        <div className="rounded-3xl border bg-card/70 p-10 text-center">
          <MessageCircle className="mx-auto mb-3 h-12 w-12 text-primary" />
          <button onClick={create} className="rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground shadow-glow">{t("new_chat")}</button>
        </div>
      ) : (
        <ul className="space-y-2">
          {convs.map((c) => (
            <li key={c.id}>
              <Link to="/chat/$id" params={{ id: c.id }} className="flex items-center justify-between rounded-2xl border bg-card p-4 transition hover:bg-muted">
                <div className="flex items-center gap-3">
                  <MessageCircle className="h-5 w-5 text-primary" />
                  <span className="font-semibold">{c.title || t("new_chat")}</span>
                </div>
                <span className="text-xs text-muted-foreground">{new Date(c.updated_at).toLocaleDateString()}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
