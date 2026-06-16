export interface Activity {
  id: string;
  title: string;
  notes: string | null;
  date: string | null;
  location: string | null;
  rating: number | null;
  windowStart: string | null;
  windowEnd: string | null;
  categories: string[];
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  completed: boolean;
  completedBy: string | null;
  completedAt: string | null;
  deletedAt: string | null;
}

export interface Category {
  id: string;
  name: string;
  isOutdoor: boolean;
}

export type SuggestionStatus = "pending" | "accepted" | "dismissed";

export interface Suggestion {
  id: string;
  title: string;
  notes: string | null;
  location: string | null;
  suggestedDate: string | null;
  windowStart: string | null;
  windowEnd: string | null;
  reason: string;
  categories: string[];
  status: SuggestionStatus;
  viewedAt: string | null;
  createdAt: string;
}

export interface AppSettings {
  id: string;
  calendarFeedToken: string;
}
