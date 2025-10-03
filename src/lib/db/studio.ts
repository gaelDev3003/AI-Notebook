import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export function extractBearerToken(req: Request) {
  const h = req.headers.get("authorization") || "";
  return h.startsWith("Bearer ") ? h.slice(7) : null;
}

export function dbWithToken(jwt: string) {
  return createClient<Database>(url, anon, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  }).schema("notebook");
}

export interface StudioResult {
  id: string;
  notebook_id: string;
  debate_content: string | null;
  quiz_content: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export async function getStudioResults(
  notebookId: string,
  jwt: string
): Promise<StudioResult | null> {
  const supabase = dbWithToken(jwt);

  const { data, error } = await supabase
    .from("overview_jobs")
    .select(
      "id, notebook_id, debate_content, quiz_content, created_at, updated_at"
    )
    .eq("notebook_id", notebookId)
    .single();

  if (error) {
    console.error("Error fetching studio results:", error);
    return null;
  }

  return data;
}

export async function saveStudioResult(
  notebookId: string,
  type: "debate" | "quiz",
  content: string,
  jwt: string
): Promise<boolean> {
  const supabase = dbWithToken(jwt);

  // 기존 레코드가 있는지 확인
  const { data: existing } = await supabase
    .from("overview_jobs")
    .select("id")
    .eq("notebook_id", notebookId)
    .single();

  if (existing) {
    // 기존 레코드 업데이트
    const updateData =
      type === "debate"
        ? { debate_content: content, updated_at: new Date().toISOString() }
        : { quiz_content: content, updated_at: new Date().toISOString() };

    const { error } = await supabase
      .from("overview_jobs")
      .update(updateData)
      .eq("notebook_id", notebookId);

    if (error) {
      console.error("Error updating studio result:", error);
      return false;
    }
  } else {
    // 새 레코드 생성
    const insertData = {
      notebook_id: notebookId,
      status: "completed" as const,
      request_hash: `studio_${type}_${Date.now()}`,
      ...(type === "debate"
        ? { debate_content: content }
        : { quiz_content: content }),
    };

    const { error } = await supabase.from("overview_jobs").insert(insertData);

    if (error) {
      console.error("Error creating studio result:", error);
      return false;
    }
  }

  return true;
}
