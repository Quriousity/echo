"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useEcho } from "@/lib/store";
import { submitText, transcribeOnly, type Spoken } from "@/lib/pipeline";
import { needsConversion } from "@/lib/romanized";
import type { Lang, RomanizeRequest, RomanizeResponse } from "@/lib/types";
import { useT } from "@/lib/uiText";
import { LANG_THEME, SEGMENT, SEGMENT_OFF, SEGMENT_ON } from "./langTheme";

// 드래그를 멈추고 이만큼 지나면 변환 후보를 묻는다
const SUGGEST_DELAY_MS = 300;

// 마이크는 브라우저에서만 동작
const Recorder = dynamic(() => import("./Recorder"), { ssr: false });
const LiveRecorder = dynamic(() => import("./LiveRecorder"), { ssr: false });

// label 이 null 이면 화면 언어의 "자동"
const HINTS: { key: string; value: Lang | null; label: string | null }[] = [
  { key: "0", value: null, label: null },
  { key: "1", value: "ko", label: "KO" },
  { key: "2", value: "en", label: "EN" },
  { key: "3", value: "zh", label: "ZH" },
  { key: "4", value: "ja", label: "JA" },
];

// 받아쓴 글을 입력창 끝에 붙인다. 한자·가나로 끝나면 띄어 쓰지 않는다
const CJK_END = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{P}]$/u;
const appendText = (draft: string, text: string) => {
  const head = draft.trimEnd();
  if (!head) return text;
  return CJK_END.test(head) && !/^\p{Script=Latin}/u.test(text) ? head + text : `${head} ${text}`;
};

// 화면 하단 입력바: 원문 언어 선택 + 문장 입력 + 말하기.
// 직접 입력하거나 말하기(시작~끝)로 받아쓴 글이 입력창에 들어가고, Enter(보내기)를 눌러야 번역 모델로 간다.
// 실시간 모드에서는 말하기 대신 듣기 버튼 — 말이 멈출 때마다 알아서 한 줄씩 보낸다.
export default function Composer() {
  const langHint = useEcho((s) => s.langHint);
  const setLangHint = useEcho((s) => s.setLangHint);
  const noColumns = useEcho((s) => s.settings.columns.length === 0);
  const live = useEcho((s) => s.settings.mode === "live");
  const [draft, setDraft] = useState("");
  const { t, langName } = useT();
  const box = useRef<HTMLTextAreaElement>(null);

  // 단축키 0~4 = 원문 언어 지정 (입력창에 쓰는 중이면 무시)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const h = HINTS.find((x) => x.key === e.key);
      if (h) setLangHint(h.value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setLangHint]);

  // 커서를 옮기고 입력창에 포커스 (React 가 새 글을 그린 다음에)
  const placeCaret = (at: number | "end") =>
    requestAnimationFrame(() => {
      const el = box.current;
      if (!el) return;
      const pos = at === "end" ? el.value.length : at;
      el.focus();
      el.setSelectionRange(pos, pos);
      setSel([pos, pos]);
    });

  // ── 말하기: 녹음 한 묶음 → 받아쓰기 → 입력창에 붙이기 (번역은 Enter 로 보낼 때)
  const spoken = useRef<Spoken | null>(null);
  const failedAudio = useRef<{ blob: Blob; durationMs: number; startedAt: number } | null>(null);
  const [transcribing, setTranscribing] = useState(0);
  const [sttNote, setSttNote] = useState<{ text: string; retry: boolean } | null>(null);

  const onAudio = async (blob: Blob, durationMs: number, startedAt: number) => {
    setTranscribing((n) => n + 1);
    setSttNote(null);
    try {
      const { text, ms } = await transcribeOnly(blob);
      if (!text) {
        setSttNote({ text: t("noSpeech"), retry: false });
        return;
      }
      setDraft((d) => appendText(d, text));
      const prev = spoken.current;
      spoken.current = {
        startedAt: prev?.startedAt ?? startedAt,
        durationMs: (prev?.durationMs ?? 0) + durationMs,
        sttMs: (prev?.sttMs ?? 0) + ms,
      };
      placeCaret("end");
    } catch (err) {
      failedAudio.current = { blob, durationMs, startedAt };
      setSttNote({ text: t("sttFailed", { error: (err as Error).message }), retry: true });
    } finally {
      setTranscribing((n) => n - 1);
    }
  };

  const retryStt = () => {
    const audio = failedAudio.current;
    failedAudio.current = null;
    if (audio) void onAudio(audio.blob, audio.durationMs, audio.startedAt);
  };

  // ── 변환 후보: 드래그한 병음·로마자만 한자·가나로. 키는 "언어:고른 글"
  const [sel, setSel] = useState<[number, number]>([0, 0]);
  const [candidates, setCandidates] = useState<Record<string, string[]>>({});
  const [failed, setFailed] = useState<string | null>(null);
  const [a, b] = sel[1] <= draft.length ? sel : [0, 0];
  const picked = draft.slice(a, b);
  const convertLang = !noColumns && b > a && needsConversion(picked, langHint) ? langHint : null;
  const key = convertLang ? `${convertLang}:${picked}` : "";
  const options = convertLang ? candidates[key] : undefined;
  // 아직 로마자가 남았는데 드래그하지 않았으면 방법을 알려 준다
  const showSelectHint = !convertLang && !noColumns && needsConversion(draft, langHint);

  useEffect(() => {
    if (!convertLang || candidates[key]) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { rows, settings } = useEcho.getState();
        const body: RomanizeRequest = {
          text: picked,
          draft,
          lang: convertLang,
          context: rows.slice(-4).flatMap((r) => (r.original ? [r.original] : [])),
          model: settings.translateModel,
        };
        const res = await fetch("/api/romanize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
        const data = (await res.json()) as RomanizeResponse;
        if ("error" in data) throw new Error(data.error);
        setCandidates((c) => ({ ...c, [key]: data.candidates }));
      } catch {
        if (!ctrl.signal.aborted) setFailed(key);
      }
    }, SUGGEST_DELAY_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
    // 문맥(draft)만 바뀐 경우에는 다시 묻지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convertLang, key, candidates]);

  // 고른 후보로 드래그한 부분만 바꾸고 커서는 그 뒤로
  const accept = (choice: string) => {
    setDraft(draft.slice(0, a) + choice + draft.slice(b));
    placeCaret(a + choice.length);
  };

  const trackSelection = (el: HTMLTextAreaElement) => setSel([el.selectionStart, el.selectionEnd]);

  const send = () => {
    const text = draft.trim();
    if (!text || noColumns) return;
    submitText(text, spoken.current ?? undefined);
    spoken.current = null;
    setDraft("");
    setSel([0, 0]);
    setSttNote(null);
  };

  const showSuggest = convertLang && (!options || options.length > 0);
  const showBar = transcribing > 0 || sttNote || showSelectHint || showSuggest;

  return (
    <footer className="border-t border-line bg-bg px-3 pb-3 pt-2.5">
      {showBar && (
        <div className="mb-2 flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1.5 text-sm" aria-live="polite">
          {transcribing > 0 && <span className="animate-pulse text-xs text-faint">{t("transcribing")}</span>}
          {sttNote && (
            <span className={`inline-flex items-center gap-2 text-xs ${sttNote.retry ? "text-danger" : "text-faint"}`}>
              {sttNote.text}
              {sttNote.retry && (
                <button type="button" onClick={retryStt} className="rounded-full border border-current/40 px-2 py-0.5 font-medium hover:bg-hover">
                  {t("retry")}
                </button>
              )}
            </span>
          )}
          {showSelectHint && <span className="text-xs text-faint">{t("suggestSelectHint")}</span>}
          {showSuggest && convertLang && (
            <span className="flex flex-wrap items-center gap-1.5">
              <span className={`inline-flex items-center gap-1.5 pr-1 text-xs font-semibold ${LANG_THEME[convertLang].tag}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${LANG_THEME[convertLang].dot}`} aria-hidden />
                {t("suggestLabel")}
              </span>
              {options ? (
                options.map((c, i) => (
                  <button
                    key={c}
                    type="button"
                    lang={convertLang === "zh" ? "zh-CN" : "ja"}
                    // 누르는 순간 입력창의 드래그가 풀리지 않게
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => accept(c)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 transition-colors ${
                      i === 0 ? `${LANG_THEME[convertLang].chip} border-transparent ring-1 hover:brightness-95` : "border-line hover:bg-hover"
                    }`}
                  >
                    {c}
                    {i === 0 && (
                      <kbd className="rounded border border-current/30 px-1 font-sans text-[0.65rem] leading-4 opacity-70" title={t("suggestTab")}>
                        Tab
                      </kbd>
                    )}
                  </button>
                ))
              ) : failed === key ? (
                <span className="text-xs text-faint">{t("suggestFailed")}</span>
              ) : (
                <span className="animate-pulse text-xs text-faint">{t("suggestLoading")}</span>
              )}
            </span>
          )}
        </div>
      )}
      <div className="flex items-end gap-2">
        <div className={`${SEGMENT} h-10 shrink-0`} title={t("hintGroup")}>
          {HINTS.map((h) => (
            <button
              key={h.key}
              type="button"
              onClick={() => setLangHint(h.value)}
              title={h.value ? t("hintTreatAs", { lang: langName(h.value) }) : t("hintDetect")}
              className={`px-3 ${langHint === h.value ? SEGMENT_ON : SEGMENT_OFF}`}
            >
              {h.label ?? t("hintAuto")}
            </button>
          ))}
        </div>

        <textarea
          ref={box}
          value={draft}
          // 비어 있을 때의 스페이스바는 말하기(실시간 모드면 듣기) 시작/끝
          data-space-key={draft === "" ? "" : undefined}
          onChange={(e) => {
            setDraft(e.target.value);
            trackSelection(e.target);
            if (!e.target.value.trim()) spoken.current = null;
          }}
          onSelect={(e) => trackSelection(e.currentTarget)}
          onKeyDown={(e) => {
            // Tab = 드래그한 부분을 첫 번째 변환 후보로 바꾸기 (후보가 없으면 평소처럼 포커스 이동)
            if (e.key === "Tab" && !e.shiftKey && options?.length) {
              e.preventDefault();
              accept(options[0]);
              return;
            }
            // 한글·일본어 입력기 조합 중의 Enter 는 글자 확정이므로 보내지 않는다
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
              e.preventDefault();
              send();
            }
            if (e.key === "Escape") e.currentTarget.blur();
          }}
          rows={1}
          disabled={noColumns}
          placeholder={
            noColumns
              ? t("placeholderNoColumns")
              : live
                ? t("placeholderLive")
                : langHint === "zh"
                  ? t("placeholderZh")
                  : langHint === "ja"
                    ? t("placeholderJa")
                    : t("placeholder")
          }
          className="max-h-40 min-h-10 flex-1 resize-none rounded-2xl border border-line bg-panel px-4 py-2 text-base leading-6 placeholder:text-faint focus:border-accent focus:outline-none disabled:opacity-50 [field-sizing:content]"
        />

        <button
          type="button"
          onClick={send}
          disabled={!draft.trim() || noColumns}
          className="h-10 shrink-0 rounded-full border border-line px-4 text-sm font-medium hover:bg-hover disabled:opacity-40"
        >
          {t("send")}
        </button>
        {live ? <LiveRecorder disabled={noColumns} /> : <Recorder disabled={noColumns} onAudio={onAudio} />}
      </div>
    </footer>
  );
}
