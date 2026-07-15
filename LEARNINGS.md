# AI Security Analyzer — 학습 기록

## 프로젝트 개요

네트워크 로그 파일을 업로드하면 AI가 보안 위협을 분석해주는 풀스택 웹앱.
이전 ai-chat-app에서 배운 Next.js + Groq 기반으로, DB / 인증 / 파일 업로드를 새로 학습.

---

## 아키텍처 다이어그램

```
브라우저
  │
  ├── /login, /signup       → Supabase Auth (signInWithPassword, signUp)
  │
  ├── middleware.ts          → 모든 요청 가로채기 → 세션 확인 → 리다이렉트
  │
  ├── /dashboard            → Server Component → Supabase DB 조회
  ├── /upload               → FileUploader(Client) → POST /api/upload
  └── /analysis/[id]        → Server Component → DB 조회 + AnalyzeButton(Client)
       └── AnalyzeButton     → POST /api/analyze → Groq AI 분석
```

---

## 기술 스택

| 역할 | 기술 | 이유 |
|------|------|------|
| Framework | Next.js 15 App Router | 서버/클라이언트 컴포넌트 분리, API Route |
| DB + Auth + Storage | Supabase | 세 가지를 한 서비스에서 무료로 |
| AI | Groq (Llama 3.3 70B) | 무료, 빠름 |
| Styling | Tailwind CSS | 유틸리티 클래스 |
| 배포 | Vercel | GitHub 연동 자동 배포 |

---

## 단계별 학습 내용

### Phase 1 — 프로젝트 골격

**배운 것: Supabase 클라이언트 두 종류**

```typescript
// 브라우저용 (localStorage/cookie 세션)
createBrowserClient(url, anonKey)

// 서버용 (쿠키에서 세션 읽기)
createServerClient(url, anonKey, { cookies: { getAll, setAll } })
```

왜 두 종류가 필요한가?
- 브라우저: 사용자 세션을 클라이언트 사이드에서 관리
- 서버: 쿠키를 읽어서 서버가 "이 요청이 누구인지" 알아야 함

---

### Phase 2 — 사용자 인증

**배운 것: middleware.ts, 세션/쿠키, Route Groups**

```typescript
// middleware.ts — 모든 요청 앞에서 실행
export async function middleware(request: NextRequest) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user && pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
}
```

**Route Groups:**
- `(auth)/` — 로그인, 회원가입 (공개 페이지)
- `(protected)/` — 대시보드, 업로드, 분석 (인증 필요)
- 괄호는 URL에 포함되지 않음 — 파일 구조 정리용

**마주친 문제:**
- Supabase 기본 설정이 이메일 인증 필수 → 가입 후 로그인 불가
- 해결: Supabase 대시보드에서 직접 사용자 생성 (인증 완료 상태로)
- email rate limit exceeded: 같은 이메일로 가입 반복 시 발생

---

### Phase 3 — 파일 업로드

**배운 것: FormData, multipart/form-data, Supabase Storage**

```typescript
// 클라이언트
const formData = new FormData();
formData.append("file", file);
await fetch("/api/upload", { method: "POST", body: formData });

// 서버 (API Route)
const formData = await request.formData();
const file = formData.get("file") as File;
const arrayBuffer = await file.arrayBuffer();
await supabase.storage.from("log-files").upload(path, arrayBuffer);
```

**드래그 앤 드롭:**
```typescript
onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; }}
```

**마주친 문제:**
- RLS 정책에 `WITH CHECK` 없으면 INSERT 차단됨
  - `USING` → SELECT/UPDATE/DELETE (기존 행)
  - `WITH CHECK` → INSERT (새 행)
- 서버 Supabase 클라이언트가 PostgREST에 JWT를 전달하지 못하는 문제
  - 해결: service_role 키로 admin 클라이언트 사용 (서버 전용)

**service_role 키 패턴:**
```typescript
// 서버에서만 사용, 브라우저에 절대 노출 금지
// NEXT_PUBLIC_ 접두사 없음 → 서버 전용 보장
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!)
```

---

### Phase 4 — AI 분석

**배운 것: JSON 모드 AI 응답 파싱**

스트리밍(ai-chat-app)과 달리 구조화된 JSON을 한 번에 받는 패턴:

```typescript
const completion = await groq.chat.completions.create({
  model: "llama-3.3-70b-versatile",
  messages: [{ role: "user", content: prompt }],
  temperature: 0.1,  // 낮을수록 일관된 출력
});
const raw = completion.choices[0]?.message?.content ?? "{}";
const result = JSON.parse(raw);
```

프롬프트 설계:
- "respond ONLY with valid JSON (no markdown)" — AI가 코드블록 없이 JSON만 출력하도록 강제
- 정확한 JSON 구조를 예시로 제시
- `temperature: 0.1` — 창의성보다 정확성 우선

---

### Phase 5 — 대시보드 & 상세 화면

**배운 것: Server Component에서 DB 직접 조회, [id] 동적 라우팅**

```typescript
// Server Component — fetch 없이 DB 직접 조회
export default async function DashboardPage() {
  const { data: analyses } = await admin
    .from("analyses")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  return <div>{analyses.map(...)}</div>;
}
```

`[id]` 동적 라우팅:
```typescript
// app/(protected)/analysis/[id]/page.tsx
export default async function AnalysisPage({
  params
}: {
  params: Promise<{ id: string }>  // Next.js 15에서 params가 Promise
}) {
  const { id } = await params;
```

**Server vs Client Component 판단 기준:**
- DB 조회, 인증 체크 → Server Component
- 버튼 클릭, useState, useRouter → Client Component (`"use client"`)

---

### Phase 6 — 배포

**배운 것: Vercel 환경변수, GitHub 연동**

로컬 `.env.local` → Vercel 대시보드 Environment Variables에 동일하게 입력:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GROQ_API_KEY`

`NEXT_PUBLIC_` 접두사:
- 있으면 → 빌드 시 브라우저 번들에 포함 (공개)
- 없으면 → 서버에서만 접근 가능 (비공개)

---

## 보안 설계 원칙

1. **anon key** (NEXT_PUBLIC_) — 브라우저 노출 OK. RLS가 데이터 보호.
2. **service_role key** — 서버 전용. 절대 브라우저 코드에 넣지 않음.
3. **RLS** — DB 레벨에서 "내 데이터만" 강제. 코드 버그로 인한 유출 방어.
4. **getUser()** — 서버에서 사용자 신원 확인. getSession()보다 안전 (서버 검증).
5. **파일 검증** — 확장자(.log/.txt/.csv), 크기(5MB) 서버에서 검증.

---

## 핵심 개념 정리

### JWT (JSON Web Token)
로그인 시 Supabase가 발급하는 디지털 신분증.
`헤더.페이로드.서명` 구조. 서명으로 위조 불가 검증.
쿠키에 저장되어 모든 요청에 포함됨.

### RLS (Row Level Security)
행 단위 DB 접근 제어. "내 user_id인 행만 접근 가능" 규칙을 DB 레벨에서 강제.
임베디드의 MPU(메모리 보호)와 유사한 개념.

### FormData
파일을 HTTP로 전송하는 표준 방식. `multipart/form-data` 인코딩.
JSON과 달리 바이너리 데이터(파일) 전송 가능.
