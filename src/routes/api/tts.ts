import { createFileRoute } from "@tanstack/react-router";
import { AI_GATEWAY_URL, requireAiKey } from "@/lib/ai-gateway.server";

export const Route = createFileRoute("/api/tts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { imageCallerAuthorized } = await import("@/lib/image-generation.server");
        if (!(await imageCallerAuthorized(request))) return new Response("Sign in required", { status: 401 });
        const body = await request.json().catch(() => null);
        const { text, voice } = body ?? {};
        if (typeof text !== "string" || !text.trim() || text.length > 2000 || (voice !== undefined && typeof voice !== "string")) return new Response("bad input", { status: 400 });
        const key = requireAiKey();
        const res = await fetch(`${AI_GATEWAY_URL}/audio/speech`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: "openai/gpt-4o-mini-tts",
            input: text,
            voice: voice || "alloy",
            response_format: "mp3",
            instructions: "Speak in a friendly, warm, playful, kid-appropriate voice as Benson the cat.",
          }),
        });
        if (!res.ok) return new Response(await res.text(), { status: res.status });
        return new Response(res.body, { headers: { "Content-Type": "audio/mpeg" } });
      },
    },
  },
});
