import { NextResponse } from "next/server";
import { saveScreenshot } from "@/lib/review/store";

/**
 * Accepts a screenshot as a base64 data URL rather than multipart form data
 * — the client already has the image as a data URL from either a pasted
 * clipboard image or a `FileReader` read, so this avoids pulling in a
 * multipart-parsing dependency for one small internal-tool upload.
 */
export async function POST(req: Request) {
  let body: { dataUrl?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (typeof body.dataUrl !== "string") {
    return NextResponse.json({ error: "Missing image data." }, { status: 400 });
  }

  try {
    const screenshotId = await saveScreenshot(body.dataUrl);
    return NextResponse.json({ screenshotId }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
