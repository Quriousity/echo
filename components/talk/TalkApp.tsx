"use client";

import { LoaderCircle, Menu, Mic, Square, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { activeChat, DEFAULT_TITLE, useTalk } from "@/lib/talk/store";
import { isBusy, retry, sendText, sendVoice, speak, stopSpeaking } from "@/lib/talk/flow";
import type { TalkMessage } from "@/lib/talk/types";
import BackHome from "../BackHome";
import ThemeToggle from "../ThemeToggle";
import { PILL } from "../langTheme";
import { useSpaceKey } from "../useSpaceKey";
import ChatList from "./ChatList";
import ChatTitle from "./ChatTitle";
import TalkLogo from "./TalkLogo";
import { useRecorder } from "./useRecorder";
import VoicePicker from "./VoicePicker";

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export default function TalkApp() {
  const hydrate = useTalk((s) => s.hydrate);
  const hydrated = useTalk((s) => s.hydrated);
  const chat = useTalk(activeChat);
  const createChat = useTalk((s) => s.createChat);
  const autoplay = useTalk((s) => s.autoplay);
  const setAutoplay = useTalk((s) => s.setAutoplay);
  const speakingId = useTalk((s) => s.speakingId);
  const loadingVoiceId = useTalk((s) => s.loadingVoiceId);
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [draft, setDraft] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [showList, setShowList] = useState(false); // 좁은 화면에서 채팅 목록 열기
  const bottom = useRef<HTMLDivElement>(null);
  const recordingFor = useRef<string | null>(null); // 녹음을 시작한 방 (도중에 방을 옮겨도 그 방으로 보낸다)
  const messages = chat?.messages ?? [];
  const busy = isBusy(chat);
  const rec = useRecorder((blob) => {
    if (recordingFor.current) sendVoice(recordingFor.current, blob);
    recordingFor.current = null;
  });

  useEffect(() => {
    void hydrate();
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { hasKey: boolean }) => setHasKey(d.hasKey))
      .catch(() => setHasKey(false));
  }, [hydrate]);

  // 화면을 떠나면 읽던 대답을 멈춘다
  useEffect(() => () => stopSpeaking(), []);

  // 방을 바꾸거나 새 말풍선이 생기거나 마지막 말풍선 상태가 바뀌면 맨 아래로
  const lastKey = `${chat?.id}:${messages.length}:${messages.at(-1)?.status}`;
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [lastKey]);

  const newChat = () => {
    createChat();
    setEditingTitle(true); // 만들자마자 이름부터 정하게
    setShowList(false);
  };

  // 말하기 버튼 = 녹음 시작/끝. 봇이 말하는 중이면 끊고 바로 듣기 시작 (끼어들기)
  const toggleMic = () => {
    if (rec.recording) return rec.stop();
    if (busy || !chat) return;
    stopSpeaking();
    recordingFor.current = chat.id;
    void rec.start();
  };
  useSpaceKey(toggleMic);

  const submitDraft = () => {
    if (busy || !chat || !draft.trim()) return;
    stopSpeaking();
    sendText(chat.id, draft);
    setDraft("");
  };

  const status = rec.recording
    ? "Listening…"
    : messages.some((m) => m.status === "transcribing")
      ? "Writing down what you said…"
      : messages.some((m) => m.status === "thinking")
        ? "Thinking…"
        : loadingVoiceId
          ? "Getting the voice ready…"
          : speakingId
            ? "Speaking… (Space to cut in)"
            : "Press Space or the button and talk — Korean or English.";

  return (
    <div className="relative flex h-dvh">
      {/* 채팅 목록: 넓은 화면에서는 늘 보이고, 좁은 화면에서는 ☰ 로 연다 */}
      <aside
        className={`${showList ? "flex" : "hidden"} absolute inset-y-0 left-0 z-30 w-72 flex-col border-r border-line bg-bg md:static md:flex`}
      >
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <BackHome logo={<TalkLogo />} name="Talk" />
          <button type="button" onClick={() => setShowList(false)} title="Close" className="ml-auto rounded-full p-1 text-faint hover:bg-hover hover:text-fg md:hidden">
            <X size={20} aria-hidden />
          </button>
        </div>
        {hydrated && <ChatList onPick={() => setShowList(false)} onCreate={newChat} />}
      </aside>
      {showList && <div className="fixed inset-0 z-20 bg-black/30 md:hidden" onClick={() => setShowList(false)} />}

      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-2.5">
          <button type="button" onClick={() => setShowList(true)} className={`${PILL} px-2 md:hidden`} title="Chats">
            <Menu size={18} aria-hidden />
          </button>
          {chat && <ChatTitle chatId={chat.id} title={chat.title} editing={editingTitle} setEditing={setEditingTitle} />}
          <div className="ml-auto flex flex-wrap items-center gap-2 text-sm">
            <button
              type="button"
              onClick={() => {
                if (autoplay) stopSpeaking();
                setAutoplay(!autoplay);
              }}
              title="Read replies aloud automatically"
              className={PILL}
            >
              {autoplay ? <Volume2 size={16} aria-hidden /> : <VolumeX size={16} aria-hidden />}
              {autoplay ? "Voice on" : "Voice off"}
            </button>
            <VoicePicker />
            <ThemeToggle />
          </div>
        </header>

        {hasKey === false && (
          <div className="mx-3 mt-3 rounded-2xl bg-danger/10 px-4 py-2 text-sm text-danger">
            No OpenAI API key. Put <code>OPENAI_API_KEY=...</code> in <code>echo/.env.local</code> and restart the server.
          </div>
        )}

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-2xl flex-col gap-3 px-4 py-6">
            {chat && !messages.length && (
              <div className="mt-24 text-center text-muted">
                <div className="text-lg font-semibold text-fg">{chat.title === DEFAULT_TITLE ? "How was your day?" : chat.title}</div>
                <div className="mt-1 text-sm">Talk in Korean or English. I always answer in English.</div>
                <div className="mt-1 text-xs text-faint">Ask “이거 영어로 뭐야?” to get a translation instead of a reply.</div>
              </div>
            )}
            {chat?.summary && (
              <div className="rounded-2xl border border-dashed border-line px-4 py-2 text-xs text-faint" title={chat.summary}>
                Earlier messages are summarized for context.
              </div>
            )}
            {chat &&
              messages.map((m) => (
                <Bubble key={m.id} chatId={chat.id} msg={m} speaking={speakingId === m.id} loadingVoice={loadingVoiceId === m.id} disabled={busy} />
              ))}
            <div ref={bottom} />
          </div>
        </main>

        <footer className="border-t border-line px-4 py-3">
          <div className="mx-auto flex max-w-2xl flex-col gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMic}
                disabled={(busy || !chat) && !rec.recording}
                title="Start / stop talking (Space)"
                className={`flex h-12 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors disabled:opacity-40 ${
                  rec.recording ? "bg-danger text-white hover:opacity-90" : "bg-fg text-bg hover:opacity-85"
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${rec.recording ? "animate-pulse bg-white" : "bg-danger"}`} />
                {rec.recording ? `Done · ${clock(rec.elapsed)}` : "Talk"}
              </button>
              <form
                className="flex flex-1 items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitDraft();
                }}
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="…or type here"
                  className="h-12 min-w-0 flex-1 rounded-full border border-line bg-panel px-4 text-sm outline-none focus:border-faint"
                />
                <button type="submit" disabled={busy || !draft.trim()} className={`${PILL} h-12 px-4 disabled:opacity-40`}>
                  Send
                </button>
              </form>
            </div>
            <div className="flex items-center gap-2 px-1 text-xs text-muted">
              <span className="truncate">{status}</span>
              {rec.error && <span className="ml-auto truncate text-danger" title={rec.error}>Mic: {rec.error}</span>}
            </div>
          </div>
        </footer>
      </section>
    </div>
  );
}

function Bubble({ chatId, msg, speaking, loadingVoice, disabled }: { chatId: string; msg: TalkMessage; speaking: boolean; loadingVoice: boolean; disabled: boolean }) {
  const mine = msg.role === "user";
  const pending = msg.status === "transcribing" || msg.status === "thinking";
  return (
    <div className={`flex flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
      {msg.mode === "translate" && <span className="px-2 text-[11px] font-semibold uppercase tracking-wide text-accent">Translation</span>}
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-3xl px-4 py-2.5 text-[17px] leading-relaxed ${
          mine ? "rounded-br-lg bg-fg text-bg" : msg.mode === "translate" ? "rounded-bl-lg border border-accent/40 bg-accent/10" : "rounded-bl-lg bg-panel"
        } ${speaking ? "ring-2 ring-accent" : ""}`}
      >
        {pending ? (
          <span className="inline-flex animate-pulse items-center gap-1 opacity-60">
            {msg.status === "transcribing" && <Mic size={16} aria-hidden />}…
          </span>
        ) : (
          msg.text || "—"
        )}
      </div>
      <div className="flex items-center gap-2 px-2 text-xs text-faint">
        {mine && msg.input === "voice" && msg.status === "done" && <Mic size={12} strokeWidth={2.25} aria-label="Spoken" />}
        {!mine && msg.status === "done" && (
          <button type="button" onClick={() => (speaking ? stopSpeaking() : speak(msg.id))} className="inline-flex items-center gap-1 hover:text-fg">
            {loadingVoice ? (
              <LoaderCircle size={13} aria-hidden className="animate-spin" />
            ) : speaking ? (
              <Square size={11} fill="currentColor" aria-hidden />
            ) : (
              <Volume2 size={14} aria-hidden />
            )}
            {loadingVoice ? "Loading voice…" : speaking ? "Stop" : "Play"}
          </button>
        )}
        {msg.error && <span className="max-w-80 truncate text-danger" title={msg.error}>{msg.error}</span>}
        {msg.status === "error" && (
          <button type="button" disabled={disabled} onClick={() => retry(chatId, msg)} className="font-semibold text-fg hover:underline disabled:opacity-40">
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
