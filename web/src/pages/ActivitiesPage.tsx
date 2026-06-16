import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import type { Activity } from "@shared-tasks/shared";
import { useActivities } from "../hooks/useActivities";
import { useCategories } from "../hooks/useCategories";
import ActivityCard from "../components/ActivityCard";
import ActivityForm, { type ActivityFormData } from "../components/ActivityForm";
import RatingModal from "../components/RatingModal";
import { useCelebration } from "../components/Celebrations";
import { api } from "../api/client";

interface Props {
  displayName: string;
}

type SortKey = "date" | "title" | "bucket" | "rating" | "created";
type SortDir = "asc" | "desc";

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "date", label: "Date" },
  { key: "title", label: "Name" },
  { key: "bucket", label: "Bucket" },
  { key: "rating", label: "Rating" },
  { key: "created", label: "Recently added" },
];

/** Compares two values, always sorting null/undefined to the end. */
function compareNullable<T>(a: T | null, b: T | null, cmp: (x: T, y: T) => number): number {
  const aEmpty = a === null || a === undefined;
  const bEmpty = b === null || b === undefined;
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  return cmp(a as T, b as T);
}

function sortActivities(activities: Activity[], key: SortKey, dir: SortDir): Activity[] {
  const factor = dir === "asc" ? 1 : -1;
  const sorted = [...activities].sort((a, b) => {
    let result: number;
    switch (key) {
      case "title":
        result = a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
        break;
      case "bucket": {
        const firstBucket = (act: Activity) =>
          act.categories.length > 0
            ? [...act.categories].sort((x, y) => x.localeCompare(y))[0]
            : null;
        result = compareNullable(firstBucket(a), firstBucket(b), (x, y) =>
          x.localeCompare(y, undefined, { sensitivity: "base" })
        );
        break;
      }
      case "rating":
        result = compareNullable(a.rating, b.rating, (x, y) => x - y);
        break;
      case "created":
        result = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;
      case "date":
      default:
        result = compareNullable(
          a.date,
          b.date,
          (x, y) => new Date(x).getTime() - new Date(y).getTime()
        );
        break;
    }
    // Tie-breaker keeps ordering stable and predictable.
    if (result === 0) result = a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
    return result * factor;
  });
  return sorted;
}

export default function ActivitiesPage({ displayName }: Props) {
  const { activities, loading, error, refresh } = useActivities();
  const { categories, refresh: refreshCategories } = useCategories();
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [ratingActivity, setRatingActivity] = useState<Activity | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const celebrate = useCelebration();

  const handleCreateCategory = async (name: string) => {
    await api.createCategory({ name });
    refreshCategories();
  };

  const filtered = filter
    ? activities.filter((a) => a.categories.includes(filter))
    : activities;
  const activeActivities = sortActivities(
    filtered.filter((a) => !a.completed),
    sortKey,
    sortDir
  );
  const completedActivities = sortActivities(
    filtered.filter((a) => a.completed),
    sortKey,
    sortDir
  );

  const handleAdd = async (data: ActivityFormData) => {
    await api.createActivity({ ...data, createdBy: displayName });
    celebrate("add");
    refresh();
  };

  const handleToggle = async (id: string) => {
    const activity = activities.find((a) => a.id === id);
    const justCompleted = activity && !activity.completed;
    if (justCompleted) celebrate("complete");
    const updated = await api.toggleActivity(id, { completedBy: displayName });
    if (justCompleted) setRatingActivity(updated.activity);
    refresh();
  };

  const handleDelete = async (id: string) => {
    await api.deleteActivity(id);
    refresh();
  };

  const handleEdit = async (data: ActivityFormData) => {
    if (!editingActivity) return;
    const { attachments, ...rest } = data;
    await api.updateActivity(editingActivity.id, rest);
    if (attachments?.length) {
      for (const att of attachments) {
        await api.addAttachment(editingActivity.id, att);
      }
    }
    setEditingActivity(null);
    refresh();
  };

  const handleRate = async (id: string, rating: number) => {
    try {
      await api.rateActivity(id, rating);
      refresh();
    } catch (e) {
      alert(`Couldn't save rating: ${e instanceof Error ? e.message : "unknown error"}`);
    }
  };

  const handleModalRate = async (id: string, rating: number) => {
    setRatingActivity(null);
    try {
      await api.rateActivity(id, rating);
      refresh();
    } catch (e) {
      alert(`Couldn't save rating: ${e instanceof Error ? e.message : "unknown error"}`);
    }
  };

  const handleSetCategories = async (id: string, cats: string[]) => {
    await api.setActivityCategories(id, cats);
    refresh();
  };

  const handleAddAttachment = async (id: string, data: { dataUrl: string; name?: string | null }) => {
    await api.addAttachment(id, data);
    refresh();
  };

  const handleDeleteAttachment = async (id: string, attachmentId: string) => {
    await api.deleteAttachment(id, attachmentId);
    refresh();
  };

  const renderActivity = (activity: Activity) =>
    editingActivity?.id === activity.id ? (
      <ActivityForm
        key={activity.id}
        initialData={{
          title: activity.title,
          notes: activity.notes || "",
          date: activity.date ? activity.date.slice(0, 10) : "",
          location: activity.location || "",
          latitude: activity.latitude ?? null,
          longitude: activity.longitude ?? null,
          windowStart: activity.windowStart ? activity.windowStart.slice(0, 10) : "",
          windowEnd: activity.windowEnd ? activity.windowEnd.slice(0, 10) : "",
          categories: activity.categories,
        }}
        onSubmit={handleEdit}
        onCancel={() => setEditingActivity(null)}
        categories={categories}
        onCreateCategory={handleCreateCategory}
      />
    ) : (
      <ActivityCard
        key={activity.id}
        activity={activity}
        onToggle={handleToggle}
        onDelete={handleDelete}
        onEdit={setEditingActivity}
        onRate={handleRate}
        onSetCategories={handleSetCategories}
        onAddAttachment={handleAddAttachment}
        onDeleteAttachment={handleDeleteAttachment}
        categories={categories}
        onCreateCategory={handleCreateCategory}
      />
    );

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
            <div className="h-3 bg-gray-100 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-red-600 mb-2">{error}</p>
        <button onClick={refresh} className="text-sm text-primary font-medium hover:underline">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ActivityForm
        onSubmit={handleAdd}
        categories={categories}
        onCreateCategory={handleCreateCategory}
      />

      {categories.length > 0 && activities.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setFilter(null)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
              filter === null ? "bg-primary text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilter(cat.name)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
                filter === cat.name ? "bg-primary text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {activities.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-gray-400 mr-0.5">Sort</span>
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setSortKey(opt.key)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
                sortKey === opt.key ? "bg-primary text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
          <button
            onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
            className="px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200 transition flex items-center gap-1"
            title={sortDir === "asc" ? "Ascending" : "Descending"}
          >
            {sortDir === "asc" ? "↑ Asc" : "↓ Desc"}
          </button>
        </div>
      )}

      {activities.length === 0 && (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-8 text-center">
          <p className="text-gray-500 font-medium">No activities yet</p>
          <p className="text-sm text-gray-400 mt-1">Add your first activity above!</p>
        </div>
      )}

      {activeActivities.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Active · {activeActivities.length}
          </h2>
          <AnimatePresence mode="popLayout">
            {activeActivities.map(renderActivity)}
          </AnimatePresence>
        </div>
      )}

      {completedActivities.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Completed · {completedActivities.length}
          </h2>
          <AnimatePresence mode="popLayout">
            {completedActivities.map(renderActivity)}
          </AnimatePresence>
        </div>
      )}

      <RatingModal
        activity={ratingActivity}
        onSubmit={handleModalRate}
        onClose={() => setRatingActivity(null)}
      />
    </div>
  );
}
