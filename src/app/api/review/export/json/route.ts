import { NextResponse } from "next/server";
import { filterComments } from "@/lib/review/filter";
import { listComments } from "@/lib/review/store";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const comments = filterComments(await listComments(), searchParams);
  return new NextResponse(JSON.stringify(comments, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="review-feedback-${Date.now()}.json"`,
    },
  });
}
