import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Category } from "@shared-tasks/shared";
import { api } from "../api/client";
import CategoryPicker from "./CategoryPicker";

export interface ActivityFormData {
  title: string;
  notes?: string;
  date?: string;
  location?: string;
  windowStart?: string;
  windowEnd?: string;
  categories?: string[];
}

interface Props {
  onSubmit: (data: ActivityFormData) => void;
  initialData?: ActivityFormData;
  onCancel?: () => void;
  categories?: Category[];
  onCreateCategory?: (name: string) => Promise<void>;
}

export default function ActivityForm({ onSubmit, initialData, onCancel, categories = [], onCreateCategory }: Props) {
  const [title, setTitle] = useState(initialData?.title || "");
  const [notes, setNotes] = useState(initialData?.notes || "");
  const [date, setDate] = useState(initialData?.date || "");
  const [location, setLocation] = useState(initialData?.location || "");
  const [windowStart, setWindowStart] = useState(initialData?.windowStart || "");
  const [windowEnd, setWindowEnd] = useState(initialData?.windowEnd || "");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialData?.categories || []);
  const [expanded, setExpanded] = useState(!!initialData);
  const [parsing, setParsing] = useState(false);

  const reset = () => {
    setTitle("");
    setNotes("");
    setDate("");
    setLocation("");
    setWindowStart("");
    setWindowEnd("");
    setSelectedCategories([]);
    setExpanded(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      notes: notes.trim() || undefined,
      date: date || undefined,
      location: location.trim() || undefined,
      windowStart: windowStart || undefined,
      windowEnd: windowEnd || undefined,
      categories: selectedCategories.length ? selectedCategories : undefined,
    });
    if (!initialData) reset();
  };

  const handleQuickAdd = async () => {
    if (!title.trim() || parsing) return;
    setParsing(true);
    try {
      const parsed = await api.parseActivity(title.trim());
      setTitle(parsed.title || title.trim());
      if (parsed.notes) setNotes(parsed.notes);
      if (parsed.date) setDate(parsed.date.slice(0, 10));
      if (parsed.location) setLocation(parsed.location);
      if (parsed.windowStart) setWindowStart(parsed.windowStart.slice(0, 10));
      if (parsed.windowEnd) setWindowEnd(parsed.windowEnd.slice(0, 10));
      if (parsed.categories?.length) setSelectedCategories(parsed.categories);
      setExpanded(true);
    } catch {
      // Parsing is best-effort; just expand the form for manual entry.
      setExpanded(true);
    } finally {
      setParsing(false);
    }
  };

  return (
    <motion.form
      layout
      onSubmit={handleSubmit}
      className="bg-white rounded-xl border border-gray-200 p-4"
    >
      <div className="flex gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onFocus={() => setExpanded(true)}
          placeholder="Add an activity, or describe it in plain language…"
          className="flex-1 px-3 py-2 rounded-lg border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm"
        />
        {!initialData && (
          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={!title.trim() || parsing}
            title="Auto-fill details with AI"
            className="px-3 py-2 rounded-lg border border-primary/30 text-primary text-sm font-medium hover:bg-primary/5 transition disabled:opacity-50"
          >
            {parsing ? "✨…" : "✨ Auto-fill"}
          </button>
        )}
        {!expanded && (
          <button
            type="submit"
            disabled={!title.trim()}
            className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-600 transition disabled:opacity-50"
          >
            Add
          </button>
        )}
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-3 space-y-3">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes (optional)"
                rows={2}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm resize-none"
              />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location (optional)"
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="text-xs text-gray-500 flex flex-col gap-1">
                  Date
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm"
                  />
                </label>
                <label className="text-xs text-gray-500 flex flex-col gap-1">
                  Window opens
                  <input
                    type="date"
                    value={windowStart}
                    onChange={(e) => setWindowStart(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm"
                  />
                </label>
                <label className="text-xs text-gray-500 flex flex-col gap-1">
                  Window closes
                  <input
                    type="date"
                    value={windowEnd}
                    onChange={(e) => setWindowEnd(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm"
                  />
                </label>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1.5">Buckets</p>
                <CategoryPicker
                  available={categories}
                  selected={selectedCategories}
                  onChange={setSelectedCategories}
                  onCreateCategory={onCreateCategory}
                />
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => { onCancel?.(); if (!initialData) reset(); }}
                  className="px-3 py-1.5 rounded-lg text-sm text-gray-500 hover:bg-gray-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!title.trim()}
                  className="px-4 py-1.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-600 transition disabled:opacity-50"
                >
                  {initialData ? "Save" : "Add Activity"}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.form>
  );
}
