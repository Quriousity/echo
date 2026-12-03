"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { DEFAULT_TITLE, useTalk } from "@/lib/talk/store";
import { useT } from "@/lib/uiText";

// 채팅방 이름: 누르면 바로 고칠 수 있다. 이름이 곧 그 방의 목적 (예: "번역", "주말 계획").
export default function ChatTitle({ chatId, title, editing, setEditing }: { chatId: string; title: string; editing: boolean; setEditing: (on: boolean) => void }) {
  const { t } = useT();
  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        title={t("rename")}
        className="group flex min-w-0 items-center gap-2 rounded-full py-1 pl-1 pr-2 text-left hover:bg-hover"
      >
        <span className="truncate text-base font-semibold">{title === DEFAULT_TITLE ? t("newChat") : title}</span>
        <Pencil size={16} aria-hidden className="shrink-0 text-faint group-hover:text-fg" />
      </button>
    );
  }
  // 방마다 새로 그려서 입력값이 그 방 이름으로 시작하게 한다
  return <TitleEditor key={chatId} chatId={chatId} title={title} done={() => setEditing(false)} />;
}

function TitleEditor({ chatId, title, done }: { chatId: string; title: string; done: () => void }) {
  const renameChat = useTalk((s) => s.renameChat);
  const { t } = useT();
  const [value, setValue] = useState(title === DEFAULT_TITLE ? "" : title);
  const save = () => {
    renameChat(chatId, value);
    done();
  };
  return (
    <form
      className="flex min-w-0 flex-1"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <input
        autoFocus
        onFocus={(e) => e.target.select()}
        value={value}
        maxLength={60}
        onChange={(e) => setValue(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Escape") done();
        }}
        placeholder={t("titlePlaceholder")}
        className="h-9 w-full max-w-md rounded-full border border-line bg-panel px-3 text-sm outline-none focus:border-faint"
      />
    </form>
  );
}
