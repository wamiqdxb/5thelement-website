import { NextResponse } from "next/server";
import { deleteComment, patchComment } from "@/lib/review/store";
import { CommentPatchSchema } from "@/lib/review/types";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const parsed = CommentPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update.", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const updated = await patchComment(id, parsed.data);
  if (!updated) {
    return NextResponse.json({ error: "Comment not found." }, { status: 404 });
  }
  return NextResponse.json({ comment: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const ok = await deleteComment(id);
  if (!ok) {
    return NextResponse.json({ error: "Comment not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
