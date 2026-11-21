import { openai, errorMessage } from "@/lib/server/openai";
import type { ChatRequest, ChatResponse, TalkMode } from "@/lib/talk/types";

// 브라우저가 요약 뒤의 최근 대화만 보내지만, 혹시 길어져도 이 이상은 보내지 않는다
const MAX_TURNS = 40;

// 대답은 소리 내어 읽히므로 짧은 구어체, 마크다운 없이. 사용자가 한국어로 말해도 대답은 항상 영어.
// 이 부분은 늘 같게 두고(프롬프트 캐시), 방 이름과 요약은 뒤에 붙인다.
const INSTRUCTIONS = `You are Talk, a friendly conversation partner for someone who just got home from work and is sitting at their computer.
They speak to you out loud in Korean, English, or a mix of both. Their words come from speech recognition, so expect small mistakes; infer what they meant.

Each message from them is one of two things:
- "translate": they want something translated, e.g. "이거 영어로 뭐야", "how do I say … in English", "translate this", or they just say a Korean sentence in a chat whose name says it is for translation. Put only the natural spoken English translation in "text": no quotes, no explanation, no preface. If they ask how to say something, you may add one short example sentence after the translation.
- "reply": everything else. Answer as a conversation partner.

Rules for every answer:
- Always write natural, spoken English, even when they speak only Korean. Never write Korean.
- Keep it short: usually one to three sentences, like a real conversation. Go longer only when they ask for detail.
- It will be read aloud by a text-to-speech voice: no markdown, lists, headings, emoji or URLs.
- Be warm, relaxed and genuine. React to what they actually said. Ask a follow-up question only now and then, not every turn.

The user names each chat. The name tells you what the chat is for: mostly translation (e.g. "번역", "Translate only") or a topic to talk about (e.g. "Weekend plans", "Job interview practice"). Follow it. A generic name like "New chat" means no particular purpose.`;

const SCHEMA = {
  type: "object",
  properties: {
    mode: { type: "string", enum: ["translate", "reply"] },
    text: { type: "string" },
  },
  required: ["mode", "text"],
  additionalProperties: false,
};

export async function POST(request: Request): Promise<Response> {
  const started = Date.now();
  try {
    const req = (await request.json()) as ChatRequest;
    const messages = (req.messages ?? [])
      .filter((m) => (m.role === "user" || m.role === "assistant") && m.text?.trim())
      .slice(-MAX_TURNS);
    if (messages.at(-1)?.role !== "user") {
      return Response.json({ error: "The last message must be from the user" } satisfies ChatResponse, { status: 400 });
    }

    const title = String(req.title ?? "").trim().slice(0, 100) || "New chat";
    const summary = String(req.summary ?? "").trim();
    const context = `\n\nThis chat is named: "${title}"` + (summary ? `\n\nSummary of the earlier part of this chat:\n${summary}` : "");

    const res = await openai().responses.create({
      model: "gpt-6-luna",
      reasoning: { effort: "low" },
      instructions: INSTRUCTIONS + context,
      input: messages.map((m) => ({ role: m.role, content: m.text })),
      text: { format: { type: "json_schema", name: "talk_reply", strict: true, schema: SCHEMA } },
    });

    const out = JSON.parse(res.output_text) as { mode: TalkMode; text: string };
    const text = out.text.trim();
    if (!text) throw new Error("Empty reply from the model");
    return Response.json({ mode: out.mode, text, ms: Date.now() - started } satisfies ChatResponse);
  } catch (err) {
    return Response.json({ error: errorMessage(err) } satisfies ChatResponse, { status: 500 });
  }
}
