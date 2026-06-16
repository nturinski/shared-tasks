import { useState } from "react";
import { motion } from "framer-motion";

interface Props {
  onSubmit: (name: string) => void;
}

export default function NamePrompt({ onSubmit }: Props) {
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) onSubmit(name.trim());
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 w-full max-w-sm"
      >
        <h2 className="text-xl font-bold text-gray-900 mb-2">What's your name?</h2>
        <p className="text-gray-500 text-sm mb-4">This will show up when you add or complete activities.</p>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your display name"
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition mb-3"
            autoFocus
          />
          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full py-2.5 rounded-xl bg-primary text-white font-semibold hover:bg-primary-600 transition disabled:opacity-50"
          >
            Continue
          </button>
        </form>
      </motion.div>
    </div>
  );
}
