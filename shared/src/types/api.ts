import type { Activity } from "./entities.js";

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
  createdBy?: string | null;
}

export interface UpdateActivityRequest {
  title?: string;
  notes?: string | null;
  date?: string | null;
}

export interface ToggleActivityRequest {
  completedBy?: string | null;
}

export interface SuccessResponse {
  success: boolean;
}

export interface HealthResponse {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
}
