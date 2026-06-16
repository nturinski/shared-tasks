import { z } from "zod";

export const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

export const createActivitySchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  notes: z.string().max(2000).nullable().optional(),
  date: z.string().datetime({ offset: true }).nullable().optional()
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional()),
  createdBy: z.string().max(100).nullable().optional(),
});

export const updateActivitySchema = z.object({
  title: z.string().min(1).max(200).optional(),
  notes: z.string().max(2000).nullable().optional(),
  date: z.string().datetime({ offset: true }).nullable().optional()
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional()),
});

export const toggleActivitySchema = z.object({
  completedBy: z.string().max(100).nullable().optional(),
});

export const idParamSchema = z.object({
  id: z.string().uuid("Invalid activity ID"),
});

export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
export type ToggleActivityInput = z.infer<typeof toggleActivitySchema>;
