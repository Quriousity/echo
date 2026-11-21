import { openai, errorMessage } from "@/lib/server/openai";
import type { SummarizeRequest, SummarizeResponse } from "@/lib/talk/types";

// 긴 대화의 앞부분 → 기존 요약에 합친 새 요약. 다음 대답부터 요약 + 최근 대화만 보낸다.
const INSTRUCTIONS = `You keep a running summary of a chat between a user and their conversation partner, Talk.
You get the current summary (may be empty) and the next part of the chat. Return an updated summary that merges both.
Keep what matters for continuing the conversation: facts about the user and their life, people and names, plans and decisions, opinions and preferences, open questions, and phrases they asked to have translated.
Drop small talk and anything already covered. Write plain English sentences, no lists or markdown, at most 200 words.`;

export async function POST(request: Request): Promise<Response> {
  try {
    const req = (await request.json()) as SummarizeRequest;
    const lines = (req.messages ?? []).filter((m) => m.text?.trim()).map((m) => `${m.role === "user" ? "User" : "Talk"}: ${m.text}`);
    if (!lines.length) return Response.json({ error: "Nothing to summarize" } satisfies SummarizeResponse, { status: 400 });

    const res = await openai().responses.create({
      model: "gpt-6-luna",
      reasoning: { effort: "low" },
      instructions: INSTRUCTIONS,
      input: `Chat name: "${String(req.title ?? "").slice(0, 100)}"\n\nCurrent summary:\n${req.summary?.trim() || "(none)"}\n\nNext part of the chat:\n${lines.join("\n")}`,
    });

    const summary = res.output_text.trim();
    if (!summary) throw new Error("Empty summary from the model");
    return Response.json({ summary } satisfies SummarizeResponse);
  } catch (err) {
    return Response.json({ error: errorMessage(err) } satisfies SummarizeResponse, { status: 500 });
  }
}
