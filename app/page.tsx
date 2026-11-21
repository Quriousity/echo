import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Logo from "@/components/Logo";
import TranslateLogo from "@/components/TranslateLogo";
import TalkLogo from "@/components/talk/TalkLogo";
import ThemeToggle from "@/components/ThemeToggle";

// 메인 화면: ECHO(프로젝트) 안의 앱 두 개로 들어가는 입구
const APPS = [
  {
    href: "/translate",
    name: "Translate",
    tagline: "Live interpreter",
    detail: "Korean · English · Chinese · Japanese, side by side in columns.",
    logo: <TranslateLogo className="h-12 w-12" />,
  },
  {
    href: "/talk",
    name: "Talk",
    tagline: "After-work voice chat",
    detail: "Speak Korean or English — get a reply in English, as text and voice.",
    logo: <TalkLogo className="h-12 w-12" />,
  },
];

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-end px-4 py-2.5">
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-10 px-6 pb-24">
        <div className="flex items-center gap-4">
          <Logo className="h-16 w-16" />
          <div>
            <h1 className="text-4xl font-bold tracking-tight">ECHO</h1>
            <p className="text-sm text-muted">Speak in your language. Be heard in theirs.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {APPS.map((app) => (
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
                Open <ArrowRight size={16} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
