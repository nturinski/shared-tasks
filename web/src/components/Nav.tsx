import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";

interface NavProps {
  displayName: string;
  suggestionCount?: number;
}

export default function Nav({ displayName, suggestionCount = 0 }: NavProps) {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-sm"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            ST
          </motion.div>
          <span className="font-bold text-gray-900">Shared Tasks</span>
        </div>
        <nav className="flex items-center gap-1">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? "bg-primary/10 text-primary" : "text-gray-500 hover:text-gray-900"
              }`
            }
          >
            Activities
          </NavLink>
          <NavLink
            to="/suggestions"
            className={({ isActive }) =>
              `relative px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? "bg-primary/10 text-primary" : "text-gray-500 hover:text-gray-900"
              }`
            }
          >
            Suggestions
            {suggestionCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {suggestionCount > 9 ? "9+" : suggestionCount}
              </span>
            )}
          </NavLink>
          <NavLink
            to="/calendar"
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? "bg-primary/10 text-primary" : "text-gray-500 hover:text-gray-900"
              }`
            }
          >
            Calendar
          </NavLink>
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isActive ? "bg-primary/10 text-primary" : "text-gray-500 hover:text-gray-900"
              }`
            }
          >
            Settings
          </NavLink>
        </nav>
        <span className="text-sm text-gray-500 hidden sm:block">{displayName}</span>
      </div>
    </header>
  );
}
