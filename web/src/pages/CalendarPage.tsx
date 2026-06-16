import { useState } from "react";
import { useActivities } from "../hooks/useActivities";
import CalendarView from "../components/CalendarView";
import type { Activity } from "@shared-tasks/shared";
import { motion, AnimatePresence } from "framer-motion";

export default function CalendarPage() {
  const { activities, loading, error } = useActivities();
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse">
        <div className="h-[500px] bg-gray-100 rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  const datedActivities = activities.filter((a) => a.date);

  if (datedActivities.length === 0) {
    return (
      <div className="bg-white border border-dashed border-gray-300 rounded-xl p-8 text-center">
        <p className="text-gray-500 font-medium">No dated activities yet</p>
        <p className="text-sm text-gray-400 mt-1">Add a date to an activity to see it here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <CalendarView activities={activities} onSelectEvent={setSelectedActivity} />

      <AnimatePresence>
        {selectedActivity && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="bg-white rounded-xl border border-gray-200 p-4"
          >
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold text-gray-900">{selectedActivity.title}</h3>
                {selectedActivity.notes && (
                  <p className="text-sm text-gray-500 mt-1">{selectedActivity.notes}</p>
                )}
                <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                    {new Date(selectedActivity.date!).toLocaleDateString()}
                  </span>
                  {selectedActivity.createdBy && <span>by {selectedActivity.createdBy}</span>}
                  {selectedActivity.completed && (
                    <span className="text-green-600">✓ Completed</span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setSelectedActivity(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
