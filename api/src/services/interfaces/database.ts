import type { Activity, Category, Suggestion, SuggestionStatus } from "@shared-tasks/shared";

export interface ActivityHistoryItem {
  title: string;
  notes: string | null;
  date: string | null;
  location: string | null;
  rating: number | null;
  categories: string[];
  completed: boolean;
}

export interface IDatabaseService {
  getActivities(): Promise<Activity[]>;
  getActivity(id: string): Promise<Activity | null>;
  createActivity(data: {
    title: string;
    notes?: string | null;
    date?: string | null;
    location?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    windowStart?: string | null;
    windowEnd?: string | null;
    categories?: string[];
    attachments?: { dataUrl: string; name?: string | null }[];
    createdBy?: string | null;
  }): Promise<Activity>;
  updateActivity(id: string, data: {
    title?: string;
    notes?: string | null;
    date?: string | null;
    location?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    windowStart?: string | null;
    windowEnd?: string | null;
  }): Promise<Activity | null>;
  deleteActivity(id: string): Promise<boolean>;
  toggleActivity(id: string, completedBy?: string | null): Promise<Activity | null>;
  rateActivity(id: string, rating: number): Promise<Activity | null>;
  setActivityCategories(id: string, categoryNames: string[]): Promise<Activity | null>;
  addAttachment(activityId: string, data: { dataUrl: string; name?: string | null }): Promise<Activity | null>;
  deleteAttachment(activityId: string, attachmentId: string): Promise<Activity | null>;
  getCalendarFeedToken(): Promise<string>;
  getDatedActivities(): Promise<Activity[]>;

  // Categories (buckets)
  getCategories(): Promise<Category[]>;
  createCategory(name: string, isOutdoor?: boolean): Promise<Category>;
  deleteCategory(id: string): Promise<boolean>;

  // AI suggestions
  getActivityHistoryForAI(): Promise<ActivityHistoryItem[]>;
  getSuggestions(status?: SuggestionStatus): Promise<Suggestion[]>;
  createSuggestion(data: {
    title: string;
    notes?: string | null;
    location?: string | null;
    suggestedDate?: string | null;
    windowStart?: string | null;
    windowEnd?: string | null;
    reason?: string;
    categories?: string[];
  }): Promise<Suggestion>;
  getSuggestion(id: string): Promise<Suggestion | null>;
  updateSuggestionStatus(id: string, status: SuggestionStatus): Promise<Suggestion | null>;
  clearPendingSuggestions(): Promise<void>;
  markSuggestionsViewed(): Promise<void>;
  countUnviewedPending(): Promise<number>;
}
