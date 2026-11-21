// Translate 앱 아이콘: 두 언어 카드 사이를 오가는 화살표 (ECHO 로고와 같은 틀)
export default function TranslateLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden className={`${className} rounded-[22%] ring-1 ring-line`}>
      <rect width="96" height="96" rx="22" fill="#111111" />
      <rect x="14" y="22" width="26" height="52" rx="5" fill="#F59E0B" />
      <rect x="56" y="22" width="26" height="52" rx="5" fill="#FFFFFF" fillOpacity="0.55" />
      <path d="M42 40h12m-4-4 4 4-4 4M54 56H42m4-4-4 4 4 4" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
