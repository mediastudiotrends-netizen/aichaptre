import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { BookOpen, Loader2, Check, X, Volume2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { speak, stopSpeaking } from "@/lib/speak";
import { getTopics, learnPrompt, type Topic } from "@/lib/learn-content";
import { addPoints } from "@/lib/rewards";

export const Route = createFileRoute("/_authenticated/learn")({
  component: Learn,
});

function Learn() {
  const { t, lang } = useI18n();
  const TOPICS = getTopics(lang);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);
  const [speaking, setSpeaking] = useState(false);


  const load = async (tp: Topic) => {
    stopSpeaking();
    setTopic(tp); setContent(""); setLoading(true);
    setShowQuiz(false); setQIndex(0); setPicked(null); setCorrectCount(0); setDone(false);
    try {
      const { data: prof } = await supabase.from("profiles").select("child_name,child_age").maybeSingle();
      const res = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", content: learnPrompt(lang, tp.title) }],
          childName: prof?.child_name || "friend", age: prof?.child_age || 8, lang, speed: "balanced",
        }),
      });
      if (!res.ok || !res.body) throw new Error(await res.text());
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = ""; let acc = "";
      while (true) {
        const { done: rd, value } = await reader.read();
        if (rd) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const p = line.slice(6).trim(); if (p === "[DONE]") continue;
          try { const j = JSON.parse(p); const d = j.choices?.[0]?.delta?.content; if (d) { acc += d; setContent(acc); } } catch { /* ignore */ }
        }
      }
    } catch (e) { toast.error(String(e)); }
    finally { setLoading(false); }
  };

  const pick = (i: number) => {
    if (picked !== null || !topic) return;
    setPicked(i);
    if (i === topic.quiz[qIndex].answer) setCorrectCount((c) => c + 1);
  };

  const nextQ = async () => {
    if (!topic) return;
    if (qIndex + 1 < topic.quiz.length) {
      setQIndex(qIndex + 1);
      setPicked(null);
    } else {
      setDone(true);
      const points = correctCount * 5;
      if (points > 0) await addPoints(points);
      toast.success(t("earned_points", { n: points }));
    }
  };

  // One voice at a time: a second click stops instead of stacking another read.
  const listen = async () => {
    if (!content) return;
    if (speaking) { stopSpeaking(); setSpeaking(false); return; }
    setSpeaking(true);
    try {
      const voice = (typeof window !== "undefined" && localStorage.getItem("aic_voice")) || "alloy";
      await speak(content, voice);
    } catch (e) { toast.error(String(e)); }
    finally { setSpeaking(false); }
  };


  return (
    <div className="mx-auto max-w-3xl px-5 py-6">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-hero text-primary-foreground shadow-glow"><BookOpen className="h-6 w-6" /></div>
        <div><h1 className="text-2xl font-extrabold">{t("learn")}</h1><p className="text-sm text-muted-foreground">{t("learn_topic_ask")}</p></div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {TOPICS.map((tp) => (
          <button key={tp.key} onClick={() => load(tp)} className={`rounded-2xl border bg-card p-4 text-center text-sm font-semibold transition hover:-translate-y-1 hover:shadow-glow ${topic?.key === tp.key ? "border-primary shadow-glow" : ""}`}>
            {tp.title}
          </button>
        ))}
      </div>

      {topic && (
        <div className="mt-6 rounded-3xl border bg-card p-6 shadow-card">
          <div className="mb-3 flex items-center justify-between">
            <div className="font-extrabold">{topic.title}</div>
            {content && !loading && (
              <button onClick={listen} disabled={false} className={`flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${speaking ? "bg-destructive text-destructive-foreground" : "bg-muted hover:bg-accent"}`}>
                {speaking ? <><X className="h-3.5 w-3.5" /> {t("stop")}</> : <><Volume2 className="h-3.5 w-3.5" /> {t("speak")}</>}
              </button>
            )}

          </div>
          {loading && !content && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
          <div className="whitespace-pre-wrap text-sm leading-relaxed">{content}</div>

          {!loading && content && !showQuiz && (
            <button onClick={() => setShowQuiz(true)} className="mt-5 w-full rounded-full bg-primary py-3 font-bold text-primary-foreground shadow-glow">
              {t("start_quiz")}
            </button>
          )}

          {showQuiz && !done && (
            <div className="mt-6 rounded-2xl border bg-background p-5">
              <div className="mb-2 text-xs font-semibold text-muted-foreground">{t("quiz")} · {qIndex + 1}/{topic.quiz.length}</div>
              <div className="mb-4 text-lg font-bold">{topic.quiz[qIndex].q}</div>
              <div className="space-y-2">
                {topic.quiz[qIndex].options.map((opt, i) => {
                  const isCorrect = i === topic.quiz[qIndex].answer;
                  const chosen = picked === i;
                  const show = picked !== null;
                  const cls = !show
                    ? "hover:bg-muted"
                    : isCorrect ? "border-green-500 bg-green-500/10 text-green-700 dark:text-green-400"
                    : chosen ? "border-destructive bg-destructive/10 text-destructive" : "opacity-60";
                  return (
                    <button key={i} onClick={() => pick(i)} disabled={picked !== null}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-start text-sm font-semibold transition ${cls}`}>
                      <span>{opt}</span>
                      {show && isCorrect && <Check className="h-4 w-4" />}
                      {show && chosen && !isCorrect && <X className="h-4 w-4" />}
                    </button>
                  );
                })}
              </div>
              {picked !== null && (
                <div className="mt-4 flex items-center justify-between">
                  <div className={`text-sm font-bold ${picked === topic.quiz[qIndex].answer ? "text-green-600" : "text-destructive"}`}>
                    {picked === topic.quiz[qIndex].answer ? t("correct") : t("wrong")}
                  </div>
                  <button onClick={nextQ} className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground">
                    {qIndex + 1 < topic.quiz.length ? t("next_question") : t("finish_quiz")}
                  </button>
                </div>
              )}
            </div>
          )}

          {done && (
            <div className="mt-6 rounded-2xl border bg-gradient-hero p-6 text-center text-primary-foreground">
              <div className="text-sm opacity-90">{t("score")}</div>
              <div className="my-2 text-4xl font-extrabold">{correctCount} / {topic.quiz.length}</div>
              <div className="text-sm opacity-90">{t("earned_points", { n: correctCount * 5 })}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
