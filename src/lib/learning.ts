import { z } from "zod";

export const learningInput = z.object({
  topic: z.string().trim().min(1).max(120),
  lang: z.string().regex(/^[a-z]{2,3}$/),
  action: z.enum(["explain", "ask", "check"]),
  message: z.string().trim().max(2000).default(""),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(12000) })).max(16).default([]),
}).refine(v => v.action === "explain" || v.message.length > 0);

export const quizQuestion = z.object({
  q: z.string().trim().min(1), options: z.array(z.string().trim().min(1)).length(3),
  answer: z.number().int().min(0).max(2), explanation: z.string().trim().min(1),
}).refine(q => new Set(q.options).size === 3);
export const learningReply = z.object({
  explanation: z.string().trim().min(1).max(12000),
  checkQuestion: z.string().max(1000), ready: z.boolean(),
  quiz: z.array(quizQuestion),
}).refine(v => v.ready ? v.quiz.length === 6 && new Set(v.quiz.map(q => q.q)).size === 6 : v.quiz.length === 0);
export type LearningReply = z.infer<typeof learningReply>;
export type LessonMessage = { role: "user" | "assistant"; parts: { type: "text"; text: string }[] };
export const lessonStateSchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), parts: z.array(z.object({ type: z.literal("text"), text: z.string().max(12000) })) })).max(80),
  reply: learningReply.nullable(), answers: z.array(z.number().int().min(0).max(2)).max(6), done: z.boolean(),
});
export type LessonState = z.infer<typeof lessonStateSchema>;
export const emptyLesson = (): LessonState => ({ messages: [], reply: null, answers: [], done: false });
export function acceptLearningReply(value: unknown, action: "explain" | "ask" | "check") {
  const reply = learningReply.parse(value);
  if (reply.ready && action !== "check") throw new Error("Understanding must be checked first");
  return reply;
}
export function lessonScore(quiz: LearningReply["quiz"], answers: number[]) {
  if (quiz.length !== 6 || answers.length !== 6) throw new Error("Complete six questions first");
  return quiz.reduce((sum, q, i) => sum + (q.answer === answers[i] ? 1 : 0), 0);
}
export const LEARNING_JSON_SCHEMA = {
  type: "object", properties: {
    explanation: { type: "string" }, checkQuestion: { type: "string" }, ready: { type: "boolean" },
    quiz: { type: "array", items: { type: "object", properties: { q: { type: "string" }, options: { type: "array", items: { type: "string" } }, answer: { type: "integer" }, explanation: { type: "string" } }, required: ["q", "options", "answer", "explanation"], additionalProperties: false } },
  }, required: ["explanation", "checkQuestion", "ready", "quiz"], additionalProperties: false,
};
