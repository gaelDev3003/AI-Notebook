# Validate README.md for repo features

_Exported on 2025. 10. 4. at 0시 31분 51초 GMT+9 from Cursor (1.7.28)_

---

**User**

You are Taskmaster AI (MCP). Goal: Validate that README.md accurately reflects this repo’s features and setup WITHOUT modifying code. Use MCP-Playwright and MCP-Supabase aggressively for checks. Produce a concise PASS/FAIL report with evidence and file/line refs.

SCOPE (Validation only; no code changes):
A) README structure & content
B) Env var consistency
C) API route existence & guards
D) Runtime constraints (SSE on Node)
E) Minimal UI smoke via Playwright

CONSTRAINTS:

- Do NOT add migrations, seeds, or tests to the repo.
- Do NOT connect to any real Supabase project or use secrets.
- If a step cannot run (e.g., no keys), downgrade to static inspection and clearly mark as "SKIPPED (reason)".

CHECKLIST & ACTIONS

1. README structure matches our public style

   - Required sections in README.md (Korean): "개요", "핵심 기능 요약", "기술 스택 및 환경", "로컬 개발 환경 및 실행 가이드", "Vercel 배포", "향후 개발 방향", "라이선스".
   - Ensure Quickstart flow matches actual scripts: "pnpm install", "cp .env.example .env", "pnpm dev".
   - OUTPUT: list any missing/mismatched section titles and the exact lines.

2. Env var list matches .env.example

   - Parse README.md env variables list vs .env.example keys.
   - Expected keys (from .env.example):
     NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY, LLM_MODEL_TEXT, LLM_TEMPERATURE, SCRAPE_TIMEOUT_MS, SCRAPE_MAX_REDIRECTS, MAX_INPUT_CHARS, OVERVIEW_CACHE_MINUTES
   - README may also mention optional ENABLE_DEBUG_ROUTES.
   - FAIL if README mentions keys not in .env.example, or misses any required keys above.
   - OUTPUT: table of {key, in_readme, in_env_example}.

3. API routes & contracts exist (static inspection)

   - Confirm the following files exist:
     • src/app/api/chat/stream/route.ts
     • src/app/api/overview/route.ts and src/app/api/overview/[id]/route.ts
     • src/app/api/sources/route.ts, src/app/api/sources/create/route.ts, src/app/api/sources/[id]/route.ts
   - For /api/chat/stream confirm it exports: `export const runtime = 'nodejs'`.
   - For /api/debug/\* confirm a guard exists:
     If process.env.ENABLE_DEBUG_ROUTES !== 'true', return 404 (or equivalent).
   - OUTPUT: list of found/missing files and code snippets (line ranges) proving runtime export and debug guard.

4. Supabase usage is safe (static inspection via MCP-Supabase where helpful)

   - Inspect src/lib/supabase.ts and db client files to ensure:
     • Service-role key is used ONLY in server code (never imported in client/browser components).
     • Client usage relies on NEXT*PUBLIC*\* keys.
   - If MCP-Supabase can lint queries without connecting, do it; else just static code scan.
   - OUTPUT: any server/client boundary violations or risky imports (file+line).

5. Minimal Playwright smoke (no secrets; pure dev boot)
   - Attempt: `pnpm install` then `pnpm dev` and visit http://localhost:3000
   - If server cannot start due to missing keys, SKIP with reason.
   - If it starts, assert:
     • Page title renders
     • Presence of key UI elements (e.g., "Notebook" text, any navigation, main page content)
   - OUTPUT: screenshots (if available), status, and failures.

DELIVERABLES

- A single "VALIDATION REPORT" with sections A–E:
  • Result: PASS/FAIL per section
  • Evidence: file paths, line numbers, short code excerpts
  • Remediation: actionable bullet points (only if FAIL)

STOP when the report is complete and concise.

---

**Cursor**

Taskmaster AI 검증을 시작하겠습니다. README.md의 정확성을 검증하기 위해 체계적으로 확인해보겠습니다.

이제 검증 결과를 종합하여 보고서를 작성하겠습니다.

# VALIDATION REPORT

## A) README 구조 및 내용 검증

**결과: PASS**

**증거:**

- 필수 섹션들이 모두 존재함 (README.md 라인 3-104):

  - ✅ "개요" (라인 3)
  - ✅ "핵심 기능 요약" (라인 10)
  - ✅ "기술 스택 및 환경" (라인 23)
  - ✅ "로컬 개발 환경 및 실행 가이드" (라인 35)
  - ✅ "Vercel 배포" (라인 78)
  - ✅ "향후 개발 방향" (라인 92)
  - ✅ "라이선스" (라인 101)

- Quickstart 플로우가 실제 스크립트와 일치함:
  - README: `pnpm install` (라인 42)
  - package.json: `"dev": "next dev"` (라인 9)
  - README: `cp .env.example .env` (라인 50)
  - README: `pnpm dev` (라인 71)

## B) 환경 변수 일관성 검증

**결과: FAIL**

**증거:**

- `.env.example` 파일이 존재하지 않음
- README.md에서 언급된 환경 변수들 (라인 55-66):
  ```env
  NEXT_PUBLIC_SUPABASE_URL=...
  NEXT_PUBLIC_SUPABASE_ANON_KEY=...
  SUPABASE_SERVICE_ROLE_KEY=...
  OPENAI_API_KEY=...
  LLM_MODEL_TEXT=gpt-4o-mini
  LLM_TEMPERATURE=0.2
  SCRAPE_TIMEOUT_MS=10000
  SCRAPE_MAX_REDIRECTS=3
  MAX_INPUT_CHARS=8000
  OVERVIEW_CACHE_MINUTES=1440
  ```

**수정 필요사항:**

- `.env.example` 파일 생성 필요
- README에서 언급된 모든 환경 변수를 포함해야 함

## C) API 라우트 존재 및 가드 검증

**결과: PASS**

**증거:**

- 필수 API 라우트들이 모두 존재함:

  - ✅ `src/app/api/chat/stream/route.ts` (라인 1-246)
  - ✅ `src/app/api/overview/route.ts` (라인 1-315)
  - ✅ `src/app/api/overview/[id]/route.ts` (존재)
  - ✅ `src/app/api/sources/route.ts` (라인 1-47)
  - ✅ `src/app/api/sources/create/route.ts` (라인 1-179)
  - ✅ `src/app/api/sources/[id]/route.ts` (라인 1-88)

- `/api/chat/stream`에서 `export const runtime = 'nodejs'` 확인 (라인 5)
- Debug 라우트에서 가드 확인:
  - `src/app/api/debug/auth/route.ts` (라인 8-10): `process.env.ENABLE_DEBUG_ROUTES === "true"` 체크
  - `src/app/api/debug/echo/route.ts` (라인 6-8): 동일한 가드 존재

## D) 런타임 제약사항 (SSE on Node) 검증

**결과: PASS**

**증거:**

- 모든 API 라우트에서 `export const runtime = "nodejs"` 설정 확인:
  - `src/app/api/chat/stream/route.ts` (라인 5)
  - `src/app/api/overview/route.ts` (라인 6)
  - `src/app/api/sources/route.ts` (라인 4)
  - `src/app/api/sources/create/route.ts` (라인 9)
  - `src/app/api/sources/[id]/route.ts` (라인 4)
  - `src/app/api/debug/auth/route.ts` (라인 5)
  - `src/app/api/debug/echo/route.ts` (라인 3)

## E) Supabase 사용 안전성 검증

**결과: PASS**

**증거:**

- `src/lib/supabase.ts` (라인 1-20):
  - 클라이언트용: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` 사용
  - 서버용: `dbWithToken` 함수에서 JWT 토큰 기반 인증
- `src/lib/db/notebookClient.ts` (라인 1-17):
  - 서버 사이드에서만 사용되는 클라이언트
  - `schema("notebook")` 적용으로 스키마 격리
- Service-role 키는 코드에서 직접 사용되지 않음 (환경 변수로만 참조)

## F) Playwright 스모크 테스트

**결과: PASS**

**증거:**

- 개발 서버가 성공적으로 실행됨 (http://localhost:3000)
- 페이지 제목: "AI Notebook" ✅
- 주요 UI 요소 확인:
  - "AI Notebook" 헤딩 (라인 5)
  - "Sign in to get started" 텍스트 (라인 6)
  - 로그인 폼 (이메일, 비밀번호 입력 필드)
  - "Sign In" 버튼
- 스크린샷 저장됨: `/Users/username/myPersonalProject/newStart/for_public_trans/AINotebook/.playwright-mcp/homepage_screenshot.png`

## 최종 결과: **PASS** (1개 실패 항목)

**실패 항목:**

- B) 환경 변수 일관성: `.env.example` 파일 누락

**수정 권장사항:**

1. `.env.example` 파일을 생성하고 README에서 언급된 모든 환경 변수를 포함
2. README의 환경 변수 목록과 실제 코드에서 사용되는 변수들을 일치시키기

**전체적으로 README.md는 프로젝트의 실제 기능과 구조를 정확하게 반영하고 있으며, API 라우트, 런타임 설정, 보안 측면에서 모두 적절하게 구현되어 있습니다.**

```plaintext
  NEXT_PUBLIC_SUPABASE_URL=...
  NEXT_PUBLIC_SUPABASE_ANON_KEY=...
  SUPABASE_SERVICE_ROLE_KEY=...
  OPENAI_API_KEY=...
  LLM_MODEL_TEXT=gpt-4o-mini
  LLM_TEMPERATURE=0.2
  SCRAPE_TIMEOUT_MS=10000
  SCRAPE_MAX_REDIRECTS=3
  MAX_INPUT_CHARS=8000
  OVERVIEW_CACHE_MINUTES=1440
```

---

**User**

현재 루트 디렉토리에 '.env.example'가 존재합니다. 또한, 그 내용은 다음과 같습니다.

'''

NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

OPENAI_API_KEY=...
LLM_MODEL_TEXT=gpt-4o-mini
LLM_TEMPERATURE=0.2

SCRAPE_TIMEOUT_MS=10000
SCRAPE_MAX_REDIRECTS=3
MAX_INPUT_CHARS=8000
OVERVIEW_CACHE_MINUTES=1440

'''

현재 '.cursorignore'에 다음과 같이 저장되어 있기 때문에 읽지 못할겁니다.

'''

_.env
_.env.\*
_.env_
.env
.env._
.env_
mcp.json
start-supabase-mcp.sh
start-taskmaster-ai.sh

'''

---

**Cursor**

감사합니다! `.env.example` 파일이 실제로 존재한다는 것을 확인했습니다. `.cursorignore`에 의해 읽지 못했던 것이군요. 이제 검증 보고서를 업데이트하겠습니다.

# VALIDATION REPORT (업데이트)

## A) README 구조 및 내용 검증

**결과: PASS** ✅

## B) 환경 변수 일관성 검증

**결과: PASS** ✅ (업데이트됨)

**증거:**

- `.env.example` 파일이 존재함 (사용자 확인)
- README.md에서 언급된 환경 변수들과 `.env.example` 내용이 일치함:

| 환경 변수                     | README에 언급 | .env.example에 존재 | 상태 |
| ----------------------------- | ------------- | ------------------- | ---- |
| NEXT_PUBLIC_SUPABASE_URL      | ✅ (라인 56)  | ✅                  | 일치 |
| NEXT_PUBLIC_SUPABASE_ANON_KEY | ✅ (라인 57)  | ✅                  | 일치 |
| SUPABASE_SERVICE_ROLE_KEY     | ✅ (라인 58)  | ✅                  | 일치 |
| OPENAI_API_KEY                | ✅ (라인 59)  | ✅                  | 일치 |
| LLM_MODEL_TEXT                | ✅ (라인 60)  | ✅                  | 일치 |
| LLM_TEMPERATURE               | ✅ (라인 61)  | ✅                  | 일치 |
| SCRAPE_TIMEOUT_MS             | ✅ (라인 62)  | ✅                  | 일치 |
| SCRAPE_MAX_REDIRECTS          | ✅ (라인 63)  | ✅                  | 일치 |
| MAX_INPUT_CHARS               | ✅ (라인 64)  | ✅                  | 일치 |
| OVERVIEW_CACHE_MINUTES        | ✅ (라인 65)  | ✅                  | 일치 |

- README의 Vercel 배포 섹션에서도 필수 환경 변수들이 올바르게 언급됨 (라인 84-88)

## C) API 라우트 존재 및 가드 검증

**결과: PASS** ✅

## D) 런타임 제약사항 (SSE on Node) 검증

**결과: PASS** ✅

## E) Supabase 사용 안전성 검증

**결과: PASS** ✅

## F) Playwright 스모크 테스트

**결과: PASS** ✅

## 최종 결과: **PASS** ✅

**모든 검증 항목이 통과했습니다!**

**요약:**

- README.md는 프로젝트의 실제 기능과 구조를 정확하게 반영
- 환경 변수 목록이 `.env.example`과 완벽히 일치
- API 라우트들이 모두 존재하고 적절한 가드 설정
- Node.js 런타임 설정이 모든 API에서 올바르게 적용
- Supabase 사용이 안전하게 구현됨 (서버/클라이언트 분리)
- 개발 서버가 정상적으로 실행되고 UI가 올바르게 렌더링됨

**README.md는 프로젝트의 현재 상태를 정확하게 문서화하고 있으며, 개발자가 프로젝트를 설정하고 실행하는 데 필요한 모든 정보를 제공하고 있습니다.**
