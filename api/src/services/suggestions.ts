import type { InvocationContext } from "@azure/functions";
import { getDatabase } from "./registry.js";
import { generateSuggestions, isAiEnabled, type HistoryEntry } from "./ai.js";
import { getWeatherHint } from "./weather.js";

/**
 * Generates a fresh batch of activity suggestions from history (weighted by
 * star ratings) and weather, replacing any existing pending suggestions.
 * Returns the number of suggestions created. Used by both the daily timer
 * trigger and the manual generate endpoint.
 */
export async function runSuggestionGeneration(context: InvocationContext): Promise<number> {
  if (!isAiEnabled()) {
    context.warn("Suggestion generation skipped: Azure OpenAI is not configured.");
    return 0;
  }

  const db = await getDatabase();
  const history = await db.getActivityHistoryForAI();
  const categories = await db.getCategories();
  const outdoorNames = new Set(categories.filter((c) => c.isOutdoor).map((c) => c.name));

  // Collect weather hints for distinct locations of past outdoor activities.
  const outdoorLocations = new Set<string>();
  for (const item of history) {
    if (item.location && item.categories.some((c) => outdoorNames.has(c))) {
      outdoorLocations.add(item.location);
    }
  }
  const weatherHints: string[] = [];
  for (const location of Array.from(outdoorLocations).slice(0, 3)) {
    const hint = await getWeatherHint(location);
    if (hint) weatherHints.push(hint);
  }

  const historyEntries: HistoryEntry[] = history.map((h) => ({
    title: h.title,
    date: h.date,
    location: h.location,
    rating: h.rating,
    categories: h.categories,
    completed: h.completed,
  }));

  const drafts = await generateSuggestions(
    historyEntries,
    weatherHints,
    new Date().toISOString(),
    categories.map((c) => c.name)
  );

  if (drafts.length === 0) {
    context.warn("Suggestion generation produced no suggestions.");
    return 0;
  }

  await db.clearPendingSuggestions();
  for (const draft of drafts) {
    await db.createSuggestion(draft);
  }
  context.log(`Generated ${drafts.length} suggestions.`);
  return drafts.length;
}
