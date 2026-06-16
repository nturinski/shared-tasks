import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Category } from "@shared-tasks/shared";
import { api } from "../api/client";
import { fileToCompressedDataUrl } from "../utils/image";
import CategoryPicker from "./CategoryPicker";
import LocationAutocomplete from "./LocationAutocomplete";

export interface ActivityFormData {
  title: string;
  notes?: string;
  date?: string;
  location?: string;
  latitude?: number | null;
  longitude?: number | null;
  windowStart?: string;
  windowEnd?: string;
  categories?: string[];
  attachments?: { dataUrl: string; name?: string | null }[];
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
  const [latitude, setLatitude] = useState<number | null>(initialData?.latitude ?? null);
  const [longitude, setLongitude] = useState<number | null>(initialData?.longitude ?? null);
  const [windowStart, setWindowStart] = useState(initialData?.windowStart || "");
  const [windowEnd, setWindowEnd] = useState(initialData?.windowEnd || "");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialData?.categories || []);
  const [stagedPhotos, setStagedPhotos] = useState<{ dataUrl: string; name?: string | null }[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(!!initialData);
  const [parsing, setParsing] = useState(false);

  const reset = () => {
    setTitle("");
    setNotes("");
    setDate("");
    setLocation("");
    setLatitude(null);
    setLongitude(null);
    setWindowStart("");
    setWindowEnd("");
    setSelectedCategories([]);
    setStagedPhotos([]);
    setPhotoError(null);
    setExpanded(false);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // allow re-selecting the same file
    if (files.length === 0) return;
    setPhotoError(null);
    for (const file of files) {
      try {
        const dataUrl = await fileToCompressedDataUrl(file);
        setStagedPhotos((prev) => [...prev, { dataUrl, name: file.name }]);
      } catch {
        setPhotoError("Couldn't process that image. Try a different photo.");
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      notes: notes.trim() || undefined,
      date: date || undefined,
      location: location.trim() || undefined,
      latitude: location.trim() ? latitude ?? undefined : undefined,
      longitude: location.trim() ? longitude ?? undefined : undefined,
      windowStart: windowStart || undefined,
      windowEnd: windowEnd || undefined,
      categories: selectedCategories.length ? selectedCategories : undefined,
      attachments: stagedPhotos.length ? stagedPhotos : undefined,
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
              <LocationAutocomplete
                value={location}
                onChange={(v) => {
                  setLocation(v);
                  // Manual edits invalidate any previously selected coords;
                  // the server will re-geocode the typed text.
                  setLatitude(null);
                  setLongitude(null);
                }}
                onSelect={(p) => {
                  setLocation(p.location);
                  setLatitude(p.latitude);
                  setLongitude(p.longitude);
                }}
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
              <div>
                <p className="text-xs text-gray-500 mb-1.5">Photos</p>
                {stagedPhotos.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {stagedPhotos.map((photo, i) => (
                      <div key={i} className="relative group">
                        <img
                          src={photo.dataUrl}
                          alt={photo.name ?? "Attachment"}
                          className="w-16 h-16 object-cover rounded-lg border border-gray-200"
                        />
                        <button
                          type="button"
                          onClick={() => setStagedPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gray-900/80 text-white text-xs flex items-center justify-center hover:bg-red-500 transition"
                          aria-label="Remove photo"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-gray-300 text-gray-500 text-sm cursor-pointer hover:border-primary hover:text-primary transition">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Add photos
                  <input type="file" accept="image/*" multiple onChange={handlePhotoSelect} className="hidden" />
                </label>
                {photoError && <p className="text-xs text-red-500 mt-1">{photoError}</p>}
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
