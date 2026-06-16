export interface Activity {
  id: string;
  title: string;
  notes: string | null;
  date: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  completed: boolean;
  completedBy: string | null;
  completedAt: string | null;
  deletedAt: string | null;
}

export interface AppSettings {
  id: string;
  calendarFeedToken: string;
}
