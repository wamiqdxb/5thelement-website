import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { screenshotPath } from "@/lib/review/store";

const CONTENT_TYPE: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

/**
 * Screenshots live outside /public specifically so they can't be reached by
 * guessing a URL — this route is the only door in, and middleware.ts gates
 * every /api/review/* route behind the signed session cookie already.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const filePath = screenshotPath(id);
  if (!filePath) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  try {
    const buf = await readFile(filePath);
    const ext = id.split(".").pop() ?? "";
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": CONTENT_TYPE[ext] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
}
