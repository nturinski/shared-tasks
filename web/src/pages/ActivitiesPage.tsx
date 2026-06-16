import { useState } from "react";
import { AnimatePresence } from "framer-motion";
import type { Activity } from "@shared-tasks/shared";
import { useActivities } from "../hooks/useActivities";
import ActivityCard from "../components/ActivityCard";
import ActivityForm from "../components/ActivityForm";
import { useCelebration } from "../components/Celebrations";
import { api } from "../api/client";

interface Props {
  displayName: string;
}

export default function ActivitiesPage({ displayName }: Props) {
  const { activities, loading, error, refresh } = useActivities();
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const celebrate = useCelebration();

  const activeActivities = activities.filter((a) => !a.completed);
  const completedActivities = activities.filter((a) => a.completed);

  const handleAdd = async (data: { title: string; notes?: string; date?: string }) => {
    await api.createActivity({ ...data, createdBy: displayName });
    celebrate("add");
    refresh();
  };

  const handleToggle = async (id: string) => {
    const activity = activities.find((a) => a.id === id);
    if (activity && !activity.completed) celebrate("complete");
    await api.toggleActivity(id, { completedBy: displayName });
    refresh();
  };

  const handleDelete = async (id: string) => {
    await api.deleteActivity(id);
    refresh();
  };

  const handleEdit = async (data: { title: string; notes?: string; date?: string }) => {
    if (!editingActivity) return;
    await api.updateActivity(editingActivity.id, data);
    setEditingActivity(null);
    refresh();
  };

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
      <ActivityForm onSubmit={handleAdd} />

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
            {activeActivities.map((activity) =>
              editingActivity?.id === activity.id ? (
                <ActivityForm
                  key={activity.id}
                  initialData={{ title: activity.title, notes: activity.notes || "", date: activity.date || "" }}
                  onSubmit={handleEdit}
                  onCancel={() => setEditingActivity(null)}
                />
              ) : (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                  onEdit={setEditingActivity}
                />
              )
            )}
          </AnimatePresence>
        </div>
      )}

      {completedActivities.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">
            Completed · {completedActivities.length}
          </h2>
          <AnimatePresence mode="popLayout">
            {completedActivities.map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                onToggle={handleToggle}
                onDelete={handleDelete}
                onEdit={setEditingActivity}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
