import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Activity } from "@shared-tasks/shared";
import StarRating from "./StarRating";

interface Props {
  activity: Activity | null;
  onSubmit: (id: string, rating: number) => void;
  onClose: () => void;
}

export default function RatingModal({ activity, onSubmit, onClose }: Props) {
  const [rating, setRating] = useState(0);

  const handleSubmit = () => {
    if (activity && rating > 0) onSubmit(activity.id, rating);
    setRating(0);
  };

  const handleClose = () => {
    setRating(0);
    onClose();
  };

  return (
    <AnimatePresence>
      {activity && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 10 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 text-center"
          >
            <div className="text-3xl mb-2">🎉</div>
            <h2 className="font-bold text-gray-900 text-lg">Nice work!</h2>
            <p className="text-sm text-gray-500 mt-1">
              How was <span className="font-medium text-gray-700">{activity.title}</span>?
            </p>

            <div className="flex justify-center my-5">
              <StarRating value={rating || null} onRate={setRating} size="md" />
            </div>

            <div className="flex gap-2 justify-center">
              <button
                onClick={handleClose}
                className="px-4 py-2 rounded-lg text-sm text-gray-500 hover:bg-gray-100 transition"
              >
                Skip
              </button>
              <button
                onClick={handleSubmit}
                disabled={rating === 0}
                className="px-5 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-600 transition disabled:opacity-50"
              >
                Save rating
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
