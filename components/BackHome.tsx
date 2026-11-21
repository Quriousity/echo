import Link from "next/link";
import { ChevronLeft } from "lucide-react";

// 각 앱 헤더 왼쪽: ‹ + 로고 + 이름을 누르면 메인 화면으로.
export default function BackHome({ logo, name }: { logo: React.ReactNode; name: string }) {
  return (
    <Link href="/" title="Back to apps" className="group flex items-center gap-2 rounded-full pr-2">
      <ChevronLeft size={20} strokeWidth={2.75} aria-hidden className="text-muted transition-transform group-hover:-translate-x-0.5 group-hover:text-fg" />
      {logo}
      <span className="text-lg font-bold tracking-tight">{name}</span>
    </Link>
  );
}
