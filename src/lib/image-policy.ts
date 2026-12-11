import { z } from "zod";

export const IMAGE_REFUSAL = "يا صديقي تبدو هذه رسمة صعبة على مخالب قطط . يمكنني رسم لك قطة تسافر الى عالم قطط";
export const imageInput = z.object({ prompt: z.string().trim().min(1).max(500), hd: z.boolean().optional() });

export function normalizeImagePrompt(prompt: string) {
  return prompt.normalize("NFKC").toLowerCase().replace(/[\u064B-\u065F\u0670\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, "").replace(/[أإآ]/g, "ا");
}

// Fast deterministic checks; semantic moderation must also approve every other prompt.
export function blockedImagePrompt(prompt: string) {
  const text = normalizeImagePrompt(prompt);
  const arabic = /انمي|انميات|ابطال خارق|بطل خارق|مارفل|ديزني|ناروتو|غوكو|جوكو|دراغون بول|دراجون بول|ون بيس|لوفي|بوكيمون|بيكاتشو|سبونج بوب|سبونجبوب|ميكي ماوس|باتمان|سوبرمان|سبايدر\s?مان|هاري بوتر|توم وجيري|سياس|انتخاب|ماو تسي تونغ|جوزيف ستالين|رئيس|حزب|برلمان|ترامب|بايدن|بوتين|نتنياهو|اوباما|هتلر|عنف|قتل|سلاح|مسدس|سكين|رعب/;
  const latin = /\b(anime|manga|superheroes?|marvel|disney|naruto|goku|pokemon|pikachu|sponge\s?bob|mickey\s?mouse|batman|superman|spider[ -]?man|politic\w*|joseph stalin|elections?|president|mao tsi tong|parliament|trump|biden|putin|netanyahu|obama|hitler|violence|kill|blood|sex|nude|weapons?|drugs?|guns?|knife|scary|horror|dead)\b/;
  return arabic.test(text) || latin.test(text) || /\b(one piece|dragon ball|tom and jerry|harry potter)\b/.test(text);
}
