import { openai, errorMessage } from "@/lib/server/openai";
import type { RomanizeRequest, RomanizeResponse } from "@/lib/types";

// 입력창에서 드래그한 병음·로마자의 변환 후보 (보내기 전에 골라 넣는다).
// 지시문은 고정해 프롬프트 캐시가 잡히게 하고 언어·문맥은 입력 쪽에 둔다.
const INSTRUCTIONS = `You are an input method (IME) for users without a Chinese or Japanese keyboard.
You receive the whole draft and the part of it the user selected. The selection is typed in pinyin (Chinese) or romaji (Japanese). Tone marks or tone numbers may be missing, and syllables may be run together or split oddly.
Return up to 3 candidate rewrites of the selected part only, best first. Each candidate replaces the selection inside the draft, so do not repeat the text around it:
- Convert the pinyin/romaji into natural writing: Simplified Chinese characters for Chinese; kanji, hiragana and katakana as a native writer would for Japanese.
- Use the rest of the draft only to choose the characters that fit the meaning. Keep characters or kana already inside the selection as they are.
- Keep English words, brand names, numbers and punctuation as they are.
- Candidates must differ in wording choice (for example homophones or different kanji); do not pad with near-duplicates. One candidate is fine when the reading is clear.
- Do not translate, add or drop meaning. Output only the rewritten text in each candidate.`;

const SCHEMA = {
  type: "object",
  properties: { candidates: { type: "array", items: { type: "string" } } },
  required: ["candidates"],
  additionalProperties: false,
};

export async function POST(request: Request): Promise<Response> {
  const started = Date.now();
  try {
    const req = (await request.json()) as RomanizeRequest;
    const text = req.text?.trim();
    if (!text) return Response.json({ error: "Empty text" }, { status: 400 });
    if (req.lang !== "zh" && req.lang !== "ja") return Response.json({ error: "lang must be zh or ja" }, { status: 400 });

    const context = req.context?.length ? `Recent conversation (oldest first):\n${req.context.slice(-4).join("\n")}\n\n` : "";
    const res = await openai().responses.create({
      model: req.model,
      reasoning: { effort: "none" },
      instructions: INSTRUCTIONS,
      input: `${context}Language: ${req.lang === "zh" ? "Chinese (pinyin)" : "Japanese (romaji)"}\nDraft:\n${req.draft?.trim() || text}\n\nSelected part to rewrite:\n${text}`,
      text: { format: { type: "json_schema", name: "ime", strict: true, schema: SCHEMA } },
    });

    const { candidates } = JSON.parse(res.output_text) as { candidates: string[] };
    // 같은 후보·입력과 똑같은 후보는 뺀다
    const unique = [...new Set(candidates.map((c) => c.trim()))].filter((c) => c && c !== text).slice(0, 3);
    return Response.json({ candidates: unique, ms: Date.now() - started } satisfies RomanizeResponse);
  } catch (err) {
    return Response.json({ error: errorMessage(err) } satisfies RomanizeResponse, { status: 500 });
  }
}
