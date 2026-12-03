"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Logo from "@/components/Logo";
import TranslateLogo from "@/components/TranslateLogo";
import TalkLogo from "@/components/talk/TalkLogo";
import ThemeToggle from "@/components/ThemeToggle";
import UiLangPicker from "@/components/UiLangPicker";
import { useText, type UiLang } from "@/lib/uiLang";

// 앱 이름(Translate, Talk)과 ECHO 는 로고처럼 쓰는 이름이라 번역하지 않는다
type Text = {
  slogan: string;
  open: string;
  translate: { tagline: string; detail: string };
  talk: { tagline: string; detail: string };
};

const TEXT: Record<UiLang, Text> = {
  en: {
    slogan: "Speak in your language. Be heard in theirs.",
    open: "Open",
    translate: {
      tagline: "Live interpreter",
      detail: "Korean · English · Chinese · Japanese, side by side in columns.",
    },
    talk: {
      tagline: "After-work voice chat",
      detail: "Speak Korean or English — get a reply in English, as text and voice.",
    },
  },
  ko: {
    slogan: "내 언어로 말하면, 상대의 언어로 들립니다.",
    open: "열기",
    translate: {
      tagline: "실시간 통역",
      detail: "한국어 · 영어 · 중국어 · 일본어를 칸별로 나란히 보여 줍니다.",
    },
    talk: {
      tagline: "퇴근 후 음성 대화",
      detail: "한국어나 영어로 말하면 영어로 대답합니다. 글과 음성으로.",
    },
  },
  zh: {
    slogan: "说你的语言，让对方听到他们的语言。",
    open: "打开",
    translate: {
      tagline: "实时口译",
      detail: "韩语 · 英语 · 中文 · 日语，分栏并排显示。",
    },
    talk: {
      tagline: "下班后的语音聊天",
      detail: "用韩语或英语说话，以英语文字和语音回复。",
    },
  },
  ja: {
    slogan: "自分の言葉で話せば、相手の言葉で届く。",
    open: "開く",
    translate: {
      tagline: "リアルタイム通訳",
      detail: "韓国語 · 英語 · 中国語 · 日本語を列で並べて表示します。",
    },
    talk: {
      tagline: "仕事帰りのボイスチャット",
      detail: "韓国語か英語で話すと、英語で返事します。文字と音声で。",
    },
  },
};

// 메인 화면: ECHO(프로젝트) 안의 앱 두 개로 들어가는 입구
export default function Home() {
  const t = useText(TEXT);
  const apps = [
    { href: "/translate", name: "Translate", ...t.translate, logo: <TranslateLogo className="h-12 w-12" /> },
    { href: "/talk", name: "Talk", ...t.talk, logo: <TalkLogo className="h-12 w-12" /> },
  ];

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-end gap-2 px-4 py-2.5">
        <UiLangPicker />
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-6 pb-24">
        <div className="flex items-center gap-4">
          <Logo className="h-16 w-16" />
          <div>
            <h1 className="text-4xl font-bold tracking-tight">ECHO</h1>
            <p className="text-sm text-muted">{t.slogan}</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {apps.map((app) => (
            <Link
              key={app.href}
              href={app.href}
              className="group flex flex-col gap-4 rounded-3xl border border-line bg-panel p-6 transition-colors hover:bg-hover"
            >
              {app.logo}
              <div>
                <div className="text-xl font-bold tracking-tight">{app.name}</div>
                <div className="text-sm font-medium text-muted">{app.tagline}</div>
              </div>
              <p className="text-sm text-muted">{app.detail}</p>
              <span className="mt-auto inline-flex items-center gap-1 text-sm font-semibold text-accent">
                {t.open} <ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
