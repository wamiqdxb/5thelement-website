"use client";

import { useRef, useState } from "react";
import type { Priority } from "@/lib/review/types";

export type ReviewTarget = {
  page: string;
  section: string;
  elementType: string;
  elementText: string;
};

const REVIEWER_KEY = "review_reviewer_name";

function readImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * The comment form — Figma-style feedback on a specific element.
 *
 * Screenshot attachment is paste-from-clipboard or file upload, not
 * automatic DOM rasterisation: it needs no extra library (no html2canvas),
 * works with any OS screenshot tool the reviewer already knows, and never
 * risks a broken capture on the site's canvas/video-heavy sections.
 */
export function ReviewCommentPanel({
  target,
  onClose,
  onSubmitted,
}: {
  target: ReviewTarget;
  onClose: () => void;
  onSubmitted: () => void;
}) {
  const [comment, setComment] = useState("");
  const [suggestedText, setSuggestedText] = useState("");
  const [suggestedDesign, setSuggestedDesign] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [reviewerName, setReviewerName] = useState(
    () => (typeof window !== "undefined" && localStorage.getItem(REVIEWER_KEY)) || "",
  );
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const attachFile = async (file: File | null | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      setScreenshot(await readImageFile(file));
    } catch {
      setError("Couldn't read that image.");
    }
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const item = [...e.clipboardData.items].find((i) => i.type.startsWith("image/"));
    if (item) attachFile(item.getAsFile());
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim() || !reviewerName.trim()) return;
    setBusy(true);
    setError(null);
    try {
      localStorage.setItem(REVIEWER_KEY, reviewerName.trim());

      let screenshotId: string | undefined;
      if (screenshot) {
        const up = await fetch("/api/review/upload", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ dataUrl: screenshot }),
        });
        if (!up.ok) throw new Error("screenshot upload failed");
        const upData = (await up.json()) as { screenshotId: string };
        screenshotId = upData.screenshotId;
      }

      const res = await fetch("/api/review/comments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...target,
          comment: comment.trim(),
          suggestedText: suggestedText.trim() || undefined,
          suggestedDesign: suggestedDesign.trim() || undefined,
          priority,
          reviewerName: reviewerName.trim(),
          screenshotId,
        }),
      });
      if (!res.ok) throw new Error("submit failed");
      onSubmitted();
    } catch {
      setError("Couldn't save that comment — check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-review-ui=""
      className="fixed inset-0 z-[10000] flex justify-end bg-black/40"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onPaste={onPaste}
        className="flex h-full w-full max-w-sm flex-col overflow-y-auto border-l border-white/10 bg-navy p-6 text-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="label text-copper">Leave feedback</p>
            <p className="mt-1 text-[13px] text-white/50">
              {target.page} · {target.section}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-white/50 hover:text-white"
          >
            ✕
          </button>
        </div>

        {target.elementText && (
          <p className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-[12.5px] italic text-white/50">
            {target.elementType}: &ldquo;{target.elementText}&rdquo;
          </p>
        )}

        <form onSubmit={onSubmit} className="mt-5 flex flex-1 flex-col gap-4">
          <Field label="Comment / feedback *">
            <textarea
              required
              autoFocus
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              placeholder="What should change, and why?"
              className={inputClass}
            />
          </Field>

          <Field label="Suggested replacement text (optional)">
            <textarea
              value={suggestedText}
              onChange={(e) => setSuggestedText(e.target.value)}
              rows={2}
              className={inputClass}
            />
          </Field>

          <Field label="Suggested design / UX improvement (optional)">
            <textarea
              value={suggestedDesign}
              onChange={(e) => setSuggestedDesign(e.target.value)}
              rows={2}
              className={inputClass}
            />
          </Field>

          <Field label="Priority">
            <div className="flex gap-2">
              {(["low", "medium", "high"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`label flex-1 rounded-full border px-3 py-2 capitalize transition-colors ${
                    priority === p
                      ? "border-copper bg-copper/20 text-copper"
                      : "border-white/15 text-white/50 hover:border-white/30"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Your name *">
            <input
              required
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Screenshot (optional)">
            {screenshot ? (
              <div className="relative w-fit">
                {/* eslint-disable-next-line @next/next/no-img-element -- transient local preview, not an optimisable asset */}
                <img src={screenshot} alt="" className="max-h-32 rounded-lg border border-white/15" />
                <button
                  type="button"
                  onClick={() => setScreenshot(null)}
                  className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-navy text-white ring-1 ring-white/20"
                  aria-label="Remove screenshot"
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="rounded-lg border border-dashed border-white/25 px-4 py-3 text-left text-[13px] text-white/50 transition-colors hover:border-white/40"
              >
                Click to upload, or paste (Ctrl/Cmd+V) a screenshot
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => attachFile(e.target.files?.[0])}
            />
          </Field>

          {error && <p className="text-[13px] text-[#ff6b6b]">{error}</p>}

          <button
            type="submit"
            disabled={busy || !comment.trim() || !reviewerName.trim()}
            className="mt-auto rounded-full bg-white px-6 py-3.5 font-sans text-[13.5px] font-semibold text-navy transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Saving…" : "Submit feedback"}
          </button>
        </form>
      </div>
    </div>
  );
}

const inputClass =
  "rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 font-sans text-[14px] text-white outline-none placeholder:text-white/30 focus:border-blue-lit";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="label text-white/40">{label}</span>
      {children}
    </label>
  );
}
