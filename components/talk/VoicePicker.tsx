"use client";

import { AudioLines, LoaderCircle, Play, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTalk } from "@/lib/talk/store";
import { previewVoice, stopSpeaking } from "@/lib/talk/flow";
import { VOICE_PRESETS, VOICE_SAMPLE, VOICES, type TalkVoice } from "@/lib/talk/types";
import { PILL } from "../langTheme";
import { useT } from "@/lib/uiText";

const label = (v: TalkVoice) => VOICE_PRESETS[v].label;

// 헤더의 목소리 버튼 → 목소리 목록. ▶ 로 같은 예문을 들어 보고, 이름을 누르면 그 목소리로 대답한다.
export default function VoicePicker() {
  const voice = useTalk((s) => s.voice);
  const setVoice = useTalk((s) => s.setVoice);
  const speakingId = useTalk((s) => s.speakingId);
  const loadingVoiceId = useTalk((s) => s.loadingVoiceId);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const { t } = useT();

  // 바깥을 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen(!open)} title={t("voiceTitle")} className={PILL}>
        <AudioLines size={16} aria-hidden />
        {label(voice)}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-2 w-72 rounded-2xl border border-line bg-bg p-2 shadow-lg">
          <div className="px-2 pb-2 pt-1 text-xs text-muted">
            OpenAI <code>gpt-4o-mini-tts</code> · {t("voiceSample")}: “{VOICE_SAMPLE}”
          </div>
          {VOICES.map((v) => {
            const key = `sample:${v}`;
            const playing = speakingId === key;
            const loading = loadingVoiceId === key;
            return (
              <div key={v} className={`flex items-center gap-2 rounded-xl px-2 py-1.5 ${v === voice ? "bg-panel" : "hover:bg-hover"}`}>
                <button
                  type="button"
                  title={playing ? t("stop") : t("playSample", { voice: label(v) })}
                  onClick={() => {
                    setError(null);
                    if (playing) stopSpeaking();
                    else previewVoice(v, setError);
                  }}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line hover:bg-hover"
                >
                  {loading ? (
                    <LoaderCircle size={14} aria-hidden className="animate-spin" />
                  ) : playing ? (
                    <Square size={12} fill="currentColor" aria-hidden />
                  ) : (
                    <Play size={14} fill="currentColor" aria-hidden className="translate-x-px" />
                  )}
                </button>
                <button type="button" onClick={() => setVoice(v)} className="flex flex-1 items-center justify-between text-left text-sm">
                  <span className={v === voice ? "font-semibold" : ""}>{label(v)}</span>
                  {v === voice && <span className="text-xs text-accent">{t("inUse")}</span>}
                </button>
              </div>
            );
          })}
          {error && <div className="truncate px-2 pt-1 text-xs text-danger" title={error}>{error}</div>}
        </div>
      )}
    </div>
  );
}
