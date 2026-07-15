import { createBrowserClient } from "@supabase/ssr";

// 브라우저에서 실행되는 컴포넌트("use client")에서 사용
// 세션을 로컬스토리지에 저장
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
