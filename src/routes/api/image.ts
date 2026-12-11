import { createFileRoute } from "@tanstack/react-router";
import { IMAGE_REFUSAL, imageInput } from "@/lib/image-policy";

export const Route = createFileRoute("/api/image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const reply = (data: object, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
        try {
          const { imageCallerAuthorized, imagePromptAllowed, drawSafeImage } = await import("@/lib/image-generation.server");
          if (!(await imageCallerAuthorized(request))) return reply({ message: "يرجى تسجيل الدخول أو المتابعة كضيف أولاً." }, 401);
          const parsed = imageInput.safeParse(await request.json().catch(() => null));
          if (!parsed.success) return reply({ blocked: true, message: "يا صديقي، اكتب فكرة قصيرة وجميلة مثل: قطة صغيرة تلعب بالكرة." }, 400);
          const { prompt, hd } = parsed.data;
          if (!(await imagePromptAllowed(prompt))) return reply({ blocked: true, message: IMAGE_REFUSAL });
          const image = await drawSafeImage(prompt, hd);
          return image ? reply({ image }) : reply({ message: "يا صديقي، لم أستطع رسم هذه الصورة الآن. جرّب فكرة لطيفة أخرى." });
        } catch {
          // Fail closed: never generate if moderation or the gateway is unavailable.
          return reply({ message: "يا صديقي، تعبت مخالبي قليلاً. حاول مرة أخرى بعد قليل." }, 503);
        }
      },
    },
  },
});
