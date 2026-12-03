"use client";

import { Check, ChevronDown, Languages } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { UI_LANGS, setUiLang, useText, useUiLang, type UiLang } from "@/lib/uiLang";
import { PILL } from "./langTheme";

const LABEL: Record<UiLang, string> = {
  en: "Interface language",
  ko: "화면 언어",
  zh: "界面语言",
  ja: "表示言語",
};

// 화면 언어 고르기: 테마 버튼과 같은 알약 버튼 → 목소리 고르기(VoicePicker)와 같은 모양의 목록.
// 키보드: ↑↓ 로 이동, Enter·Space 로 고르기, Esc 로 닫기
export default function UiLangPicker() {
  const lang = useUiLang();
  const label = useText(LABEL);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const current = UI_LANGS.find((l) => l.code === lang)!;

  // 열리면 지금 언어에 포커스, 바깥을 누르거나 Esc 면 닫는다
  useEffect(() => {
    if (!open) return;
    items.current[UI_LANGS.findIndex((l) => l.code === lang)]?.focus();
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
    // 열릴 때 한 번만 포커스를 옮긴다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pick = (code: UiLang) => {
    setUiLang(code);
    setOpen(false);
    button.current?.focus();
  };

  const onListKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowDown" ? 1 : -1) + UI_LANGS.length) % UI_LANGS.length;
    items.current[next]?.focus();
  };

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${current.label}`}
        title={label}
        className={PILL}
      >
        <Languages size={16} aria-hidden />
        {current.label}
        <ChevronDown size={14} aria-hidden className={`-mr-0.5 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div role="menu" aria-label={label} className="absolute right-0 top-full z-20 mt-2 w-40 rounded-2xl border border-line bg-bg p-1.5 shadow-lg">
          {UI_LANGS.map((l, i) => {
            const on = l.code === lang;
            return (
              <button
                key={l.code}
                ref={(el) => {
                  items.current[i] = el;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={on}
                lang={l.code}
                onClick={() => pick(l.code)}
                onKeyDown={(e) => onListKey(e, i)}
                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                  on ? "bg-panel font-semibold" : "hover:bg-hover"
                }`}
              >
                {l.label}
                {on && <Check size={15} strokeWidth={2.5} aria-hidden className="text-accent" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
