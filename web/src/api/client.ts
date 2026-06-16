import type {
  Activity,
  LoginResponse,
  ActivitiesResponse,
  ActivityResponse,
  SuccessResponse,
  CreateActivityRequest,
  UpdateActivityRequest,
  ToggleActivityRequest,
  CategoriesResponse,
  CategoryResponse,
  CreateCategoryRequest,
  SuggestionsResponse,
  ParseActivityResponse,
} from "@shared-tasks/shared";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: { message: "Request failed" } }));
    throw new Error(err.error?.message || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  login: (password: string) =>
    request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ password }),
    }),

  session: () =>
    request<{ authenticated: boolean }>("/api/auth/session"),

  logout: () =>
    request<SuccessResponse>("/api/auth/logout", { method: "POST" }),

  getActivities: () =>
    request<ActivitiesResponse>("/api/activities"),

  createActivity: (data: CreateActivityRequest) =>
    request<ActivityResponse>("/api/activities", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateActivity: (id: string, data: UpdateActivityRequest) =>
    request<ActivityResponse>(`/api/activities/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteActivity: (id: string) =>
    request<SuccessResponse>(`/api/activities/${id}`, { method: "DELETE" }),

  toggleActivity: (id: string, data?: ToggleActivityRequest) =>
    request<ActivityResponse>(`/api/activities/${id}/toggle`, {
      method: "PATCH",
      body: JSON.stringify(data || {}),
    }),

  rateActivity: (id: string, rating: number) =>
    request<ActivityResponse>(`/api/activities/${id}/rating`, {
      method: "PATCH",
      body: JSON.stringify({ rating }),
    }),

  setActivityCategories: (id: string, categories: string[]) =>
    request<ActivityResponse>(`/api/activities/${id}/categories`, {
      method: "PUT",
      body: JSON.stringify({ categories }),
    }),

  addAttachment: (id: string, data: { dataUrl: string; name?: string | null }) =>
    request<ActivityResponse>(`/api/activities/${id}/attachments`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteAttachment: (id: string, attachmentId: string) =>
    request<ActivityResponse>(`/api/activities/${id}/attachments/${attachmentId}`, {
      method: "DELETE",
    }),

  parseActivity: (text: string) =>
    request<ParseActivityResponse>("/api/activities/parse", {
      method: "POST",
      body: JSON.stringify({ text }),
    }),

  getCategories: () =>
    request<CategoriesResponse>("/api/categories"),

  createCategory: (data: CreateCategoryRequest) =>
    request<CategoryResponse>("/api/categories", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteCategory: (id: string) =>
    request<SuccessResponse>(`/api/categories/${id}`, { method: "DELETE" }),

  getSuggestions: () =>
    request<SuggestionsResponse>("/api/suggestions"),

  markSuggestionsViewed: () =>
    request<SuccessResponse>("/api/suggestions/viewed", { method: "POST" }),

  acceptSuggestion: (id: string, createdBy?: string) =>
    request<ActivityResponse>(`/api/suggestions/${id}/accept`, {
      method: "POST",
      body: JSON.stringify({ createdBy }),
    }),

  dismissSuggestion: (id: string) =>
    request<SuccessResponse>(`/api/suggestions/${id}/dismiss`, { method: "POST" }),

  generateSuggestions: () =>
    request<{ success: boolean; count: number }>("/api/suggestions/generate", { method: "POST" }),
};

export type { Activity };

