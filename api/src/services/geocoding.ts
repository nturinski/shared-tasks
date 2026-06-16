// Forward geocoding via Open-Meteo (no API key required), used to resolve an
// activity's free-text location into coordinates so we can compute its distance
// from the starting location. Fails soft: any error returns null.

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export async function geocodeLocation(location: string): Promise<Coordinates | null> {
  const name = location.trim();
  if (!name) return null;
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", name);
    url.searchParams.set("count", "1");
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      results?: { latitude: number; longitude: number }[];
    };
    const first = data.results?.[0];
    if (!first || typeof first.latitude !== "number" || typeof first.longitude !== "number") {
      return null;
    }
    return { latitude: first.latitude, longitude: first.longitude };
  } catch {
    return null;
  }
}
