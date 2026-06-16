import type { Activity } from "@shared-tasks/shared";

export interface IDatabaseService {
  getActivities(): Promise<Activity[]>;
  getActivity(id: string): Promise<Activity | null>;
  createActivity(data: {
    title: string;
    notes?: string | null;
    date?: string | null;
    createdBy?: string | null;
  }): Promise<Activity>;
  updateActivity(id: string, data: {
    title?: string;
    notes?: string | null;
    date?: string | null;
  }): Promise<Activity | null>;
  deleteActivity(id: string): Promise<boolean>;
  toggleActivity(id: string, completedBy?: string | null): Promise<Activity | null>;
  getCalendarFeedToken(): Promise<string>;
  getDatedActivities(): Promise<Activity[]>;
}
