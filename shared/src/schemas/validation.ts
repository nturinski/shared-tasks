import { z } from "zod";

export const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

const dateSchema = z.string().datetime({ offset: true }).nullable().optional()
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional());

const categoriesSchema = z.array(z.string().min(1).max(50)).max(10).optional();

export const createActivitySchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  notes: z.string().max(2000).nullable().optional(),
  date: dateSchema,
  location: z.string().max(200).nullable().optional(),
  windowStart: dateSchema,
  windowEnd: dateSchema,
  categories: categoriesSchema,
  createdBy: z.string().max(100).nullable().optional(),
});

export const updateActivitySchema = z.object({
  title: z.string().min(1).max(200).optional(),
  notes: z.string().max(2000).nullable().optional(),
  date: dateSchema,
  location: z.string().max(200).nullable().optional(),
  windowStart: dateSchema,
  windowEnd: dateSchema,
});

export const toggleActivitySchema = z.object({
  completedBy: z.string().max(100).nullable().optional(),
});

export const rateActivitySchema = z.object({
  rating: z.number().int().min(1, "Rating must be 1-5").max(5, "Rating must be 1-5"),
});

export const setActivityCategoriesSchema = z.object({
  categories: z.array(z.string().min(1).max(50)).max(10),
});

export const createCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(50),
  isOutdoor: z.boolean().optional(),
});

export const parseActivitySchema = z.object({
  text: z.string().min(1, "Text is required").max(500),
});

export const idParamSchema = z.object({
  id: z.string().uuid("Invalid activity ID"),
});

export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
export type ToggleActivityInput = z.infer<typeof toggleActivitySchema>;
export type RateActivityInput = z.infer<typeof rateActivitySchema>;
export type SetActivityCategoriesInput = z.infer<typeof setActivityCategoriesSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type ParseActivityInput = z.infer<typeof parseActivitySchema>;
