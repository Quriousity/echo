"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// 브라우저마다 녹음되는 형식이 달라서 (Safari 는 mp4) 되는 것 중 첫 번째를 쓴다 — components/Recorder.tsx 와 같은 목록
const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
const MIN_MS = 300; // 이보다 짧으면 잘못 누른 것으로 보고 버린다

// 누르면 녹음 시작, 다시 누르면 끝 → onDone(오디오)
export function useRecorder(onDone: (blob: Blob) => void) {
  const recorder = useRef<MediaRecorder | null>(null);
  const starting = useRef(false);
  const done = useRef(onDone);
  const [elapsed, setElapsed] = useState<number | null>(null); // null = 녹음 안 하는 중
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    done.current = onDone;
  });

  const start = useCallback(async () => {
    if (recorder.current || starting.current) return;
    starting.current = true;
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      const mimeType = MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      const begin = Date.now();
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop()); // 마이크 표시등 끄기
        if (Date.now() - begin >= MIN_MS && chunks.length) done.current(new Blob(chunks, { type: rec.mimeType }));
      };
      rec.start();
      recorder.current = rec;
      setElapsed(0);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      starting.current = false;
    }
  }, []);

  const stop = useCallback(() => {
    recorder.current?.stop();
    recorder.current = null;
    setElapsed(null);
  }, []);

  const recording = elapsed !== null;

  // 녹음 시간 표시
  useEffect(() => {
    if (!recording) return;
    const begin = Date.now();
    const timer = setInterval(() => setElapsed(Date.now() - begin), 250);
    return () => clearInterval(timer);
  }, [recording]);

  // 화면을 떠나면 녹음 정리
  useEffect(() => () => recorder.current?.stop(), []);

  return { recording, elapsed: elapsed ?? 0, error, start, stop };
}
