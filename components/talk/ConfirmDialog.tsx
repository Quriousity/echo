"use client";

import { useEffect, useRef } from "react";
import { PILL } from "../langTheme";
import { useT } from "@/lib/uiText";

// 되돌릴 수 없는 동작 전에 한 번 더 묻는 창. Esc · 바깥 누르기 = 취소, Enter = 확인
export default function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const confirmButton = useRef<HTMLButtonElement>(null);
  const { t } = useT();
  const cancel = useRef(onCancel);
  useEffect(() => {
    cancel.current = onCancel;
  });

  // 열릴 때 한 번만: 확인 버튼에 포커스 + 키 가로채기
  useEffect(() => {
    confirmButton.current?.focus();
    // 창이 떠 있는 동안 키 입력이 화면 단축키(스페이스 = 녹음)로 새지 않게 맨 앞(capture)에서 멈춘다.
    // Space · Enter 는 기본 동작은 살려 둬서, 포커스가 있는 버튼(처음엔 확인 버튼)이 눌린다.
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === "Escape") {
        e.preventDefault();
        cancel.current();
      }
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-sm rounded-3xl border border-line bg-bg p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-lg font-semibold">
          {title}
        </h2>
        <div className="mt-2 text-sm text-muted">{message}</div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className={PILL}>
            {t("cancel")}
          </button>
          <button
            ref={confirmButton}
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-danger px-4 py-1.5 text-sm font-semibold text-white hover:opacity-90"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
