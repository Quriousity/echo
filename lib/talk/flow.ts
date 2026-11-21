"use client";

import { findChat, useTalk } from "./store";
import {
  VOICE_SAMPLE,
  type ChatRequest,
  type ChatResponse,
  type ChatTurn,
  type SpeakRequest,
  type SummarizeRequest,
  type SummarizeResponse,
  type TalkChat,
  type TalkMessage,
  type TalkVoice,
} from "./types";
import type { TranscribeResponse } from "../types";

// 요약으로 접기: 아직 접지 않은 말이 SUMMARIZE_AT 개를 넘으면, 최근 KEEP_RECENT 개만 남기고 앞부분을 요약에 합친다
const SUMMARIZE_AT = 30;
const KEEP_RECENT = 10;

// 실패 시 다시 받아 적을 수 있게 내 음성은 글자가 나올 때까지 들고 있는다
const pendingAudio = new Map<string, Blob>();
// 한 번 만든 음성은 이 화면에 있는 동안 다시 듣기에 재사용 (새로고침하면 새로 만든다)
const voiceCache = new Map<string, string>();
const summarizing = new Set<string>();
let player: HTMLAudioElement | null = null;
let speakToken = 0; // 끼어들면 올라간다 → 늦게 도착한 음성은 재생하지 않는다

const id = () => crypto.randomUUID();
const extension = (type: string) => (type.includes("mp4") ? "mp4" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm");
const turns = (messages: TalkMessage[]): ChatTurn[] => messages.filter((m) => m.status === "done").map((m) => ({ role: m.role, text: m.text }));

// 받아 적기나 대답을 기다리는 중이면 그 방에서는 새 말을 받지 않는다 (대답 순서가 꼬이지 않게)
export const isBusy = (chat: TalkChat | null) => Boolean(chat?.messages.some((m) => m.status === "transcribing" || m.status === "thinking"));

// 요약에 아직 안 들어간 말 (요약 지점 다음부터)
function unsummarized(chat: TalkChat): TalkMessage[] {
  const at = chat.summarizedThrough ? chat.messages.findIndex((m) => m.id === chat.summarizedThrough) : -1;
  return chat.messages.slice(at + 1);
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return readJson<T>(res, url);
}

async function readJson<T>(res: Response, url: string): Promise<T> {
  try {
    return (await res.json()) as T;
  } catch {
    throw new Error(`${url} returned an invalid response (HTTP ${res.status})`);
  }
}

export function sendVoice(chatId: string, blob: Blob) {
  const msgId = id();
  pendingAudio.set(msgId, blob);
  useTalk.getState().addMessage(chatId, { id: msgId, role: "user", input: "voice", status: "transcribing", text: "" });
  void transcribe(chatId, msgId);
}

export function sendText(chatId: string, text: string) {
  const trimmed = text.trim();
  if (!trimmed) return;
  useTalk.getState().addMessage(chatId, { id: id(), role: "user", input: "text", status: "done", text: trimmed });
  void reply(chatId);
}

export function retry(chatId: string, msg: TalkMessage) {
  const { updateMessage, removeMessage } = useTalk.getState();
  if (msg.role === "user" && pendingAudio.has(msg.id)) {
    updateMessage(chatId, msg.id, { status: "transcribing", error: undefined });
    void transcribe(chatId, msg.id);
  } else if (msg.role === "assistant") {
    removeMessage(chatId, msg.id);
    void reply(chatId);
  }
}

export function deleteChat(chatId: string) {
  const chat = findChat(chatId);
  if (chat?.messages.some((m) => m.id === useTalk.getState().speakingId || m.id === useTalk.getState().loadingVoiceId)) stopSpeaking();
  chat?.messages.forEach((m) => pendingAudio.delete(m.id));
  useTalk.getState().deleteChat(chatId);
}

async function transcribe(chatId: string, msgId: string) {
  const { updateMessage, removeMessage } = useTalk.getState();
  const blob = pendingAudio.get(msgId);
  if (!blob) return;
  try {
    const form = new FormData();
    form.append("file", blob, `talk.${extension(blob.type)}`);
    form.append("langs", JSON.stringify(["ko", "en"]));
    const res = await readJson<TranscribeResponse>(await fetch("/api/transcribe", { method: "POST", body: form }), "/api/transcribe");
    if ("error" in res) throw new Error(res.error);
    pendingAudio.delete(msgId);
    // 아무 말도 없거나 "음…", "네네" 뿐이면 대답하지 않고 지운다
    if (!res.text || res.filler) {
      removeMessage(chatId, msgId);
      return;
    }
    updateMessage(chatId, msgId, { status: "done", text: res.text });
    await reply(chatId);
  } catch (err) {
    updateMessage(chatId, msgId, { status: "error", error: (err as Error).message });
  }
}

async function reply(chatId: string) {
  const { addMessage, updateMessage } = useTalk.getState();
  const chat = findChat(chatId);
  if (!chat) return;
  const body: ChatRequest = { title: chat.title, summary: chat.summary, messages: turns(unsummarized(chat)) };
  const msgId = id();
  addMessage(chatId, { id: msgId, role: "assistant", status: "thinking", text: "" });
  try {
    const res = await postJson<ChatResponse>("/api/chat", body);
    if ("error" in res) throw new Error(res.error);
    updateMessage(chatId, msgId, { status: "done", mode: res.mode, text: res.text });
    // 다른 방으로 옮겨 갔으면 소리 내지 않는다 (말풍선에서 🔊 로 들을 수 있다)
    if (useTalk.getState().autoplay && useTalk.getState().activeId === chatId) speak(msgId);
    void maybeSummarize(chatId);
  } catch (err) {
    updateMessage(chatId, msgId, { status: "error", error: (err as Error).message });
  }
}

// 대화가 길어지면 앞부분을 요약에 합친다. 실패해도 대화는 그대로 이어진다 (다음 대답 뒤에 다시 시도).
async function maybeSummarize(chatId: string) {
  const chat = findChat(chatId);
  if (!chat || summarizing.has(chatId)) return;
  const recent = unsummarized(chat).filter((m) => m.status === "done");
  if (recent.length < SUMMARIZE_AT) return;
  const fold = recent.slice(0, recent.length - KEEP_RECENT);
  summarizing.add(chatId);
  try {
    const res = await postJson<SummarizeResponse>("/api/summarize", {
      title: chat.title,
      summary: chat.summary,
      messages: turns(fold),
    } satisfies SummarizeRequest);
    if ("error" in res) throw new Error(res.error);
    useTalk.getState().setSummary(chatId, res.summary, fold.at(-1)!.id);
  } catch (err) {
    console.warn("Talk: summary failed", err);
  } finally {
    summarizing.delete(chatId);
  }
}

// 대답 읽어 주기 (지금 고른 목소리로). 다른 걸 읽는 중이면 끊고 이걸 읽는다.
export function speak(msgId: string) {
  const chat = useTalk.getState().chats.find((c) => c.messages.some((m) => m.id === msgId));
  const msg = chat?.messages.find((m) => m.id === msgId);
  if (!chat || !msg?.text) return;
  void play(msgId, msg.text, useTalk.getState().voice, (error) => useTalk.getState().updateMessage(chat.id, msgId, { error: `Voice: ${error}` }));
}

// 목소리 미리 듣기: 같은 예문을 그 목소리로
export function previewVoice(voice: TalkVoice, onError: (error: string) => void) {
  void play(`sample:${voice}`, VOICE_SAMPLE, voice, onError);
}

// key: 화면에서 "지금 재생 중인 것"을 가리키는 값 (대답 id 또는 sample:<voice>)
async function play(key: string, text: string, voice: TalkVoice, onError: (error: string) => void) {
  const { setSpeaking, setLoadingVoice } = useTalk.getState();
  stopSpeaking();
  const token = speakToken;
  const cacheKey = `${voice}:${key}`; // 목소리를 바꾸면 같은 대답도 새로 만든다
  try {
    let url = voiceCache.get(cacheKey);
    if (!url) {
      setLoadingVoice(key);
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, voice } satisfies SpeakRequest),
      });
      if (!res.ok) throw new Error((await readJson<{ error?: string }>(res, "/api/speak")).error ?? `HTTP ${res.status}`);
      url = URL.createObjectURL(await res.blob());
      voiceCache.set(cacheKey, url);
    }
    // 음성을 받는 사이 사용자가 끼어들었으면(다른 걸 재생하거나 녹음 시작) 재생하지 않는다
    if (token !== speakToken) return;
    setLoadingVoice(null);
    const audio = new Audio(url);
    player = audio;
    audio.onended = audio.onpause = () => {
      if (player === audio) {
        player = null;
        setSpeaking(null);
      }
    };
    setSpeaking(key);
    await audio.play();
  } catch (err) {
    if (token !== speakToken) return;
    setLoadingVoice(null);
    setSpeaking(null);
    onError((err as Error).message);
  }
}

export function stopSpeaking() {
  const { setSpeaking, setLoadingVoice } = useTalk.getState();
  speakToken++;
  setLoadingVoice(null);
  if (player) {
    const p = player;
    player = null;
    p.pause();
  }
  setSpeaking(null);
}
