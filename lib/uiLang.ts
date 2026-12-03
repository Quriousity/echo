"use client";

import { useEffect, useSyncExternalStore } from "react";

// 화면(인터페이스) 언어. 통역·대화에서 쓰는 언어(lib/types 의 Lang)와는 따로 둔다.
// 기본은 영어, 고른 값은 이 브라우저의 localStorage 에 남는다.
export const UI_LANGS = [
  { code: "en", label: "English" },
  { code: "ko", label: "한국어" },
  { code: "zh", label: "中文" },
  { code: "ja", label: "日本語" },
] as const;
export type UiLang = (typeof UI_LANGS)[number]["code"];

const KEY = "echo:uiLang";
const isUiLang = (v: unknown): v is UiLang => UI_LANGS.some((l) => l.code === v);

function read(): UiLang {
  try {
    const v = localStorage.getItem(KEY);
    return isUiLang(v) ? v : "en";
  } catch {
    return "en";
  }
}

const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  // 다른 탭에서 바꿔도 따라간다
  const onStorage = (e: StorageEvent) => e.key === KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function setUiLang(lang: UiLang) {
  try {
    if (lang === "en") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, lang);
  } catch {}
  listeners.forEach((fn) => fn());
}

/** 지금 화면 언어. 서버 렌더는 영어로 그리고, 붙은 뒤 저장된 언어로 바꾼다 */
export function useUiLang(): UiLang {
  const lang = useSyncExternalStore(subscribe, read, () => "en" as UiLang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return lang;
}

/** 언어별 문구 묶음에서 지금 언어 것을 고른다 */
export function useText<T>(dict: Record<UiLang, T>): T {
  return dict[useUiLang()];
}
