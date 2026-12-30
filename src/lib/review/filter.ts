import type { ReviewComment } from "./types";

/** Shared by the dashboard list endpoint and all three export endpoints, so
 * "export what I'm looking at" always matches what the table shows. */
export function filterComments(
  all: ReviewComment[],
  params: URLSearchParams,
): ReviewComment[] {
  const page = params.get("page");
  const section = params.get("section");
  const reviewer = params.get("reviewer");
  const priority = params.get("priority");
  const status = params.get("status");

  return all.filter((c) => {
    if (page && c.page !== page) return false;
    if (section && c.section !== section) return false;
    if (reviewer && c.reviewerName !== reviewer) return false;
    if (priority && c.priority !== priority) return false;
    if (status && c.status !== status) return false;
    return true;
  });
}
