import { useState, useEffect, useCallback } from "react";
import type { Suggestion } from "@shared-tasks/shared";
import { api } from "../api/client";

export function useSuggestions() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [unviewedCount, setUnviewedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getSuggestions();
      setSuggestions(data.suggestions);
      setUnviewedCount(data.unviewedCount);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load suggestions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { suggestions, unviewedCount, loading, error, refresh, setUnviewedCount };
}

/**
 * Lightweight poll for the unviewed-suggestion badge count, used app-wide in
 * the nav without loading the full suggestion list. Refreshes on mount and
 * every few minutes.
 */
export function useUnviewedSuggestions() {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const data = await api.getSuggestions();
      setCount(data.unviewedCount);
    } catch {
      // Non-fatal: leave the badge as-is on error.
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [refresh]);

  return { count, refresh };
}
