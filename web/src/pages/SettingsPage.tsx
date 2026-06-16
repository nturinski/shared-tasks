import { useState } from "react";
import { motion } from "framer-motion";
import { api } from "../api/client";
import { useCategories } from "../hooks/useCategories";

interface Props {
  displayName: string;
  onNameChange: (name: string) => void;
  onLogout: () => void;
}

export default function SettingsPage({ displayName, onNameChange, onLogout }: Props) {
  const [name, setName] = useState(displayName);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const { categories, refresh: refreshCategories } = useCategories();
  const [newBucket, setNewBucket] = useState("");

  const feedUrl = `${window.location.origin}/api/calendar.ics?token=${
    localStorage.getItem("calendarToken") || "your-token-here"
  }`;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onNameChange(name.trim());
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  };

  const handleAddBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newBucket.trim();
    if (!trimmed) return;
    await api.createCategory({ name: trimmed });
    setNewBucket("");
    refreshCategories();
  };

  const handleDeleteBucket = async (id: string) => {
    await api.deleteCategory(id);
    refreshCategories();
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(feedUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLogout = async () => {
    await api.logout();
    onLogout();
  };

  return (
    <div className="space-y-6 max-w-md">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl border border-gray-200 p-5"
      >
        <h2 className="font-semibold text-gray-900 mb-3">Display Name</h2>
        <form onSubmit={handleSaveName} className="flex gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm"
          />
          <button
            type="submit"
            disabled={!name.trim() || name.trim() === displayName}
            className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-600 transition disabled:opacity-50"
          >
            {saved ? "Saved!" : "Save"}
          </button>
        </form>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-white rounded-xl border border-gray-200 p-5"
      >
        <h2 className="font-semibold text-gray-900 mb-1">Buckets</h2>
        <p className="text-sm text-gray-500 mb-3">Organize activities into categories. Activities can belong to multiple buckets.</p>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {categories.map((cat) => (
            <span
              key={cat.id}
              className="group inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-medium"
            >
              {cat.name}
              <button
                onClick={() => handleDeleteBucket(cat.id)}
                className="text-indigo-400 hover:text-red-500 transition"
                aria-label={`Delete ${cat.name}`}
              >
                ×
              </button>
            </span>
          ))}
          {categories.length === 0 && (
            <span className="text-sm text-gray-400">No buckets yet</span>
          )}
        </div>
        <form onSubmit={handleAddBucket} className="flex gap-2">
          <input
            type="text"
            value={newBucket}
            onChange={(e) => setNewBucket(e.target.value)}
            placeholder="New bucket name"
            className="flex-1 px-3 py-2 rounded-lg border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm"
          />
          <button
            type="submit"
            disabled={!newBucket.trim()}
            className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-600 transition disabled:opacity-50"
          >
            Add
          </button>
        </form>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-white rounded-xl border border-gray-200 p-5"
      >
        <h2 className="font-semibold text-gray-900 mb-1">Calendar Sync</h2>
        <p className="text-sm text-gray-500 mb-3">Subscribe to this URL in your calendar app</p>
        <div className="flex gap-2 mb-3">
          <input
            type="text"
            readOnly
            value={feedUrl}
            className="flex-1 px-3 py-2 rounded-lg border border-gray-200 bg-gray-50 text-sm text-gray-600 font-mono truncate"
          />
          <button
            onClick={handleCopy}
            className="px-3 py-2 rounded-lg border border-gray-200 text-sm font-medium hover:bg-gray-50 transition"
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <div className="text-xs text-gray-400 space-y-1">
          <p><strong>Apple Calendar:</strong> File → New Calendar Subscription → paste the URL</p>
          <p><strong>Google Calendar:</strong> Other calendars (+) → From URL → paste the URL</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-xl border border-gray-200 p-5"
      >
        <h2 className="font-semibold text-gray-900 mb-3">Session</h2>
        <button
          onClick={handleLogout}
          className="px-4 py-2 rounded-lg border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 transition"
        >
          Logout
        </button>
      </motion.div>
    </div>
  );
}
