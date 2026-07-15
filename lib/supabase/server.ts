import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// 서버(API Route, Server Component)에서 사용
// 세션을 쿠키에서 읽음 → 브라우저 로그인 상태를 서버가 인식할 수 있음
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );
}
