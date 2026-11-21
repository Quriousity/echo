"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTalk } from "@/lib/talk/store";
import { deleteChat, isBusy } from "@/lib/talk/flow";
import type { TalkChat } from "@/lib/talk/types";
import ConfirmDialog from "./ConfirmDialog";

const when = (t: number) => {
  const d = new Date(t);
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString([], { month: "short", day: "numeric" });
};

// 왼쪽 채팅방 목록 (최근 대화한 순)
export default function ChatList({ onPick, onCreate }: { onPick: () => void; onCreate: () => void }) {
  const chats = useTalk((s) => s.chats);
  const activeId = useTalk((s) => s.activeId);
  const selectChat = useTalk((s) => s.selectChat);
  const sorted = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);
  const [deleting, setDeleting] = useState<TalkChat | null>(null); // 지울지 묻는 중인 방

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="p-3">
        <button
          type="button"
          onClick={onCreate}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-fg text-sm font-semibold text-bg hover:opacity-85"
        >
          <Plus size={18} strokeWidth={2.5} aria-hidden />
          New chat
        </button>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {sorted.map((c) => {
          const last = c.messages.filter((m) => m.status === "done").at(-1);
          const active = c.id === activeId;
          return (
            <li key={c.id} className="group relative">
              <button
                type="button"
                onClick={() => {
                  selectChat(c.id);
                  onPick();
                }}
                className={`flex w-full flex-col gap-0.5 rounded-2xl px-3 py-2.5 text-left ${active ? "bg-panel" : "hover:bg-hover"}`}
              >
                <span className="flex items-baseline gap-2">
                  <span className={`min-w-0 flex-1 truncate text-sm ${active ? "font-semibold" : "font-medium"}`}>{c.title}</span>
                  <span className="shrink-0 text-[11px] text-faint">{when(c.updatedAt)}</span>
                </span>
                <span className="truncate pr-6 text-xs text-muted">
                  {isBusy(c) ? "…" : last ? `${last.role === "user" ? "You: " : ""}${last.text}` : "No messages yet"}
                </span>
              </button>
              <button
                type="button"
                title="Delete chat"
                onClick={() => setDeleting(c)}
                className="absolute bottom-1.5 right-1.5 hidden h-7 w-7 items-center justify-center rounded-full text-faint hover:bg-bg hover:text-danger group-hover:flex"
              >
                <Trash2 size={15} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>

      {deleting && (
        <ConfirmDialog
          title="Delete this chat?"
          message={
            <>
              <span className="font-semibold text-fg">“{deleting.title}”</span> and its {deleting.messages.length}{" "}
              {deleting.messages.length === 1 ? "message" : "messages"} will be deleted. This can’t be undone.
            </>
          }
          confirmLabel="Delete"
          onConfirm={() => {
            deleteChat(deleting.id);
            setDeleting(null);
          }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
