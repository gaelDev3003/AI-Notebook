import { NextRequest, NextResponse } from "next/server";
import { dbWithToken, extractBearerToken } from "@/lib/db/notebookClient";
import {
  validateUrl,
  normalizeUrl,
  fetchWithSSRFGuard,
} from "@/lib/net/ssrfGuard";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    // Extract JWT token
    const token = extractBearerToken(req);
    if (!token) {
      return NextResponse.json(
        { error: "Missing Authorization header" },
        { status: 401 }
      );
    }

    const db = dbWithToken(token);

    // Parse request body
    const body = await req.json();
    const { url, notebook_id } = body;

    // Validate required fields
    if (!url || !notebook_id) {
      return NextResponse.json(
        { error: "Missing required fields: url, notebook_id" },
        { status: 400 }
      );
    }

    // Validate and normalize URL
    const urlValidation = await validateUrl(url);
    if (!urlValidation.valid) {
      return NextResponse.json(
        { error: `Invalid URL: ${urlValidation.error}` },
        { status: 400 }
      );
    }

    const normalizedUrl = urlValidation.normalizedUrl!;

    // Check if notebook exists and user has access (RLS will handle this)
    const { data: notebook, error: notebookError } = await db
      .from("notebooks")
      .select("id")
      .eq("id", notebook_id)
      .single();

    if (notebookError || !notebook) {
      return NextResponse.json(
        { error: "Notebook not found or access denied" },
        { status: 403 }
      );
    }

    // Check for 24h deduplication
    const twentyFourHoursAgo = new Date(
      Date.now() - 24 * 60 * 60 * 1000
    ).toISOString();

    const { data: existingSource, error: dedupeError } = await db
      .from("sources")
      .select("id")
      .eq("notebook_id", notebook_id)
      .eq("normalized_url", normalizedUrl)
      .gte("created_at", twentyFourHoursAgo)
      .single();

    if (dedupeError && dedupeError.code !== "PGRST116") {
      // PGRST116 = no rows found
      return NextResponse.json(
        {
          error: "Database error during deduplication check",
          error_id: "sources_dedupe_error",
        },
        { status: 500 }
      );
    }

    // If found within 24h, return cached result
    if (existingSource) {
      return NextResponse.json(
        {
          id: existingSource.id,
          cached: true,
        },
        { status: 201 }
      );
    }

    // Fetch content from URL
    let title = "";
    let content = "";

    try {
      const response = await fetchWithSSRFGuard(url, {
        headers: {
          "User-Agent": "AINotebook/1.0",
        },
      });

      if (!response.ok) {
        return NextResponse.json(
          {
            error: `Failed to fetch URL: ${response.status} ${response.statusText}`,
          },
          { status: 400 }
        );
      }

      const html = await response.text();

      // Simple title extraction
      const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
      if (titleMatch) {
        title = titleMatch[1].trim();
      }

      // Simple content extraction (remove HTML tags)
      content = html
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .substring(0, 10000); // Limit content length
    } catch (fetchError) {
      return NextResponse.json(
        {
          error: `Failed to fetch content: ${
            fetchError instanceof Error ? fetchError.message : "Unknown error"
          }`,
        },
        { status: 400 }
      );
    }

    // Insert new source
    const { data: newSource, error: insertError } = await db
      .from("sources")
      .insert({
        notebook_id,
        url,
        normalized_url: normalizedUrl,
        title: title || "Untitled",
        content: content || "",
      })
      .select("id")
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: "Failed to create source", error_id: "sources_insert_error" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        id: newSource.id,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Sources create error:", error);
    return NextResponse.json(
      {
        error: "Internal error",
        error_id: "sources_create_unexpected_error",
      },
      { status: 500 }
    );
  }
}
