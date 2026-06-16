import { z } from "zod";

export const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

const dateSchema = z.string().datetime({ offset: true }).nullable().optional()
  .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional());

const categoriesSchema = z.array(z.string().min(1).max(50)).max(10).optional();

// Image data URLs only. Cap length to ~7M chars (~5MB binary) to keep request
// bodies bounded; clients are expected to compress before upload.
const dataUrlSchema = z
  .string()
  .min(1)
  .max(7_000_000)
  .regex(/^data:image\/(png|jpe?g|gif|webp);base64,/, "Must be an image data URL");

const attachmentInputSchema = z.object({
  dataUrl: dataUrlSchema,
  name: z.string().max(200).nullable().optional(),
});

const attachmentsSchema = z.array(attachmentInputSchema).max(10).optional();

export const createActivitySchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  notes: z.string().max(2000).nullable().optional(),
  date: dateSchema,
  location: z.string().max(200).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  windowStart: dateSchema,
  windowEnd: dateSchema,
  categories: categoriesSchema,
  attachments: attachmentsSchema,
  createdBy: z.string().max(100).nullable().optional(),
});

export const updateActivitySchema = z.object({
  title: z.string().min(1).max(200).optional(),
  notes: z.string().max(2000).nullable().optional(),
  date: dateSchema,
  location: z.string().max(200).nullable().optional(),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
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

export const addAttachmentSchema = z.object({
  dataUrl: dataUrlSchema,
  name: z.string().max(200).nullable().optional(),
});

export const attachmentIdParamSchema = z.object({
  id: z.string().uuid("Invalid activity ID"),
  attachmentId: z.string().uuid("Invalid attachment ID"),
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
export type AddAttachmentInput = z.infer<typeof addAttachmentSchema>;
