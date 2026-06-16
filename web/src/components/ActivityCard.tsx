import { motion } from "framer-motion";
import type { Activity } from "@shared-tasks/shared";

interface Props {
  activity: Activity;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (activity: Activity) => void;
}

export default function ActivityCard({ activity, onToggle, onDelete, onEdit }: Props) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={`bg-white rounded-xl border p-4 transition-all ${
        activity.completed ? "border-green-200 bg-green-50/50" : "border-gray-200 hover:shadow-md"
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          onClick={() => onToggle(activity.id)}
          className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-all ${
            activity.completed
              ? "bg-green-500 border-green-500 text-white"
              : "border-gray-300 hover:border-primary"
          }`}
        >
          {activity.completed && (
            <motion.svg
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="w-3 h-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </motion.svg>
          )}
        </button>
        <div className="flex-1 min-w-0">
          <h3 className={`font-medium ${activity.completed ? "line-through text-gray-400" : "text-gray-900"}`}>
            {activity.title}
          </h3>
          {activity.notes && (
            <p className="text-sm text-gray-500 mt-0.5 truncate">{activity.notes}</p>
          )}
          <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
            {activity.date && (
              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                {new Date(activity.date).toLocaleDateString()}
              </span>
            )}
            {activity.createdBy && <span>by {activity.createdBy}</span>}
            {activity.completed && activity.completedBy && (
              <span className="text-green-600">✓ {activity.completedBy}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onEdit(activity)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-primary hover:bg-primary/10 transition"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={() => { if (confirm("Delete this activity?")) onDelete(activity.id); }}
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
