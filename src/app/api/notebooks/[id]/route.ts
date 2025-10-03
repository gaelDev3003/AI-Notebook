import { NextRequest, NextResponse } from "next/server";
import { dbWithToken, extractBearerToken } from "@/lib/db/notebookClient";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const jwt = extractBearerToken(req);
    if (!jwt) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const db = dbWithToken(jwt);

    const { data, error } = await db
      .from("notebooks")
      .select("*")
      .eq("id", params.id)
      .single();

    if (error) {
      console.error("Error fetching notebook:", error);
      return NextResponse.json(
        { error: "Failed to fetch notebook", details: error.message },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal error", error_id: "notebook_fetch_unexpected_error" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const jwt = extractBearerToken(req);
    if (!jwt) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const db = dbWithToken(jwt);
    const { title } = await req.json();

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const { data, error } = await db
      .from("notebooks")
      .update({ title })
      .eq("id", params.id)
      .select()
      .single();

    if (error) {
      console.error("Error updating notebook:", error);
      return NextResponse.json(
        { error: "Failed to update notebook", details: error.message },
        { status: 403 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal error", error_id: "notebook_update_unexpected_error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const jwt = extractBearerToken(req);
    if (!jwt) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // ID 유효성 검사
    if (!params.id || typeof params.id !== "string") {
      return NextResponse.json({ error: "Invalid notebook ID" }, { status: 400 });
    }

    const db = dbWithToken(jwt);

    // 1. 노트북 존재 확인 (RLS로 소유권 검증)
    const { data: notebook, error: notebookError } = await db
      .from("notebooks")
      .select("id")
      .eq("id", params.id)
      .single();

    if (notebookError || !notebook) {
      return NextResponse.json(
        { error: "Notebook not found" },
        { status: 404 }
      );
    }

    // 2. 순차적 삭제 (child → parent)
    // 2.1 sources 삭제
    const { error: sourcesError } = await db
      .from("sources")
      .delete()
      .eq("notebook_id", params.id);

    if (sourcesError) {
      console.error("Error deleting sources:", sourcesError);
      return NextResponse.json(
        { error: "Failed to delete sources", details: sourcesError.message },
        { status: 500 }
      );
    }

    // 2.2 messages 삭제
    const { error: messagesError } = await db
      .from("messages")
      .delete()
      .eq("notebook_id", params.id);

    if (messagesError) {
      console.error("Error deleting messages:", messagesError);
      return NextResponse.json(
        { error: "Failed to delete messages", details: messagesError.message },
        { status: 500 }
      );
    }

    // 2.3 overview_jobs 삭제
    const { error: overviewJobsError } = await db
      .from("overview_jobs")
      .delete()
      .eq("notebook_id", params.id);

    if (overviewJobsError) {
      console.error("Error deleting overview jobs:", overviewJobsError);
      return NextResponse.json(
        { error: "Failed to delete overview jobs", details: overviewJobsError.message },
        { status: 500 }
      );
    }

    // 2.4 notebooks 삭제
    const { error: notebooksError } = await db
      .from("notebooks")
      .delete()
      .eq("id", params.id);

    if (notebooksError) {
      console.error("Error deleting notebook:", notebooksError);
      return NextResponse.json(
        { error: "Failed to delete notebook", details: notebooksError.message },
        { status: 500 }
      );
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Unexpected error:", error);
    const errorId = `notebook_delete_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    return NextResponse.json(
      { error: "Internal error", error_id: errorId },
      { status: 500 }
    );
  }
}
