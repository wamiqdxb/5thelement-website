import { NextResponse } from "next/server";
import { filterComments } from "@/lib/review/filter";
import { listComments } from "@/lib/review/store";
import { toCsv } from "@/lib/review/export";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const comments = filterComments(await listComments(), searchParams);
  const csv = toCsv(comments);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="review-feedback-${Date.now()}.csv"`,
    },
  });
}
