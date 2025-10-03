# AI Notebook

## 개요

**AI Notebook**은 웹에서 URL 소스를 추가하고, 이를 기반으로 **AI 채팅**과 **부가기능(퀴즈 생성/가상 토론)** 기능을 제공하는 **NotebookLM 스타일 데모 프로젝트**입니다.  
Supabase와 OpenAI API, Next.js(App Router) 기반으로 동작하도록 구현했습니다.

---

## 핵심 기능 요약

- **소스 추가 (URL)**  
  → Notebook에 URL를 추가하여 AI가 이를 기반으로 작업합니다.

- **채팅**  
  → Notebook에 추가된 소스를 참고하여 사용자의 요청에 답변합니다. (일반 채팅에는 인용 표시는 없습니다.)

- **퀴즈 생성 / 가상 토론**  
  → 선택한 소스를 기반으로 퀴즈를 만들고, 두 가상 토론자(AI)가 소스 내용을 인용([S1], [S2])하며 토론을 생성합니다.

---

## 기술 스택 및 환경

| 범주         | 사용 기술                                                                  | 설명                                         |
| ------------ | -------------------------------------------------------------------------- | -------------------------------------------- |
| **Frontend** | **Next.js 14(App Router)**, **React 18**, **Tailwind CSS**, **TypeScript** | Notebook UI, 채팅/소스 관리 UI 구성          |
| **Backend**  | **Next.js API Routes**                                                     | `/api/chat`, `/api/overview`, `/api/sources` |
| **Database** | **Supabase (PostgreSQL + RLS)**                                            | Notebook/소스/메시지 저장 및 접근 제어       |
| **LLM API**  | **OpenAI GPT-4o-mini**                                                     | 스트리밍 챗 및 오버뷰 생성                   |
| **Auth**     | **Supabase Auth (선택)**                                                   | 사용자별 데이터 접근 제어 가능               |

---

## 로컬 개발 환경 및 실행 가이드

### 1. 프로젝트 클론 및 설치

```bash
git clone https://github.com/[your-name]/ainotebook.git
cd ainotebook
pnpm install
```

### 2. 환경 변수 설정

`.env.example`을 복사해 `.env` 파일을 만들고 값을 채워주세요.

```bash
cp .env.example .env
```

`.env.example` 주요 항목:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...   # server-only
OPENAI_API_KEY=...
LLM_MODEL_TEXT=gpt-4o-mini
LLM_TEMPERATURE=0.2
SCRAPE_TIMEOUT_MS=10000
SCRAPE_MAX_REDIRECTS=3
MAX_INPUT_CHARS=8000
OVERVIEW_CACHE_MINUTES=1440
```

### 3. 개발 서버 실행

```bash
pnpm dev
```

→ `http://localhost:3000` 에서 확인 가능합니다.

---

## 향후 개발 방향

- Notebook 단위 협업 및 공유 기능 강화
- 소스 기반 RAG(Retrieval-Augmented Generation) 확장
- 오버뷰/쇼노트 시각화 및 UI 개선
- 사용자 계정별 데이터 관리 및 장기 기억 기능 연구

---

## 라이선스

MIT License
자세한 내용은 [LICENSE](./LICENSE) 파일을 참고하세요.
