import { AzureOpenAI } from "openai";
import { DefaultAzureCredential, getBearerTokenProvider } from "@azure/identity";
import { loadConfig } from "./config.js";

const COGNITIVE_SCOPE = "https://cognitiveservices.azure.com/.default";
const API_VERSION = "2024-08-01-preview";

export interface CategorizeResult {
  categories: string[];
  location: string | null;
}

export interface ParseResult {
  title: string;
  notes?: string | null;
  date?: string | null;
  windowStart?: string | null;
  windowEnd?: string | null;
  location?: string | null;
  categories?: string[];
}

export interface SuggestionDraft {
  title: string;
  notes?: string | null;
  location?: string | null;
  suggestedDate?: string | null;
  windowStart?: string | null;
  windowEnd?: string | null;
  reason: string;
  categories: string[];
}

export interface HistoryEntry {
  title: string;
  date: string | null;
  location: string | null;
  rating: number | null;
  categories: string[];
  completed: boolean;
}

let client: AzureOpenAI | null = null;
let deployment = "gpt-4o-mini";

/**
 * Returns a configured Azure OpenAI client, or null when no endpoint is
 * configured (e.g. local development without an OpenAI resource). Callers
 * must handle the null case so AI features degrade gracefully.
 */
function getClient(): AzureOpenAI | null {
  if (client) return client;
  const config = loadConfig();
  if (!config.openAiEndpoint) return null;
  deployment = config.openAiDeployment;
  const azureADTokenProvider = getBearerTokenProvider(
    new DefaultAzureCredential(),
    COGNITIVE_SCOPE
  );
  client = new AzureOpenAI({
    endpoint: config.openAiEndpoint,
    azureADTokenProvider,
    apiVersion: API_VERSION,
    deployment: config.openAiDeployment,
  });
  return client;
}

export function isAiEnabled(): boolean {
  return Boolean(loadConfig().openAiEndpoint);
}

async function completeJson<T>(system: string, user: string): Promise<T | null> {
  const ai = getClient();
  if (!ai) return null;
  const response = await ai.chat.completions.create({
    model: deployment,
    temperature: 0.4,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });
  const content = response.choices[0]?.message?.content;
  if (!content) return null;
  try {
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

/**
 * Categorize an activity into 1-3 buckets and extract a location (if any).
 * Prefers existing buckets but may propose a new short bucket name.
 */
export async function categorizeAndLocate(
  title: string,
  notes: string | null,
  existingBuckets: string[]
): Promise<CategorizeResult> {
  const system =
    "You categorize personal activities into buckets and extract a location. " +
    "Respond ONLY with JSON of shape " +
    '{"categories": string[], "location": string | null}. ' +
    "Pick 1-3 categories. Strongly prefer reusing the provided existing buckets; " +
    "only invent a new short (1-2 word) bucket name if none fit. " +
    "location is a place/venue/city mentioned in the activity, or null if none.";
  const user = JSON.stringify({
    title,
    notes: notes ?? "",
    existingBuckets,
  });
  const result = await completeJson<CategorizeResult>(system, user);
  if (!result) return { categories: [], location: null };
  return {
    categories: Array.isArray(result.categories)
      ? result.categories.filter((c) => typeof c === "string" && c.trim()).slice(0, 3)
      : [],
    location:
      typeof result.location === "string" && result.location.trim()
        ? result.location.trim()
        : null,
  };
}

/**
 * Parse a free-text quick-add string into structured activity fields.
 * Dates are resolved relative to `now` (ISO string) and returned as
 * YYYY-MM-DD (date) or full ISO 8601 (window bounds).
 */
export async function parseNaturalLanguage(
  text: string,
  existingBuckets: string[],
  now: string
): Promise<ParseResult | null> {
  const system =
    "You convert a short natural-language description of an activity into JSON. " +
    "Respond ONLY with JSON of shape " +
    '{"title": string, "notes": string | null, "date": string | null, ' +
    '"windowStart": string | null, "windowEnd": string | null, ' +
    '"location": string | null, "categories": string[]}. ' +
    "date is YYYY-MM-DD. windowStart/windowEnd are full ISO 8601 timestamps when a " +
    "specific time or limited attendance window is implied, else null. " +
    "Resolve relative dates against the provided current time. " +
    "Prefer reusing existing buckets for categories.";
  const user = JSON.stringify({ text, now, existingBuckets });
  return completeJson<ParseResult>(system, user);
}

/**
 * Generate fresh activity suggestions from history, prioritizing
 * limited-time-window events and highly-rated past categories.
 */
export async function generateSuggestions(
  history: HistoryEntry[],
  weatherHints: string[],
  now: string,
  existingBuckets: string[]
): Promise<SuggestionDraft[]> {
  const system =
    "You suggest new personal activities based on the user's history and ratings. " +
    "Respond ONLY with JSON of shape " +
    '{"suggestions": [{"title": string, "notes": string | null, "location": string | null, ' +
    '"suggestedDate": string | null, "windowStart": string | null, "windowEnd": string | null, ' +
    '"reason": string, "categories": string[]}]}. ' +
    "Return 3-5 suggestions. PRIORITIZE ideas with a limited time window to attend " +
    "(seasonal, events, limited runs) and set windowStart/windowEnd (ISO 8601) for those. " +
    "Favor categories the user rated highly. Use the weather hints to prefer or avoid " +
    "outdoor ideas. suggestedDate is YYYY-MM-DD. reason is one short sentence. " +
    "Prefer reusing existing buckets for categories.";
  const user = JSON.stringify({
    now,
    existingBuckets,
    weatherHints,
    history: history.slice(0, 50),
  });
  const result = await completeJson<{ suggestions: SuggestionDraft[] }>(system, user);
  if (!result || !Array.isArray(result.suggestions)) return [];
  return result.suggestions
    .filter((s) => s && typeof s.title === "string" && s.title.trim())
    .slice(0, 5)
    .map((s) => ({
      title: s.title.trim(),
      notes: s.notes ?? null,
      location: s.location ?? null,
      suggestedDate: s.suggestedDate ?? null,
      windowStart: s.windowStart ?? null,
      windowEnd: s.windowEnd ?? null,
      reason: typeof s.reason === "string" ? s.reason : "",
      categories: Array.isArray(s.categories)
        ? s.categories.filter((c) => typeof c === "string" && c.trim()).slice(0, 3)
        : [],
    }));
}
