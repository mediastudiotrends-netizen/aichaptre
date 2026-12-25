import { describe, expect, it } from "vitest";
import { acceptLearningReply, learningInput, lessonScore } from "@/lib/learning";
const quiz = Array.from({ length: 6 }, (_, i) => ({ q: `Question ${i}`, options: ["a", "b", "c"], answer: i % 3, explanation: "Why" }));
describe("lesson rules", () => {
  it("requires an answer to check understanding", () => { expect(learningInput.safeParse({ topic: "Math", lang: "ar", action: "check", message: "" }).success).toBe(false); });
  it("allows no quiz before the understanding check", () => { expect(() => acceptLearningReply({ explanation: "Great", checkQuestion: "", ready: true, quiz }, "explain")).toThrow(); });
  it("returns exactly six questions when ready", () => { expect(acceptLearningReply({ explanation: "Great", checkQuestion: "", ready: true, quiz }, "check").quiz).toHaveLength(6); expect(() => acceptLearningReply({ explanation: "Great", checkQuestion: "", ready: true, quiz: quiz.slice(0, 5) }, "check")).toThrow(); });
  it("does not give questions for incomplete understanding", () => { expect(acceptLearningReply({ explanation: "Try another example", checkQuestion: "Why?", ready: false, quiz: [] }, "check").ready).toBe(false); });
  it("rejects invalid answer keys", () => { expect(() => acceptLearningReply({ explanation: "Great", checkQuestion: "", ready: true, quiz: quiz.map(q => ({ ...q, answer: 3 })) }, "check")).toThrow(); });
  it("scores six answers accurately", () => { expect(lessonScore(quiz, [0, 1, 2, 0, 1, 2])).toBe(6); expect(lessonScore(quiz, [1, 2, 0, 1, 2, 0])).toBe(0); expect(() => lessonScore(quiz, [0])).toThrow(); });
});
