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

export default function ActivitiesPage({ displayName }: Props) {
  const { activities, loading, error, refresh } = useActivities();
  const { categories, refresh: refreshCategories } = useCategories();
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [ratingActivity, setRatingActivity] = useState<Activity | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const celebrate = useCelebration();

  const handleCreateCategory = async (name: string) => {
    await api.createCategory({ name });
    refreshCategories();
  };

  const filtered = filter
    ? activities.filter((a) => a.categories.includes(filter))
    : activities;
  const activeActivities = filtered.filter((a) => !a.completed);
  const completedActivities = filtered.filter((a) => a.completed);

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
    await api.updateActivity(editingActivity.id, data);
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

  const renderActivity = (activity: Activity) =>
    editingActivity?.id === activity.id ? (
      <ActivityForm
        key={activity.id}
        initialData={{
          title: activity.title,
          notes: activity.notes || "",
          date: activity.date ? activity.date.slice(0, 10) : "",
          location: activity.location || "",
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
