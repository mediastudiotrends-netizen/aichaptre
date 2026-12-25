import { createFileRoute } from "@tanstack/react-router";
import { AI_GATEWAY_URL, requireAiKey, pickModel, KID_SYSTEM } from "@/lib/ai-gateway.server";

type Body = { messages: Array<{ role: string; content: unknown }>; childName?: string; age?: number; lang?: string; speed?: string };

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { imageCallerAuthorized } = await import("@/lib/image-generation.server");
        if (!(await imageCallerAuthorized(request))) return new Response("Sign in required", { status: 401 });
        const body = (await request.json().catch(() => null)) as Body;
        if (!body || !Array.isArray(body.messages) || body.messages.length === 0) return new Response("Bad request", { status: 400 });
        if (body.messages.length > 100 || JSON.stringify(body).length > 100000) return new Response("Bad request", { status: 400 });
        const messages = body.messages.slice(-16).filter((m) => m && (m.role === "user" || m.role === "assistant") && (typeof m.content === "string" || Array.isArray(m.content)));
        if (!messages.length) return new Response("Bad request", { status: 400 });
        const res = await fetch(`${AI_GATEWAY_URL}/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${requireAiKey()}` },
          body: JSON.stringify({
            model: pickModel(body.speed || "balanced"),
            stream: true,
            messages: [{ role: "system", content: KID_SYSTEM(String(body.childName || "friend").slice(0, 40), Number(body.age) || 8, String(body.lang || "ar").slice(0, 5)) }, ...messages],
          }),
        });
        if (!res.ok || !res.body) {
          console.error("chat gateway error", res.status, await res.text());
          return new Response("AI unavailable", { status: 502 });
        }
        return new Response(res.body, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } });
      },
    },
  },
});
