import type {
  Activity,
  LoginResponse,
  ActivitiesResponse,
  ActivityResponse,
  SuccessResponse,
  CreateActivityRequest,
  UpdateActivityRequest,
  ToggleActivityRequest,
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
};
