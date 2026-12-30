import { z } from "zod";

/**
 * Internal review portal — data shapes.
 *
 * These are NOT part of the public content schema (src/lib/schemas.ts): the
 * portal is pre-launch tooling for the team, not site content. Kept in their
 * own module so removing the whole feature later is a clean deletion.
 */

export const PrioritySchema = z.enum(["low", "medium", "high"]);
export type Priority = z.infer<typeof PrioritySchema>;

export const StatusSchema = z.enum(["open", "in_progress", "resolved"]);
export type Status = z.infer<typeof StatusSchema>;

export const CommentInputSchema = z.object({
  page: z.string().min(1).max(200),
  section: z.string().min(1).max(200),
  elementType: z.string().max(60).optional(),
  elementText: z.string().max(300).optional(),
  comment: z.string().min(1).max(4000),
  suggestedText: z.string().max(4000).optional(),
  suggestedDesign: z.string().max(4000).optional(),
  priority: PrioritySchema,
  reviewerName: z.string().min(1).max(100),
  screenshotId: z.string().max(80).optional(),
});
export type CommentInput = z.infer<typeof CommentInputSchema>;

export const CommentSchema = CommentInputSchema.extend({
  id: z.string(),
  status: StatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ReviewComment = z.infer<typeof CommentSchema>;

export const CommentPatchSchema = z.object({
  status: StatusSchema.optional(),
  priority: PrioritySchema.optional(),
});
export type CommentPatch = z.infer<typeof CommentPatchSchema>;
