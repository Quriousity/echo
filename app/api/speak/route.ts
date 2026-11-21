import { openai, errorMessage } from "@/lib/server/openai";
import { DEFAULT_VOICE, VOICE_PRESETS, VOICES, type SpeakRequest } from "@/lib/talk/types";

// 영어 대답 텍스트 → mp3 음성 (받는 대로 브라우저로 흘려보낸다)
export async function POST(request: Request): Promise<Response> {
  try {
    const { text, voice } = (await request.json()) as SpeakRequest;
    if (!text?.trim()) return Response.json({ error: "Empty text" }, { status: 400 });

    const preset = VOICE_PRESETS[voice && VOICES.includes(voice) ? voice : DEFAULT_VOICE];

    const audio = await openai().audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice: preset.voice,
      input: text.slice(0, 4096),
      instructions: preset.instructions,
      response_format: "mp3",
    });
    return new Response(audio.body, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  } catch (err) {
    return Response.json({ error: errorMessage(err) }, { status: 500 });
  }
}
