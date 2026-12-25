import { createFileRoute } from "@tanstack/react-router";
import { learningInput } from "@/lib/learning";
export const Route = createFileRoute("/api/learn")({
  server: { handlers: { POST: async ({ request }) => {
    const { imageCallerAuthorized } = await import("@/lib/image-generation.server");
    if (!(await imageCallerAuthorized(request))) return new Response("Sign in required", { status: 401 });
    const parsed = learningInput.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return new Response("Invalid lesson", { status: 400 });
    const { teachLesson } = await import("@/lib/learning.server");
    const encoder = new TextEncoder();
    const stream = new ReadableStream({ async start(controller) {
      const send = (data: object) => { try { controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`)); } catch { /* The server still drains a generation if the visitor leaves. */ } };
      send({ type: "progress" });
      try { const data = await teachLesson(parsed.data, () => send({ type: "progress" })); send({ type: "result", data }); }
      catch { send({ type: "error" }); }
      finally { try { controller.close(); } catch { /* closed */ } }
    } });
    return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" } });
  } } },
});
