import { NextResponse } from "next/server";
import { filterComments } from "@/lib/review/filter";
import { createComment, listComments } from "@/lib/review/store";
import { CommentInputSchema } from "@/lib/review/types";

// Auth is enforced by middleware.ts for every /api/review/* route.

export async function GET(req: Request) {
  const all = await listComments();
  const { searchParams } = new URL(req.url);
  const filtered = filterComments(all, searchParams);
  // newest first — matches how a reviewer thinks about "what's new since I last looked"
  filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ comments: filtered });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = CommentInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid comment.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const comment = await createComment(parsed.data);
  return NextResponse.json({ comment }, { status: 201 });
}
