import { createFileRoute } from "@tanstack/react-router";
import { AI_GATEWAY_URL, requireAiKey } from "@/lib/ai-gateway.server";

export const Route = createFileRoute("/api/image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { prompt, hd } = (await request.json()) as { prompt: string; hd?: boolean };
        const friendly = (message: string) =>
          new Response(JSON.stringify({ blocked: true, message }), {
            headers: { "Content-Type": "application/json" },
          });
        if (!prompt || prompt.length > 500) {
          return friendly("يا صديقي، اكتب فكرة قصيرة وجميلة مثل: قطة صغيرة تلعب بالكرة.");
        }
        const key = requireAiKey();
        const banned = /(violence|kill|blood|sex|nude|weapon|drug|gun|knife|scary|horror|dead|عنف|قتل|دم|سلاح|مسدس|سكين|مخيف|رعب|ميت)/i;
        if (banned.test(prompt)) {
          return friendly("يا صديقي، بدلاً من أن تطلب هذا، يمكننا رسم صورة جميلة: أرنب لطيف في حديقة مليئة بالورود، أو صاروخ ملون بين النجوم. جرّب فكرة سعيدة وسأرسمها لك.");
        }
        const qualityHint = hd ? " Ultra-high 2K resolution, crisp sharp details, richly textured." : "";
        const toddlerStyle = " Designed for a child aged 6 or younger: very simple composition, one or two big friendly subjects, large rounded shapes, thick clean outlines, bright cheerful primary colors, soft plain background, smiling faces, picture-book illustration, no text, no letters, no small scary details, nothing frightening.";
        const res = await fetch(`${AI_GATEWAY_URL}/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: hd ? "google/gemini-3-pro-image" : "google/gemini-2.5-flash-image",
            messages: [{ role: "user", content: `A kid-friendly, cheerful, colorful illustration: ${prompt}. Cartoon style, safe for children, no scary elements.${toddlerStyle}${qualityHint}` }],
            modalities: ["image", "text"],
          }),
        });
        const text = await res.text();
        if (!res.ok) {
          return friendly("يا صديقي، لم أستطع رسم هذه الصورة الآن. جرّب فكرة لطيفة أخرى مثل: دبٌّ صغير يحمل بالوناً.");
        }
        const data = JSON.parse(text);
        // Find image url in response
        const msg = data.choices?.[0]?.message;
        const imgUrl = msg?.images?.[0]?.image_url?.url || msg?.content?.match?.(/data:image[^"\s)]+/)?.[0];
        if (!imgUrl) {
          return friendly("يا صديقي، هذه الفكرة صعبة قليلاً. اطلب صورة جميلة مثل: شمس مبتسمة فوق بحر أزرق.");
        }
        return new Response(JSON.stringify({ image: imgUrl }), { headers: { "Content-Type": "application/json" } });
      },
    },
  },
});
