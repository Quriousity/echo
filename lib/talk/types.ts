// Talk: 말로 하는 영어 대화 챗봇. 메신저처럼 채팅방을 여러 개 두고, 방 이름이 그 방의 목적(번역 위주 / 특정 주제)이 된다.

export type TalkRole = "user" | "assistant";
// transcribing: 내 음성을 받아 적는 중 · thinking: 대답 만드는 중
export type TalkStatus = "transcribing" | "thinking" | "done" | "error";
// 봇 말풍선 종류: 번역해 달라는 요청에 대한 번역 / 그냥 대화
export type TalkMode = "translate" | "reply";

export type TalkMessage = {
  id: string;
  role: TalkRole;
  input?: "voice" | "text"; // 내 말을 어떻게 넣었는지
  mode?: TalkMode; // 봇 말풍선만
  status: TalkStatus;
  text: string;
  error?: string;
};

export type TalkChat = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: TalkMessage[];
  // 긴 대화는 앞부분을 요약으로 접는다: summary 는 summarizedThrough(메시지 id)까지의 요약
  summary: string;
  summarizedThrough: string | null;
};

// 서버 API 요청/응답
export type ChatTurn = { role: TalkRole; text: string };
export type ChatRequest = { title: string; summary: string; messages: ChatTurn[] };
export type ChatResponse = { mode: TalkMode; text: string; ms: number } | { error: string };
export type SummarizeRequest = { title: string; summary: string; messages: ChatTurn[] };
export type SummarizeResponse = { summary: string } | { error: string };
export type SpeakRequest = { text: string; voice?: TalkVoice };

// 고를 수 있는 목소리 = OpenAI gpt-4o-mini-tts 내장 목소리 + 말투 지시.
// "low": 낮게 깔고 억양은 적게, 하지만 처지지 않고 편안하게
const WARM = "Speak like a friend chatting in the evening: warm, relaxed, natural pace.";
const LOW_CALM =
  "Speak in a low, deep register with a calm, even, understated delivery. Keep the pitch steady with little rise and fall, matter-of-fact and quietly confident. Not sad, not tired: relaxed and at ease, with a hint of dry warmth. Unhurried pace.";

export const VOICE_PRESETS = {
  marin: { label: "Marin", voice: "marin", instructions: WARM },
  cedar: { label: "Cedar", voice: "cedar", instructions: WARM },
  coral: { label: "Coral", voice: "coral", instructions: WARM },
  sage: { label: "Sage", voice: "sage", instructions: WARM },
  ash: { label: "Ash", voice: "ash", instructions: WARM },
  verse: { label: "Verse", voice: "verse", instructions: WARM },
  "ash-low": { label: "Ash · low & calm", voice: "ash", instructions: LOW_CALM },
  "echo-low": { label: "Echo · low & calm", voice: "echo", instructions: LOW_CALM },
} as const;
export type TalkVoice = keyof typeof VOICE_PRESETS;
export const VOICES = Object.keys(VOICE_PRESETS) as TalkVoice[];
export const DEFAULT_VOICE: TalkVoice = "marin";
export const VOICE_SAMPLE = "Hey, welcome home. How did your day go?";
