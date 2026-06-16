import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSuggestions } from "../hooks/useSuggestions";
import { useCelebration } from "../components/Celebrations";
import { api } from "../api/client";

interface Props {
  displayName: string;
  onBadgeClear?: () => void;
}

function formatWindow(start: string | null, end: string | null): string | null {
  if (!start && !end) return null;
  const fmt = (s: string) => new Date(s).toLocaleDateString();
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  if (end) return `by ${fmt(end)}`;
  return `from ${fmt(start!)}`;
}

export default function SuggestionsPage({ displayName, onBadgeClear }: Props) {
  const { suggestions, loading, error, refresh } = useSuggestions();
  const celebrate = useCelebration();

  // Mark suggestions as viewed when the page opens so the nav badge clears.
  useEffect(() => {
    api
      .markSuggestionsViewed()
      .then(() => onBadgeClear?.())
      .catch(() => {});
  }, [onBadgeClear]);

  const handleAccept = async (id: string) => {
    await api.acceptSuggestion(id, displayName);
    celebrate("add");
    refresh();
  };

  const handleDismiss = async (id: string) => {
    await api.dismissSuggestion(id);
    refresh();
  };

  const handleGenerate = async () => {
    await api.generateSuggestions();
    refresh();
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900">Suggestions for you</h1>
          <p className="text-sm text-gray-500">Ideas based on your past activities and ratings.</p>
        </div>
        <button
          onClick={handleGenerate}
          className="px-3 py-1.5 rounded-lg border border-primary/30 text-primary text-sm font-medium hover:bg-primary/5 transition"
        >
          Refresh ideas
        </button>
      </div>

      {suggestions.length === 0 && (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-8 text-center">
          <p className="text-gray-500 font-medium">No suggestions right now</p>
          <p className="text-sm text-gray-400 mt-1">
            New ideas arrive daily once you have a few rated activities. Tap “Refresh ideas” to generate some now.
          </p>
        </div>
      )}

      <AnimatePresence mode="popLayout">
        {suggestions.map((s) => {
          const windowLabel = formatWindow(s.windowStart, s.windowEnd);
          return (
            <motion.div
              key={s.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900">{s.title}</h3>
                  {s.notes && <p className="text-sm text-gray-500 mt-0.5">{s.notes}</p>}
                  {s.location && (
                    <p className="text-sm text-gray-500 mt-0.5">📍 {s.location}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    {s.categories.map((c) => (
                      <span key={c} className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-medium">
                        {c}
                      </span>
                    ))}
                    {s.suggestedDate && (
                      <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
                        {new Date(s.suggestedDate).toLocaleDateString()}
                      </span>
                    )}
                    {windowLabel && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-medium">
                        ⏳ {windowLabel}
                      </span>
                    )}
                  </div>
                  {s.reason && (
                    <p className="text-xs text-gray-400 mt-2 italic">{s.reason}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2 justify-end mt-3">
                <button
                  onClick={() => handleDismiss(s.id)}
                  className="px-3 py-1.5 rounded-lg text-sm text-gray-500 hover:bg-gray-100 transition"
                >
                  Dismiss
                </button>
                <button
                  onClick={() => handleAccept(s.id)}
                  className="px-4 py-1.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-600 transition"
                >
                  Add to list
                </button>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
