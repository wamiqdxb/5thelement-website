import type { ReviewComment } from "./types";

/** Column order shared by the CSV and Excel exports, so both read identically. */
export const EXPORT_COLUMNS = [
  "Page",
  "Section",
  "Comment",
  "Suggested Replacement Text",
  "Suggested Design/UX Improvement",
  "Priority",
  "Status",
  "Reviewer",
  "Element Type",
  "Element Text",
  "Has Screenshot",
  "Created At",
  "Updated At",
] as const;

export function toRow(c: ReviewComment): string[] {
  return [
    c.page,
    c.section,
    c.comment,
    c.suggestedText ?? "",
    c.suggestedDesign ?? "",
    c.priority,
    c.status,
    c.reviewerName,
    c.elementType ?? "",
    c.elementText ?? "",
    c.screenshotId ? "Yes" : "No",
    c.createdAt,
    c.updatedAt,
  ];
}

/** RFC 4180 — quote any field containing a comma, quote, or newline. */
function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function toCsv(comments: ReviewComment[]): string {
  const lines = [EXPORT_COLUMNS.join(",")];
  for (const c of comments) {
    lines.push(toRow(c).map(csvCell).join(","));
  }
  // BOM so Excel opens the UTF-8 file without mangling accented names
  return `﻿${lines.join("\r\n")}`;
}
