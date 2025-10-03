import { NextRequest, NextResponse } from "next/server";
import { dbWithToken, extractBearerToken } from "@/lib/db/notebookClient";

export const runtime = "nodejs";

// 소스 수정 (PATCH)
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const jwt = extractBearerToken(req);
    if (!jwt) return Response.json({ error: "Unauthorized" }, { status: 401 });
    
    const db = dbWithToken(jwt);
    const { title, url } = await req.json();

    if (!title) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    const updateData: any = { title };
    if (url) {
      updateData.url = url;
      updateData.normalized_url = url; // URL이 변경되면 normalized_url도 업데이트
    }

    const { data, error } = await db
      .from("sources")
      .update(updateData)
      .eq("id", params.id)
      .select()
      .single();

    if (error) {
      console.error("Error updating source:", error);
      return NextResponse.json(
        { error: "Failed to update source" },
        { status: 500 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal error" },
      { status: 500 }
    );
  }
}

// 소스 삭제 (DELETE)
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const jwt = extractBearerToken(req);
    if (!jwt) return Response.json({ error: "Unauthorized" }, { status: 401 });
    
    const db = dbWithToken(jwt);

    const { error } = await db
      .from("sources")
      .delete()
      .eq("id", params.id);

    if (error) {
      console.error("Error deleting source:", error);
      return NextResponse.json(
        { error: "Failed to delete source" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unexpected error:", error);
    return NextResponse.json(
      { error: "Internal error" },
      { status: 500 }
    );
  }
}
