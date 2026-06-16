import type { Activity, Category, Suggestion } from "./entities.js";

export interface ApiError {
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
}

export type ErrorCode =
  | "VALIDATION_ERROR"
  | "BAD_REQUEST"
  | "NOT_FOUND"
  | "UNAUTHORIZED"
  | "INTERNAL_ERROR";

export interface LoginRequest {
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token: string;
}

export interface ActivitiesResponse {
  activities: Activity[];
}

export interface ActivityResponse {
  activity: Activity;
}

export interface CreateActivityRequest {
  title: string;
  notes?: string | null;
  date?: string | null;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  windowStart?: string | null;
  windowEnd?: string | null;
  categories?: string[];
  attachments?: AttachmentInput[];
  createdBy?: string | null;
}

export interface AttachmentInput {
  dataUrl: string;
  name?: string | null;
}

export interface AddAttachmentRequest {
  dataUrl: string;
  name?: string | null;
}

export interface UpdateActivityRequest {
  title?: string;
  notes?: string | null;
  date?: string | null;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  windowStart?: string | null;
  windowEnd?: string | null;
}

export interface ToggleActivityRequest {
  completedBy?: string | null;
}

export interface RateActivityRequest {
  rating: number;
}

export interface SetActivityCategoriesRequest {
  categories: string[];
}

export interface ParseActivityRequest {
  text: string;
}

export interface ParseActivityResponse {
  title: string;
  notes?: string | null;
  date?: string | null;
  location?: string | null;
  windowStart?: string | null;
  windowEnd?: string | null;
  categories?: string[];
}

export interface CategoriesResponse {
  categories: Category[];
}

export interface CategoryResponse {
  category: Category;
}

export interface CreateCategoryRequest {
  name: string;
  isOutdoor?: boolean;
}

export interface SuggestionsResponse {
  suggestions: Suggestion[];
  unviewedCount: number;
}

export interface SuggestionResponse {
  suggestion: Suggestion;
}

export interface SuccessResponse {
  success: boolean;
}

export interface HealthResponse {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
}
