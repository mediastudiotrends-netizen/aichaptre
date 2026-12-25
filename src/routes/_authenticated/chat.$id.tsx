import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import bensonImg from "@/assets/benson.png";
import { Send, Mic, Paperclip, ArrowLeft, Loader2, Volume2, Square, Copy, ThumbsUp, ThumbsDown } from "lucide-react";
import { toast } from "sonner";
import { speak, stopSpeaking } from "@/lib/speak";

type Msg = { id?: string; role: "user" | "assistant"; content: string; attachment_url?: string | null; attachment_type?: string | null };

export const Route = createFileRoute("/_authenticated/chat/$id")({
  component: ChatRoom,
});

function ChatRoom() {
  const { id } = Route.useParams();
  const { t, lang } = useI18n();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Record<string, "up" | "down">>({});
  const [profile, setProfile] = useState<{ child_name: string; child_age: number; speed_mode: string }>({ child_name: "friend", child_age: 8, speed_mode: "balanced" });
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    supabase.from("profiles").select("child_name,child_age,speed_mode").maybeSingle().then(({ data }) => {
      if (data) setProfile({ child_name: data.child_name || "friend", child_age: data.child_age || 8, speed_mode: data.speed_mode || "balanced" });
    });
    supabase.from("messages").select("id,role,content,attachment_url,attachment_type").eq("conversation_id", id).order("created_at").then(({ data }) => {
      if (data) setMessages(data.map((m) => ({ id: m.id, role: m.role as "user" | "assistant", content: m.content, attachment_url: m.attachment_url, attachment_type: m.attachment_type })));
    });
    try {
      const raw = localStorage.getItem("aic_feedback");
      if (raw) setFeedback(JSON.parse(raw));
    } catch { /* ignore */ }
    return () => stopSpeaking();
  }, [id]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => { inputRef.current?.focus(); }, [id, sending]);

  const send = async (text?: string, attachment?: { url: string; type: string }) => {
    const content = (text ?? input).trim();
    if (!content && !attachment) return;
    setInput("");
    setSending(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setSending(false); return; }

    const userMsg: Msg = { role: "user", content, attachment_url: attachment?.url, attachment_type: attachment?.type };
    setMessages((m) => [...m, userMsg, { role: "assistant", content: "" }]);

    await supabase.from("messages").insert({ conversation_id: id, user_id: user.id, role: "user", content, attachment_url: attachment?.url, attachment_type: attachment?.type });

    try {
      const history: Array<{ role: string; content: unknown }> = [...messages, userMsg]
        .slice(-16)
        .map((m) => ({ role: m.role, content: m.content }));
      if (attachment?.type.startsWith("image/")) {
        history[history.length - 1] = {
          role: "user",
          content: [
            { type: "text", text: content || t("what_is_this_image") },
            { type: "image_url", image_url: { url: attachment.url } },
          ],
        };
      }
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` },
        body: JSON.stringify({ messages: history, childName: profile.child_name, age: profile.child_age, lang, speed: profile.speed_mode }),
      });
      if (!res.ok || !res.body) throw new Error(await res.text());

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const payload = line.slice(6).trim();
          if (payload === "[DONE]") continue;
          try {
            const j = JSON.parse(payload);
            const delta = j.choices?.[0]?.delta?.content;
            if (delta) {
              assistantText += delta;
              setMessages((m) => { const c = [...m]; c[c.length - 1] = { role: "assistant", content: assistantText }; return c; });
            }
          } catch { /* ignore */ }
        }
      }

      const { data: inserted } = await supabase.from("messages").insert({ conversation_id: id, user_id: user.id, role: "assistant", content: assistantText }).select("id").single();
      if (inserted) {
        setMessages((m) => { const c = [...m]; c[c.length - 1] = { ...c[c.length - 1], id: inserted.id }; return c; });
      }
      const titleUpdate: { updated_at: string; title?: string } = { updated_at: new Date().toISOString() };
      if (messages.length === 0) titleUpdate.title = content.slice(0, 40);
      await supabase.from("conversations").update(titleUpdate).eq("id", id);
      const { data: rew } = await supabase.from("rewards").select("points").maybeSingle();
      if (rew) await supabase.from("rewards").update({ points: (rew.points || 0) + 2 }).eq("user_id", user.id);

      // Auto-speak if enabled
      if (typeof window !== "undefined" && localStorage.getItem("aic_auto_speak") === "1" && assistantText) {
        const voice = localStorage.getItem("aic_voice") || "alloy";
        speak(assistantText, voice).catch(() => { /* ignore */ });
      }
    } catch {
      // Benson stays friendly: never show a raw technical error to a child.
      setMessages((m) => {
        const c = [...m];
        if (c.length && c[c.length - 1].role === "assistant" && !c[c.length - 1].content) {
          c[c.length - 1] = { role: "assistant", content: t("image_error_note") };
        }
        return c;
      });
    } finally {
      setSending(false);
    }
  };

  const startVoice = () => {
    const w = window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) { toast.error("Voice not supported in this browser"); return; }
    const rec = new SR();
    rec.lang = ({ ar: "ar-SA", en: "en-US", fr: "fr-FR", es: "es-ES", tr: "tr-TR", de: "de-DE", it: "it-IT", ro: "ro-RO", ru: "ru-RU", uk: "uk-UA", be: "be-BY", tg: "tg-TJ", fa: "fa-IR", ko: "ko-KR", zh: "zh-CN", ja: "ja-JP" } as Record<string, string>)[lang] || "en-US";
    rec.interimResults = false;
    rec.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      setListening(false);
      send(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const readAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error("read failed"));
      reader.readAsDataURL(file);
    });

  const shrinkImage = (dataUrl: string) =>
    new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const max = 900;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) { resolve(dataUrl); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });

  const upload = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) { toast.error("Max 5MB"); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    try {
      if (file.type.startsWith("image/")) {
        const raw = await readAsDataUrl(file);
        const small = await shrinkImage(raw);
        await send(input.trim() || t("what_is_this_image"), { url: small, type: "image/jpeg" });
        return;
      }
      if (file.type.startsWith("text/") || file.name.endsWith(".txt")) {
        const text = (await file.text()).slice(0, 4000);
        await send(`${file.name}:\n${text}`);
        return;
      }
      await send(t("sent_file", { name: file.name }));
    } catch {
      toast.error(t("file_read_error"));
    }
  };

  const toggleSpeak = async (i: number, text: string) => {
    if (speakingIdx === i) { stopSpeaking(); setSpeakingIdx(null); return; }
    try {
      const voice = localStorage.getItem("aic_voice") || "alloy";
      setSpeakingIdx(i);
      await speak(text, voice);
    } catch (e) { toast.error(String(e)); }
    finally { setSpeakingIdx((cur) => (cur === i ? null : cur)); }
  };

  const copyMsg = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast.success(t("copied")); }
    catch { toast.error("copy failed"); }
  };

  const rate = (msgId: string | undefined, val: "up" | "down") => {
    if (!msgId) return;
    const next = { ...feedback, [msgId]: val };
    setFeedback(next);
    localStorage.setItem("aic_feedback", JSON.stringify(next));
    toast.success(t("thanks_feedback"));
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-4rem)] max-w-3xl flex-col px-4 md:h-screen md:px-6">
      <div className="flex items-center gap-3 py-3">
        <Link to="/chat" className="rounded-full p-2 hover:bg-muted"><ArrowLeft className="h-5 w-5" /></Link>
        <img src={bensonImg} alt="" width={40} height={40} />
        <div><div className="font-extrabold">Benson</div><div className="text-xs text-muted-foreground">Online</div></div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto py-3">
        {messages.length === 0 && (
          <div className="mt-10 text-center text-muted-foreground">
            <img src={bensonImg} alt="" width={100} height={100} className="mx-auto mb-3" />
            <p>{t("type_message")}</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            {m.role === "assistant" && <img src={bensonImg} alt="" width={32} height={32} className="me-2 self-end" />}
            <div className="max-w-[85%]">
              <div className={`rounded-3xl px-4 py-2.5 ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border shadow-card"}`}>
                {m.attachment_url && m.attachment_type?.startsWith("image/") && (
                  <img src={m.attachment_url} alt="" className="mb-2 max-h-48 rounded-2xl" />
                )}
                <div className="whitespace-pre-wrap text-sm leading-relaxed">{m.content || (m.role === "assistant" && sending ? "..." : "")}</div>
              </div>
              {m.role === "assistant" && m.content && (
                <div className="mt-1 flex items-center gap-1 ps-1 text-muted-foreground">
                  <button onClick={() => toggleSpeak(i, m.content)} title={speakingIdx === i ? t("stop") : t("speak")}
                    className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs hover:bg-muted hover:text-foreground">
                    {speakingIdx === i ? <Square className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                  </button>
                  <button onClick={() => copyMsg(m.content)} title={t("copy")}
                    className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs hover:bg-muted hover:text-foreground">
                    <Copy className="h-3 w-3" />
                  </button>
                  <button onClick={() => rate(m.id, "up")} title={t("like")}
                    className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs hover:bg-muted ${m.id && feedback[m.id] === "up" ? "text-primary" : ""}`}>
                    <ThumbsUp className="h-3 w-3" />
                  </button>
                  <button onClick={() => rate(m.id, "down")} title={t("dislike")}
                    className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs hover:bg-muted ${m.id && feedback[m.id] === "down" ? "text-destructive" : ""}`}>
                    <ThumbsDown className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="sticky bottom-0 rounded-t-3xl border-t bg-card/90 p-3 backdrop-blur">
        <div className="flex items-end gap-2">
          <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted hover:bg-accent">
            <Paperclip className="h-4 w-4" />
            <input type="file" accept="image/*,.pdf,.txt" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.currentTarget.value = ""; }} />
          </label>
          <button onClick={startVoice} disabled={listening} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${listening ? "animate-pulse bg-destructive text-destructive-foreground" : "bg-muted hover:bg-accent"}`}>
            <Mic className="h-4 w-4" />
          </button>
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={listening ? t("listening") : t("type_message")}
            className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border bg-input/40 px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
          <button onClick={() => send()} disabled={sending || !input.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow disabled:opacity-50">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
