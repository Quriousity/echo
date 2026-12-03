"use client";

import { useT } from "@/lib/uiText";

// 서버에 OpenAI 키가 없을 때 Translate·Talk 위에 띄우는 안내
export default function NoKeyNotice() {
  const { rich } = useT();
  return (
    <div className="mx-3 mt-3 rounded-2xl bg-danger/10 px-4 py-2 text-sm text-danger">
      {rich("noKey", { env: <code>OPENAI_API_KEY=...</code>, file: <code>echo/.env.local</code> })}
    </div>
  );
}
