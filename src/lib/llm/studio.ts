import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export interface Source {
  title: string;
  content: string;
}

// API에서 받아오는 소스 타입 (null 허용)
interface ApiSource {
  id: string;
  notebook_id: string;
  url: string;
  title: string | null;
  content: string | null;
  created_at: string | null;
  updated_at: string | null;
  normalized_url: string | null;
}

// API 소스를 Studio Source로 변환
export function convertApiSourcesToSources(apiSources: ApiSource[]): Source[] {
  return apiSources
    .filter((source) => source.title && source.content) // null 값 필터링
    .map((source) => ({
      title: source.title!,
      content: source.content!,
    }));
}

export function formatSources(sources: Source[]): string {
  return sources
    .map(
      (source, index) =>
        `[소스 ${index + 1}] ${source.title}\n${source.content}`
    )
    .join("\n\n");
}

export async function generateDebate(sources: Source[]): Promise<string> {
  const sourceTexts = formatSources(sources);

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `당신은 두 명의 AI 담화자(AI A와 AI B)가 주어진 소스 내용에 대해 토론하는 가상 토론을 생성하는 전문가입니다.

다음 규칙을 따라주세요:
1. AI A는 주로 긍정적이고 낙관적인 관점을 제시합니다
2. AI B는 주로 비판적이고 신중한 관점을 제시합니다
3. 두 담화자는 서로 다른 전문 분야나 배경을 가진 것처럼 대화합니다
4. 소스 내용을 바탕으로 구체적이고 실질적인 토론을 진행합니다
5. 각 발언은 2-3문장으로 구성하고, 자연스러운 대화체를 사용합니다
6. 소스 인용은 [S1], [S2] 형태로 표시합니다
7. 토론은 8-10번의 발언으로 구성합니다
8. 마지막에는 두 담화자가 합의점을 찾거나 다음 단계를 제안합니다

형식:
**AI A (낙관적 관점):** [발언 내용] [S1]
**AI B (비판적 관점):** [발언 내용] [S2]
...`,
      },
      {
        role: "user",
        content: `다음 소스들을 바탕으로 가상 토론을 생성해주세요:\n\n${sourceTexts}`,
      },
    ],
    temperature: 0.7,
    max_tokens: 2000,
  });

  return completion.choices[0]?.message?.content || "";
}

export async function generateQuiz(sources: Source[]): Promise<string> {
  const sourceTexts = formatSources(sources);

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `당신은 주어진 소스 내용을 바탕으로 교육적인 퀴즈를 생성하는 전문가입니다.

다음 규칙을 따라주세요:
1. 객관식 문제 5개를 생성합니다
2. 각 문제는 소스 내용의 핵심 개념을 다룹니다
3. 선택지는 4개씩 제공합니다 (A, B, C, D)
4. 정답은 하나만 존재합니다
5. 각 문제마다 해설을 제공합니다
6. 소스 인용은 [S1], [S2] 형태로 표시합니다
7. 문제 난이도는 초급부터 고급까지 다양하게 구성합니다

형식:
**문제 1:** [문제 내용]
A) [선택지 1]
B) [선택지 2] 
C) [선택지 3]
D) [선택지 4]

**정답:** [정답]
**해설:** [해설 내용] [S1]

---
**문제 2:** [문제 내용]
...`,
      },
      {
        role: "user",
        content: `다음 소스들을 바탕으로 퀴즈를 생성해주세요:\n\n${sourceTexts}`,
      },
    ],
    temperature: 0.7,
    max_tokens: 2000,
  });

  return completion.choices[0]?.message?.content || "";
}
