// Talk 앱 아이콘: ECHO 로고와 같은 틀 · 같은 3색(주황 · 흰색 · 회색).
// 주황 말풍선 "가"(내 말) → 회색 말풍선 "A"(영어 대답).
// 글자는 글꼴 대신 선으로 그려서 기기마다 위치가 달라지지 않게 하고, 각 말풍선 몸통의 세로 가운데(39, 59)에 맞춘다.
// 회색은 ECHO 로고의 흰색 55% 와 같은 색을 불투명으로 써서, 겹친 부분에 주황이 비치지 않게 한다.
export default function TalkLogo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden className={`${className} rounded-[22%] ring-1 ring-line`}>
      <rect width="96" height="96" rx="22" fill="#111111" />
      <path d="M18 24h40a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H32l-10 9v-9h-4a6 6 0 0 1-6-6V30a6 6 0 0 1 6-6z" fill="#F59E0B" />
      {/* 가 */}
      <path d="M26.5 33H34.5Q34.5 40.5 28 45.5M40 32V46M40 39H44" fill="none" stroke="#111111" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M50 46h28a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6h-2v8l-9-8H50a6 6 0 0 1-6-6V52a6 6 0 0 1 6-6z"
        fill="#949494"
        stroke="#111111"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* A */}
      <path d="M58.5 65.5L64 52.5L69.5 65.5M60.6 61H67.4" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
