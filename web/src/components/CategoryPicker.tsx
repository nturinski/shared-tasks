import { useState } from "react";
import type { Category } from "@shared-tasks/shared";

interface Props {
  available: Category[];
  selected: string[];
  onChange: (categories: string[]) => void;
  onCreateCategory?: (name: string) => Promise<void>;
}

export default function CategoryPicker({ available, selected, onChange, onCreateCategory }: Props) {
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);

  const toggle = (name: string) => {
    if (selected.includes(name)) {
      onChange(selected.filter((c) => c !== name));
    } else {
      onChange([...selected, name]);
    }
  };

  const handleAdd = async () => {
    const name = newName.trim();
    if (!name) return;
    if (onCreateCategory && !available.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      await onCreateCategory(name);
    }
    if (!selected.includes(name)) onChange([...selected, name]);
    setNewName("");
    setAdding(false);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {available.map((cat) => {
          const isSelected = selected.includes(cat.name);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => toggle(cat.name)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
                isSelected
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {cat.name}
            </button>
          );
        })}
        {/* Selected categories not yet in the available list (e.g. AI-proposed) */}
        {selected
          .filter((name) => !available.some((c) => c.name === name))
          .map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => toggle(name)}
              className="px-2.5 py-1 rounded-full text-xs font-medium bg-primary text-white"
            >
              {name}
            </button>
          ))}
        {onCreateCategory && !adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="px-2.5 py-1 rounded-full text-xs font-medium border border-dashed border-gray-300 text-gray-500 hover:border-primary hover:text-primary transition"
          >
            + New bucket
          </button>
        )}
      </div>
      {adding && (
        <div className="flex gap-2">
          <input
            type="text"
            value={newName}
            autoFocus
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); handleAdd(); }
              if (e.key === "Escape") { setAdding(false); setNewName(""); }
            }}
            placeholder="Bucket name"
            className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-sm"
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!newName.trim()}
            className="px-3 py-1.5 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-600 transition disabled:opacity-50"
          >
            Add
          </button>
        </div>
      )}
    </div>
  );
}
