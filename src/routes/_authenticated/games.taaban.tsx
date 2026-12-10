import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { addPoints } from "@/lib/rewards";
import { ArrowLeft, Play, RotateCcw, Trophy, Worm } from "lucide-react";

export const Route = createFileRoute("/_authenticated/games/taaban")({
  component: Taaban,
});

const CELL = 20;
const COLS = 20;
const ROWS = 20;

type P = { x: number; y: number };

function Taaban() {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [over, setOver] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [allowed, setAllowed] = useState<boolean | null>(null);

  const snake = useRef<P[]>([{ x: 8, y: 10 }]);
  const dir = useRef<P>({ x: 1, y: 0 });
  const next = useRef<P>({ x: 1, y: 0 });
  const food = useRef<P>({ x: 14, y: 10 });

  useEffect(() => {
    supabase.from("unlocked_items").select("item_key").then(({ data }) => {
      setAllowed(!!data?.some((d) => d.item_key === "taaban"));
    });
    const b = Number(localStorage.getItem("aic_taaban_best") || 0);
    setBest(b);
  }, []);

  const reset = () => {
    snake.current = [{ x: 8, y: 10 }];
    dir.current = { x: 1, y: 0 };
    next.current = { x: 1, y: 0 };
    food.current = { x: 14, y: 10 };
    setScore(0);
    setOver(false);
    setRunning(true);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const d = dir.current;
      if (e.key === "ArrowUp" && d.y === 0) next.current = { x: 0, y: -1 };
      if (e.key === "ArrowDown" && d.y === 0) next.current = { x: 0, y: 1 };
      if (e.key === "ArrowLeft" && d.x === 0) next.current = { x: -1, y: 0 };
      if (e.key === "ArrowRight" && d.x === 0) next.current = { x: 1, y: 0 };
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let last = 0;
    const step = 130;

    const draw = () => {
      ctx.clearRect(0, 0, cvs.width, cvs.height);
      ctx.fillStyle = "rgba(139,92,246,0.08)";
      ctx.fillRect(0, 0, cvs.width, cvs.height);
      // food
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(food.current.x * CELL + CELL / 2, food.current.y * CELL + CELL / 2, CELL / 2.6, 0, Math.PI * 2);
      ctx.fill();
      // snake
      snake.current.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? "#7c3aed" : "#a78bfa";
        const r = 6;
        const x = s.x * CELL + 1, y = s.y * CELL + 1, w = CELL - 2, h = CELL - 2;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        ctx.fill();
      });
    };

    const tick = (ts: number) => {
      raf = requestAnimationFrame(tick);
      if (!running) { draw(); return; }
      if (ts - last < step) return;
      last = ts;
      dir.current = next.current;
      const head = snake.current[0];
      const nh = { x: head.x + dir.current.x, y: head.y + dir.current.y };
      if (nh.x < 0 || nh.y < 0 || nh.x >= COLS || nh.y >= ROWS || snake.current.some((s) => s.x === nh.x && s.y === nh.y)) {
        setRunning(false);
        setOver(true);
        return;
      }
      snake.current = [nh, ...snake.current];
      if (nh.x === food.current.x && nh.y === food.current.y) {
        setScore((s) => s + 1);
        let f: P;
        do { f = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; }
        while (snake.current.some((s) => s.x === f.x && s.y === f.y));
        food.current = f;
      } else {
        snake.current.pop();
      }
      draw();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  // Award points once per finished run.
  useEffect(() => {
    if (!over) return;
    if (score > best) { setBest(score); localStorage.setItem("aic_taaban_best", String(score)); }
    if (score > 0) addPoints(Math.min(20, score)).catch(() => {});
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps

  const nudge = (x: number, y: number) => {
    const d = dir.current;
    if ((x !== 0 && d.x === 0) || (y !== 0 && d.y === 0)) next.current = { x, y };
  };

  if (allowed === false) {
    return (
      <div className="mx-auto max-w-md px-5 py-16 text-center">
        <Worm className="mx-auto h-12 w-12 text-primary" />
        <h1 className="mt-3 text-xl font-extrabold">{t("taaban")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("unlock_at", { n: 50 })}</p>
        <Link to="/games" className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground">
          <ArrowLeft className="h-4 w-4" /> {t("games")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-5 py-6">
      <div className="mb-4 flex items-center justify-between">
        <Link to="/games" className="rounded-full p-2 hover:bg-muted"><ArrowLeft className="h-5 w-5" /></Link>
        <div className="flex items-center gap-2 font-extrabold"><Worm className="h-5 w-5 text-primary" /> {t("taaban")}</div>
        <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">
          <Trophy className="h-3.5 w-3.5" /> {score}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-3xl border bg-card shadow-card">
        <canvas ref={canvasRef} width={COLS * CELL} height={ROWS * CELL} className="w-full touch-none" />
        {(!running || over) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80 backdrop-blur-sm">
            {over && <div className="text-lg font-extrabold">{t("game_over")} · {score}</div>}
            <button onClick={reset} className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 font-bold text-primary-foreground shadow-glow">
              {over ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4" />} {over ? t("restart") : t("play")}
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div />
        <Pad onClick={() => nudge(0, -1)} label="▲" />
        <div />
        <Pad onClick={() => nudge(-1, 0)} label="◀" />
        <Pad onClick={() => nudge(0, 1)} label="▼" />
        <Pad onClick={() => nudge(1, 0)} label="▶" />
      </div>
      <div className="mt-3 text-center text-xs text-muted-foreground">{t("best")}: {best}</div>
    </div>
  );
}

function Pad({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="rounded-2xl border bg-card py-4 text-lg font-bold shadow-card active:bg-muted">
      {label}
    </button>
  );
}
