"use client";

import { useEffect, useMemo, useState } from "react";
import type { Priority, ReviewComment, Status } from "@/lib/review/types";

const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};
const PRIORITY_COLOR: Record<Priority, string> = {
  low: "bg-white/10 text-white/70",
  medium: "bg-copper/20 text-copper",
  high: "bg-[#e63946]/20 text-[#ff6b6b]",
};
const STATUS_LABEL: Record<Status, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
};
const STATUS_COLOR: Record<Status, string> = {
  open: "bg-copper/20 text-copper",
  in_progress: "bg-blue/20 text-blue-lit",
  resolved: "bg-[#2ecc71]/20 text-[#4ade80]",
};

type Filters = {
  page: string;
  section: string;
  reviewer: string;
  priority: string;
  status: string;
};
const EMPTY_FILTERS: Filters = { page: "", section: "", reviewer: "", priority: "", status: "" };

const POLL_MS = 10_000;

export function DashboardClient() {
  const [comments, setComments] = useState<ReviewComment[] | null>(null);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch("/api/review/comments", { cache: "no-store" });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { comments: ReviewComment[] };
        if (!cancelled) {
          setComments(data.comments);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Couldn't load feedback. Retrying…");
      }
    };
    load();
    // near-real-time via polling — this app has no websocket/push infra, and
    // for an internal review tool a 10s refresh is plenty to feel "shared"
    const id = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const options = useMemo(() => {
    const pages = new Set<string>();
    const sections = new Set<string>();
    const reviewers = new Set<string>();
    for (const c of comments ?? []) {
      pages.add(c.page);
      sections.add(c.section);
      reviewers.add(c.reviewerName);
    }
    return {
      pages: [...pages].sort(),
      sections: [...sections].sort(),
      reviewers: [...reviewers].sort(),
    };
  }, [comments]);

  const filtered = useMemo(() => {
    if (!comments) return [];
    return comments.filter((c) => {
      if (filters.page && c.page !== filters.page) return false;
      if (filters.section && c.section !== filters.section) return false;
      if (filters.reviewer && c.reviewerName !== filters.reviewer) return false;
      if (filters.priority && c.priority !== filters.priority) return false;
      if (filters.status && c.status !== filters.status) return false;
      return true;
    });
  }, [comments, filters]);

  const updateStatus = async (id: string, status: Status) => {
    setComments((prev) => prev?.map((c) => (c.id === id ? { ...c, status } : c)) ?? prev);
    const res = await fetch(`/api/review/comments/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) setError("Couldn't save that status change — try again.");
  };

  const exportUrl = (format: "csv" | "xlsx" | "json") => {
    const params = new URLSearchParams();
    if (filters.page) params.set("page", filters.page);
    if (filters.section) params.set("section", filters.section);
    if (filters.reviewer) params.set("reviewer", filters.reviewer);
    if (filters.priority) params.set("priority", filters.priority);
    if (filters.status) params.set("status", filters.status);
    const qs = params.toString();
    return `/api/review/export/${format}${qs ? `?${qs}` : ""}`;
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="mt-8">
      {/* filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4">
        <Select
          label="Page"
          value={filters.page}
          onChange={(v) => setFilters((f) => ({ ...f, page: v }))}
          options={options.pages}
        />
        <Select
          label="Section"
          value={filters.section}
          onChange={(v) => setFilters((f) => ({ ...f, section: v }))}
          options={options.sections}
        />
        <Select
          label="Reviewer"
          value={filters.reviewer}
          onChange={(v) => setFilters((f) => ({ ...f, reviewer: v }))}
          options={options.reviewers}
        />
        <Select
          label="Priority"
          value={filters.priority}
          onChange={(v) => setFilters((f) => ({ ...f, priority: v }))}
          options={["low", "medium", "high"]}
          display={(v) => PRIORITY_LABEL[v as Priority] ?? v}
        />
        <Select
          label="Status"
          value={filters.status}
          onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
          options={["open", "in_progress", "resolved"]}
          display={(v) => STATUS_LABEL[v as Status] ?? v}
        />
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="label text-white/50 underline-offset-4 hover:text-white hover:underline"
          >
            Clear filters
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <span className="label text-white/40">Export</span>
          {(["csv", "xlsx", "json"] as const).map((fmt) => (
            <a
              key={fmt}
              href={exportUrl(fmt)}
              className="label rounded-full border border-white/20 px-3.5 py-1.5 uppercase text-white/70 transition-colors hover:border-blue-lit hover:text-blue-lit"
            >
              {fmt}
            </a>
          ))}
        </div>
      </div>

      {error && <p className="mt-4 text-[13.5px] text-copper">{error}</p>}

      {/* count */}
      <p className="label mt-6 text-white/40">
        {comments === null
          ? "Loading…"
          : `${filtered.length} of ${comments.length} comment${comments.length === 1 ? "" : "s"}`}
      </p>

      {/* table */}
      <div className="mt-4 overflow-x-auto rounded-xl border border-white/10">
        <table className="w-full min-w-[900px] border-collapse text-left text-[13.5px]">
          <thead>
            <tr className="border-b border-white/10 bg-white/5 text-white/50">
              <Th>Page</Th>
              <Th>Section</Th>
              <Th>Comment</Th>
              <Th>Priority</Th>
              <Th>Status</Th>
              <Th>Reviewer</Th>
              <Th>When</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <CommentRow
                key={c.id}
                comment={c}
                expanded={expandedId === c.id}
                onToggle={() => setExpandedId((id) => (id === c.id ? null : c.id))}
                onStatusChange={(status) => updateStatus(c.id, status)}
              />
            ))}
            {comments !== null && filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-white/40">
                  No feedback matches these filters yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="label px-4 py-3 font-medium">{children}</th>;
}

function Select({
  label,
  value,
  onChange,
  options,
  display,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  display?: (v: string) => string;
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="label text-white/40">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-full border border-white/20 bg-navy px-3 py-1.5 font-sans text-[13px] text-white outline-none focus:border-blue-lit"
      >
        <option value="">All</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {display ? display(o) : o}
          </option>
        ))}
      </select>
    </label>
  );
}

function CommentRow({
  comment: c,
  expanded,
  onToggle,
  onStatusChange,
}: {
  comment: ReviewComment;
  expanded: boolean;
  onToggle: () => void;
  onStatusChange: (status: Status) => void;
}) {
  const when = new Date(c.createdAt);
  return (
    <>
      <tr
        onClick={onToggle}
        className="cursor-pointer border-b border-white/5 transition-colors hover:bg-white/[0.04]"
      >
        <td className="max-w-[140px] truncate px-4 py-3 text-white/70">{c.page}</td>
        <td className="max-w-[140px] truncate px-4 py-3 text-white/70">{c.section}</td>
        <td className="max-w-[320px] truncate px-4 py-3">{c.comment}</td>
        <td className="px-4 py-3">
          <span className={`label rounded-full px-2.5 py-1 ${PRIORITY_COLOR[c.priority]}`}>
            {PRIORITY_LABEL[c.priority]}
          </span>
        </td>
        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
          <select
            value={c.status}
            onChange={(e) => onStatusChange(e.target.value as Status)}
            className={`label rounded-full border-0 px-2.5 py-1 outline-none ${STATUS_COLOR[c.status]}`}
          >
            {(["open", "in_progress", "resolved"] as const).map((s) => (
              <option key={s} value={s} className="bg-navy text-white">
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </td>
        <td className="max-w-[120px] truncate px-4 py-3 text-white/70">{c.reviewerName}</td>
        <td className="whitespace-nowrap px-4 py-3 text-white/45">
          {when.toLocaleDateString()} {when.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-white/5 bg-white/[0.03]">
          <td colSpan={7} className="px-4 py-5">
            <div className="grid gap-5 md:grid-cols-[1fr_1fr_auto]">
              <div>
                <p className="label text-white/40">Comment</p>
                <p className="mt-1.5 whitespace-pre-wrap text-white/85">{c.comment}</p>
                {c.elementType && (
                  <p className="label mt-3 text-white/35">
                    Clicked: {c.elementType}
                    {c.elementText ? ` — "${c.elementText}"` : ""}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-4">
                {c.suggestedText && (
                  <div>
                    <p className="label text-white/40">Suggested replacement text</p>
                    <p className="mt-1.5 whitespace-pre-wrap text-white/85">{c.suggestedText}</p>
                  </div>
                )}
                {c.suggestedDesign && (
                  <div>
                    <p className="label text-white/40">Suggested design / UX improvement</p>
                    <p className="mt-1.5 whitespace-pre-wrap text-white/85">{c.suggestedDesign}</p>
                  </div>
                )}
              </div>
              {c.screenshotId && (
                <a
                  href={`/api/review/screenshot/${c.screenshotId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="block"
                >
                  <p className="label mb-1.5 text-white/40">Screenshot</p>
                  {/* eslint-disable-next-line @next/next/no-img-element -- private, auth-gated route; next/image can't optimise it */}
                  <img
                    src={`/api/review/screenshot/${c.screenshotId}`}
                    alt="Attached screenshot"
                    className="h-32 w-auto rounded-lg border border-white/15 object-cover"
                  />
                </a>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
