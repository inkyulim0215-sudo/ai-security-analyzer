# AI Security Log Analyzer

네트워크 로그 파일을 업로드하면 AI가 보안 위협을 자동으로 분석해주는 웹 애플리케이션.

**Live Demo:** https://ai-security-analyzer.vercel.app

---

## 주요 기능

- 사용자 인증 (회원가입 / 로그인 / 로그아웃)
- 로그 파일 업로드 (.log, .txt, .csv, 최대 5MB)
- AI 기반 보안 위협 분석 (위협 레벨, 요약, 탐지된 위협 목록)
- 분석 히스토리 대시보드
- 사용자별 데이터 격리 (RLS)

---

## 기술 스택

| 역할 | 기술 |
|------|------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| DB + Auth + Storage | Supabase |
| AI | Groq API (Llama 3.3 70B) |
| 배포 | Vercel |

---

## 아키텍처

```
브라우저
  ├── /login, /signup       Supabase Auth
  ├── middleware.ts          세션 체크 → 라우트 보호
  ├── /dashboard             분석 히스토리 (Server Component)
  ├── /upload                파일 업로드 → POST /api/upload
  └── /analysis/[id]         분석 결과 + AI 분석 트리거
       └── POST /api/analyze  Groq 분석 → DB 저장

Supabase
  ├── Auth                   사용자 관리
  ├── Storage (log-files)    업로드 파일 저장
  └── PostgreSQL (analyses)  분석 결과 저장 + RLS
```

---

## 로컬 실행

```bash
# 패키지 설치
npm install

# 환경변수 설정 (.env.local 생성 후 아래 값 입력)
# NEXT_PUBLIC_SUPABASE_URL=
# NEXT_PUBLIC_SUPABASE_ANON_KEY=
# SUPABASE_SERVICE_ROLE_KEY=
# GROQ_API_KEY=

# 개발 서버 실행
npm run dev
```

---

## DB 스키마

```sql
CREATE TABLE analyses (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  file_name    TEXT NOT NULL,
  file_path    TEXT NOT NULL,
  file_size    INTEGER NOT NULL,
  status       TEXT DEFAULT 'pending' CHECK (status IN ('pending','analyzing','done','error')),
  threat_level TEXT CHECK (threat_level IN ('HIGH','MEDIUM','LOW','CLEAN')),
  summary      TEXT,
  threats      JSONB,
  raw_result   TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own data only" ON analyses
FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
```

---

## 새로 학습한 기술

이전 프로젝트(ai-chat-app)의 Next.js + Groq 기반에서 다음을 추가로 학습:
- **Supabase Auth** — 세션 기반 사용자 인증, JWT, 쿠키 처리
- **middleware.ts** — Next.js 라우트 보호
- **Supabase Storage** — 파일 업로드/다운로드
- **RLS (Row Level Security)** — DB 레벨 접근 제어
- **FormData** — multipart 파일 전송
- **Server Component** — DB 직접 조회, [id] 동적 라우팅
- **AI JSON 파싱** — 구조화된 응답 처리 (스트리밍 X)
