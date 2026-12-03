"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { useEcho } from "@/lib/store";
import type { Effort, TranslateModel } from "@/lib/types";
import { PILL } from "./langTheme";
import { useT } from "@/lib/uiText";

const FIELD = "mt-1 block w-full rounded-xl border border-line bg-panel px-2 py-1.5";

export default function SettingsPanel({ onClose }: { onClose: () => void }) {
  const settings = useEcho((s) => s.settings);
  const setSettings = useEcho((s) => s.setSettings);
  const { t, rich } = useT();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={onClose}>
      <aside className="h-full w-full max-w-md overflow-y-auto rounded-l-3xl border-l border-line bg-bg p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("settings")}</h2>
          <button type="button" onClick={onClose} className={PILL}>
            <X size={16} aria-hidden />
            {t("closeEsc")}
          </button>
        </div>

        <section className="mb-8 space-y-3">
          <h3 className="text-sm font-semibold text-muted">{t("translation")}</h3>
          <label className="block text-sm">
            {t("model")}
            <select value={settings.translateModel} onChange={(e) => setSettings({ translateModel: e.target.value as TranslateModel })} className={FIELD}>
              <option value="gpt-6-luna">{t("modelLuna")}</option>
              <option value="gpt-6-sol">{t("modelSol")}</option>
            </select>
          </label>
          <label className="block text-sm">
            {t("effort")}
            <select value={settings.effort} onChange={(e) => setSettings({ effort: e.target.value as Effort })} className={FIELD}>
              <option value="none">{t("effortNone")}</option>
              <option value="low">{t("effortLow")}</option>
              <option value="medium">{t("effortMedium")}</option>
            </select>
          </label>
          <p className="text-xs text-muted">{t("refineNote")}</p>
        </section>

        <section>
          <h3 className="mb-1 text-sm font-semibold text-muted">{t("glossary")}</h3>
          <p className="mb-2 text-xs text-muted">
            {rich("glossaryHelp", { format: <code>{t("glossaryFormat")}</code> })}
          </p>
          <textarea
            value={settings.glossary}
            onChange={(e) => setSettings({ glossary: e.target.value })}
            rows={6}
            placeholder={"에코 | Echo | 回声 | エコー\n김민수 | Minsu Kim | 金敏洙 | キム・ミンス"}
            className="w-full rounded-xl border border-line bg-panel p-2 font-mono text-sm placeholder:text-faint"
          />
        </section>
      </aside>
    </div>
  );
}
