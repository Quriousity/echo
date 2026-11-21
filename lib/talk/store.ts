"use client";

import { create } from "zustand";
import { del as idbDel, get as idbGet, set as idbSet } from "idb-keyval";
import { DEFAULT_VOICE, VOICES, type TalkChat, type TalkMessage, type TalkVoice } from "./types";

const CHATS_KEY = "talk:chats"; // IndexedDB: 채팅방 전체 (텍스트만)
const ACTIVE_KEY = "talk:active"; // localStorage: 마지막으로 연 채팅방
const AUTOPLAY_KEY = "talk:autoplay";
const VOICE_KEY = "talk:voice";
const LEGACY_KEY = "talk:conversation"; // 채팅방 도입 전 한 줄짜리 대화 (지운다)

export const DEFAULT_TITLE = "New chat";

type TalkState = {
  hydrated: boolean;
  chats: TalkChat[];
  activeId: string | null;
  autoplay: boolean; // 대답이 오면 바로 읽어 줄지
  voice: TalkVoice; // 대답을 읽어 줄 목소리
  speakingId: string | null; // 지금 소리 내는 것 (대답 id, 또는 목소리 미리 듣기 "sample:<voice>")
  loadingVoiceId: string | null; // 음성을 받아 오는 중인 것 (같은 형식)
  hydrate: () => Promise<void>;
  createChat: (title?: string) => string;
  selectChat: (id: string) => void;
  renameChat: (id: string, title: string) => void;
  deleteChat: (id: string) => void;
  addMessage: (chatId: string, m: TalkMessage) => void;
  updateMessage: (chatId: string, msgId: string, patch: Partial<TalkMessage>) => void;
  removeMessage: (chatId: string, msgId: string) => void;
  setSummary: (chatId: string, summary: string, through: string) => void;
  setAutoplay: (on: boolean) => void;
  setVoice: (voice: TalkVoice) => void;
  setSpeaking: (id: string | null) => void;
  setLoadingVoice: (id: string | null) => void;
};

const newChat = (title = DEFAULT_TITLE): TalkChat => {
  const now = Date.now();
  return { id: crypto.randomUUID(), title, createdAt: now, updatedAt: now, messages: [], summary: "", summarizedThrough: null };
};

export const useTalk = create<TalkState>((set, get) => {
  // 한 채팅방만 고친다. touch: 목록 정렬용 "마지막 대화 시각"을 올릴지
  const editChat = (chatId: string, fn: (c: TalkChat) => TalkChat, touch = true) => {
    set({ chats: get().chats.map((c) => (c.id === chatId ? { ...fn(c), ...(touch ? { updatedAt: Date.now() } : {}) } : c)) });
    persist();
  };

  return {
    hydrated: false,
    chats: [],
    activeId: null,
    autoplay: true,
    voice: DEFAULT_VOICE,
    speakingId: null,
    loadingVoiceId: null,

    hydrate: async () => {
      if (get().hydrated) return;
      let chats: TalkChat[] = [];
      try {
        localStorage.removeItem(LEGACY_KEY);
        const autoplay = localStorage.getItem(AUTOPLAY_KEY) !== "off";
        const savedVoice = localStorage.getItem(VOICE_KEY) as TalkVoice | null;
        set({ autoplay, voice: savedVoice && VOICES.includes(savedVoice) ? savedVoice : DEFAULT_VOICE });
        // 끝난 말만 되살린다 (받아 적는 중/생각 중이던 건 새로고침으로 끊겼다)
        chats = ((await idbGet<TalkChat[]>(CHATS_KEY)) ?? []).map((c) => ({ ...c, messages: c.messages.filter((m) => m.status === "done") }));
      } catch {
        /* 저장된 값이 깨졌으면 빈 목록으로 시작 */
      }
      if (!chats.length) chats = [newChat()];
      const saved = localStorage.getItem(ACTIVE_KEY);
      const activeId = chats.some((c) => c.id === saved) ? saved : [...chats].sort((a, b) => b.updatedAt - a.updatedAt)[0].id;
      set({ chats, activeId, hydrated: true });
    },

    createChat: (title) => {
      const chat = newChat(title?.trim() || DEFAULT_TITLE);
      set({ chats: [chat, ...get().chats], activeId: chat.id });
      saveActive(chat.id);
      persist();
      return chat.id;
    },
    selectChat: (id) => {
      set({ activeId: id });
      saveActive(id);
    },
    renameChat: (id, title) => editChat(id, (c) => ({ ...c, title: title.trim() || DEFAULT_TITLE }), false),
    deleteChat: (id) => {
      let chats = get().chats.filter((c) => c.id !== id);
      if (!chats.length) chats = [newChat()];
      const activeId = get().activeId === id ? [...chats].sort((a, b) => b.updatedAt - a.updatedAt)[0].id : get().activeId;
      set({ chats, activeId });
      if (activeId) saveActive(activeId);
      persist();
    },

    addMessage: (chatId, m) => editChat(chatId, (c) => ({ ...c, messages: [...c.messages, m] })),
    updateMessage: (chatId, msgId, patch) =>
      editChat(chatId, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === msgId ? { ...m, ...patch } : m)) })),
    removeMessage: (chatId, msgId) => editChat(chatId, (c) => ({ ...c, messages: c.messages.filter((m) => m.id !== msgId) }), false),
    setSummary: (chatId, summary, through) => editChat(chatId, (c) => ({ ...c, summary, summarizedThrough: through }), false),

    setAutoplay: (autoplay) => {
      set({ autoplay });
      try {
        localStorage.setItem(AUTOPLAY_KEY, autoplay ? "on" : "off");
      } catch {}
    },
    setVoice: (voice) => {
      set({ voice });
      try {
        localStorage.setItem(VOICE_KEY, voice);
      } catch {}
    },
    setSpeaking: (speakingId) => set({ speakingId }),
    setLoadingVoice: (loadingVoiceId) => set({ loadingVoiceId }),
  };
});

export const activeChat = (s: Pick<TalkState, "chats" | "activeId">) => s.chats.find((c) => c.id === s.activeId) ?? null;
export const findChat = (chatId: string) => useTalk.getState().chats.find((c) => c.id === chatId) ?? null;

function saveActive(id: string) {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {}
}

// 글자 하나 바뀔 때마다 쓰지 않도록 잠깐 모았다가 저장
let timer: ReturnType<typeof setTimeout> | null = null;
function persist() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    const { chats } = useTalk.getState();
    void (chats.length ? idbSet(CHATS_KEY, chats) : idbDel(CHATS_KEY)).catch(() => {});
  }, 300);
}
