import { useState } from "react";
import { motion } from "framer-motion";
import type { Activity, Category } from "@shared-tasks/shared";
import { STARTING_LOCATION } from "@shared-tasks/shared";
import { fileToCompressedDataUrl } from "../utils/image";
import StarRating from "./StarRating";
import CategoryPicker from "./CategoryPicker";

interface Props {
  activity: Activity;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit: (activity: Activity) => void;
  onRate?: (id: string, rating: number) => void;
  onSetCategories?: (id: string, categories: string[]) => void;
  onAddAttachment?: (id: string, data: { dataUrl: string; name?: string | null }) => Promise<void> | void;
  onDeleteAttachment?: (id: string, attachmentId: string) => Promise<void> | void;
  categories?: Category[];
  onCreateCategory?: (name: string) => Promise<void>;
}

function isPast(dateStr: string | null): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return !Number.isNaN(d.getTime()) && d.getTime() < Date.now();
}

function formatWindow(start: string | null, end: string | null): string | null {
  if (!start && !end) return null;
  const fmt = (s: string) => new Date(s).toLocaleDateString();
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  if (end) return `by ${fmt(end)}`;
  return `from ${fmt(start!)}`;
}

/**
 * Builds a Google Maps URL for an activity's location. Prefers exact
 * coordinates (from geocoding) and falls back to a text search on the location.
 */
function mapUrl(activity: Activity): string {
  const query =
    activity.latitude != null && activity.longitude != null
      ? `${activity.latitude},${activity.longitude}`
      : activity.location ?? "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export default function ActivityCard({
  activity,
  onToggle,
  onDelete,
  onEdit,
  onRate,
  onSetCategories,
  onAddAttachment,
  onDeleteAttachment,
  categories = [],
  onCreateCategory,
}: Props) {
  const [editingBuckets, setEditingBuckets] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<{ dataUrl: string; name: string | null } | null>(null);
  const ratable = onRate && (activity.completed || isPast(activity.date));
  const windowLabel = formatWindow(activity.windowStart, activity.windowEnd);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0 || !onAddAttachment) return;
    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      for (const file of files) {
        const dataUrl = await fileToCompressedDataUrl(file);
        await onAddAttachment(activity.id, { dataUrl, name: file.name });
      }
    } catch {
      setPhotoError("Couldn't add that photo. Try again.");
    } finally {
      setUploadingPhoto(false);
    }
  };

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
          {activity.location && (
            <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-1">
              <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <a
                href={mapUrl(activity)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="truncate hover:text-primary hover:underline"
                title="Open in Google Maps"
              >
                {activity.location}
              </a>
              {activity.distanceMiles != null && (
                <span
                  className="flex-shrink-0 text-gray-400"
                  title={`${activity.distanceMiles} miles from ${STARTING_LOCATION.name}`}
                >
                  · {activity.distanceMiles.toLocaleString()} mi away
                </span>
              )}
            </p>
          )}

          {(activity.categories.length > 0 || onSetCategories) && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              {activity.categories.map((cat) => (
                <span
                  key={cat}
                  className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-medium"
                >
                  {cat}
                </span>
              ))}
              {onSetCategories && (
                <button
                  onClick={() => setEditingBuckets((v) => !v)}
                  className="px-2 py-0.5 rounded-full border border-dashed border-gray-300 text-gray-400 text-xs hover:border-primary hover:text-primary transition"
                >
                  {editingBuckets ? "Done" : "Edit buckets"}
                </button>
              )}
            </div>
          )}
          {editingBuckets && onSetCategories && (
            <div className="mt-2">
              <CategoryPicker
                available={categories}
                selected={activity.categories}
                onChange={(next) => onSetCategories(activity.id, next)}
                onCreateCategory={onCreateCategory}
              />
            </div>
          )}

          {(activity.attachments.length > 0 || onAddAttachment) && (
            <div className="mt-2">
              {activity.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-1.5">
                  {activity.attachments.map((att) => (
                    <div key={att.id} className="relative group">
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto({ dataUrl: att.dataUrl, name: att.name })}
                        className="block"
                      >
                        <img
                          src={att.dataUrl}
                          alt={att.name ?? "Attachment"}
                          className="w-16 h-16 object-cover rounded-lg border border-gray-200 hover:opacity-90 transition cursor-pointer"
                        />
                      </button>
                      {onDeleteAttachment && (
                        <button
                          onClick={() => onDeleteAttachment(activity.id, att.id)}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gray-900/80 text-white text-xs flex items-center justify-center hover:bg-red-500 transition opacity-0 group-hover:opacity-100"
                          aria-label="Remove photo"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {onAddAttachment && (
                <label
                  className={`inline-flex items-center gap-1 text-xs text-gray-400 cursor-pointer hover:text-primary transition ${
                    uploadingPhoto ? "opacity-50 pointer-events-none" : ""
                  }`}
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  {uploadingPhoto ? "Adding…" : "Add photo"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoSelect}
                    className="hidden"
                    disabled={uploadingPhoto}
                  />
                </label>
              )}
              {photoError && <p className="text-xs text-red-500 mt-1">{photoError}</p>}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-gray-400">
            {activity.date && (
              <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                {new Date(activity.date).toLocaleDateString()}
              </span>
            )}
            {windowLabel && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-medium">
                ⏳ {windowLabel}
              </span>
            )}
            {activity.createdBy && <span>by {activity.createdBy}</span>}
            {activity.completed && activity.completedBy && (
              <span className="text-green-600">✓ {activity.completedBy}</span>
            )}
          </div>

          {ratable && (
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-gray-400">Rate it:</span>
              <StarRating value={activity.rating} onRate={(r) => onRate!(activity.id, r)} />
            </div>
          )}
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

      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/10 text-white text-xl flex items-center justify-center hover:bg-white/20 transition"
            aria-label="Close"
          >
            ×
          </button>
          <img
            src={lightboxPhoto.dataUrl}
            alt={lightboxPhoto.name ?? "Attachment"}
            className="max-w-full max-h-full object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </motion.div>
  );
}
