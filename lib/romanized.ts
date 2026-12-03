import type { Lang } from "./types";

// 중국어·일본어 키보드가 없을 때: 원문 언어를 ZH/JA 로 지정하고 병음(nihao, ni3 hao3, nǐ hǎo)·로마자(arigatou)로 치면
// 번역 모델이 먼저 한자·가나 원문으로 바꾼 뒤 번역한다. 서버(번역 API)와 화면(입력 직후 표시) 양쪽에서 같은 판정을 쓴다.
export const ROMANIZABLE: Lang[] = ["zh", "ja"];

/** 라틴 문자가 있고 한자·가나·한글이 하나도 없으면 로마자 입력으로 본다 */
export function isRomanizedInput(text: string, hint: Lang | null): boolean {
  if (!hint || !ROMANIZABLE.includes(hint)) return false;
  return /\p{Script=Latin}/u.test(text) && !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(text);
}

/** 입력 중 변환 후보를 띄울지: ZH/JA 로 지정했고 아직 로마자가 남아 있으면 (앞부분은 이미 한자·가나여도 된다) */
export function needsConversion(text: string, hint: Lang | null): hint is "zh" | "ja" {
  return (hint === "zh" || hint === "ja") && /\p{Script=Latin}{2,}/u.test(text);
}
