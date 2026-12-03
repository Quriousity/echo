"use client";

import { Hand, Zap } from "lucide-react";
import { useEcho } from "@/lib/store";
import { PILL } from "./langTheme";
import { useT } from "@/lib/uiText";

// 입력 방식 전환: 직접 끊기(녹음 시작~끝이 한 줄) ↔ 실시간(말이 멈출 때마다 알아서 한 줄). 녹음·듣는 중에는 못 바꾼다
export default function ModeToggle() {
  const mode = useEcho((s) => s.settings.mode);
  const setSettings = useEcho((s) => s.setSettings);
  const listening = useEcho((s) => s.listening);
  const { t } = useT();

  return (
    <button
      type="button"
      disabled={listening}
      onClick={() => setSettings({ mode: mode === "live" ? "chunk" : "live" })}
      title={listening ? t("modeLocked") : t("modeTitle")}
      className={`${PILL} min-w-[6.75rem] whitespace-nowrap`}
    >
      {mode === "live" ? <Zap size={16} aria-hidden /> : <Hand size={16} aria-hidden />}
      {mode === "live" ? t("modeLive") : t("modeManual")}
    </button>
  );
}
