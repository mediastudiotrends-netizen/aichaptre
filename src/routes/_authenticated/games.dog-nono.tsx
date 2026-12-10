import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Dog, Play, RotateCw } from "lucide-react";

export const Route = createFileRoute("/_authenticated/games/dog-nono")({
  component: DogNono,
});

// Harder Flappy-style — faster, smaller gap, varying pipe frequency.
function DogNono() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => (typeof window !== "undefined" ? +(localStorage.getItem("dn_best") || 0) : 0));
  const [running, setRunning] = useState(false);
  const state = useRef({ y: 200, v: 0, pipes: [] as { x: number; gap: number; scored?: boolean }[], t: 0, score: 0, speed: 4 });

  useEffect(() => {
    const c = canvasRef.current!;
    const ctx = c.getContext("2d")!;
    const W = c.width, H = c.height;
    let raf = 0;

    const reset = () => { state.current = { y: H / 2, v: 0, pipes: [], t: 0, score: 0, speed: 4 }; setScore(0); };

    const drawDog = (x: number, y: number) => {
      // Vector cartoon dog head, no emoji
      ctx.save();
      ctx.translate(x, y);
      // Ears
      ctx.fillStyle = "#7c3aed";
      ctx.beginPath(); ctx.moveTo(-14, -10); ctx.lineTo(-6, -22); ctx.lineTo(-2, -8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, -10); ctx.lineTo(6, -22); ctx.lineTo(2, -8); ctx.closePath(); ctx.fill();
      // Head
      ctx.fillStyle = "#a855f7";
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
      // Snout
      ctx.fillStyle = "#f5d0fe";
      ctx.beginPath(); ctx.arc(0, 6, 8, 0, Math.PI * 2); ctx.fill();
      // Nose
      ctx.fillStyle = "#1f2937";
      ctx.beginPath(); ctx.arc(0, 3, 2.5, 0, Math.PI * 2); ctx.fill();
      // Eyes
      ctx.beginPath(); ctx.arc(-6, -3, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6, -3, 2, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const loop = () => {
      const s = state.current;
      // Harder: stronger gravity, faster horizontal, tighter gap, more frequent spawns
      s.v += 0.65;
      s.y += s.v;
      s.t++;
      // ramp difficulty
      if (s.t % 300 === 0) s.speed = Math.min(8, s.speed + 0.4);
      const gapSize = Math.max(80, 130 - s.score * 2); // shrinks as you score
      const spawnEvery = Math.max(45, 70 - Math.floor(s.score / 3) * 3);
      if (s.t % spawnEvery === 0) s.pipes.push({ x: W, gap: 90 + Math.random() * (H - 220) });
      s.pipes.forEach((p) => (p.x -= s.speed));
      s.pipes = s.pipes.filter((p) => p.x > -60);
      // collide + score (dog radius ~18)
      let dead = false;
      if (s.y < 18 || s.y > H - 18) dead = true;
      for (const p of s.pipes) {
        const half = gapSize / 2;
        if (p.x < 68 && p.x > 4) {
          if (s.y < p.gap - half || s.y > p.gap + half) dead = true;
          if (!p.scored && p.x < 32) { p.scored = true; s.score++; setScore(s.score); }
        }
      }

      // draw
      const grd = ctx.createLinearGradient(0, 0, 0, H);
      grd.addColorStop(0, "#f5f3ff");
      grd.addColorStop(1, "#e9d5ff");
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H);
      // pipes
      ctx.fillStyle = "#7c3aed";
      s.pipes.forEach((p) => {
        const half = gapSize / 2;
        ctx.fillRect(p.x, 0, 50, p.gap - half);
        ctx.fillRect(p.x, p.gap + half, 50, H - (p.gap + half));
        // caps
        ctx.fillStyle = "#6d28d9";
        ctx.fillRect(p.x - 4, p.gap - half - 12, 58, 12);
        ctx.fillRect(p.x - 4, p.gap + half, 58, 12);
        ctx.fillStyle = "#7c3aed";
      });
      // dog
      drawDog(36, s.y);

      if (dead) {
        setRunning(false);
        const b = Math.max(best, s.score);
        setBest(b);
        localStorage.setItem("dn_best", String(b));
        return;
      }
      raf = requestAnimationFrame(loop);
    };

    if (running) { reset(); raf = requestAnimationFrame(loop); }
    const jump = () => { state.current.v = -9; };
    const key = (e: KeyboardEvent) => { if (e.code === "Space") { e.preventDefault(); jump(); } };
    c.addEventListener("pointerdown", jump);
    window.addEventListener("keydown", key);
    return () => { cancelAnimationFrame(raf); c.removeEventListener("pointerdown", jump); window.removeEventListener("keydown", key); };
  }, [running]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-4 flex items-center gap-3">
        <Link to="/games" className="rounded-full p-2 hover:bg-muted"><ArrowLeft className="h-5 w-5" /></Link>
        <Dog className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-extrabold">Dog nono</h1>
      </div>
      <div className="mb-3 flex items-center justify-between rounded-2xl border bg-card p-3">
        <div>Score: <b className="text-primary">{score}</b></div>
        <div>Best: <b>{best}</b></div>
      </div>
      <div className="relative rounded-3xl overflow-hidden border shadow-card">
        <canvas ref={canvasRef} width={400} height={560} className="w-full touch-none" />
        {!running && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 text-white">
            <Dog className="h-20 w-20" />
            <button onClick={() => setRunning(true)} className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground shadow-glow">
              {score > 0 ? <><RotateCw className="h-4 w-4" /> Play again</> : <><Play className="h-4 w-4" /> Start</>}
            </button>
            <p className="mt-3 text-sm opacity-90">Tap or press Space to jump</p>
          </div>
        )}
      </div>
    </div>
  );
}
