// Weather hints via Open-Meteo (no API key required). Used to bias outdoor
// activity suggestions. Fails soft: any error returns null so suggestion
// generation continues without weather.

interface GeocodeResult {
  latitude: number;
  longitude: number;
  name: string;
}

async function geocode(location: string): Promise<GeocodeResult | null> {
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", location);
    url.searchParams.set("count", "1");
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = (await res.json()) as { results?: GeocodeResult[] };
    const first = data.results?.[0];
    if (!first) return null;
    return { latitude: first.latitude, longitude: first.longitude, name: first.name };
  } catch {
    return null;
  }
}

/**
 * Returns a short human-readable weather hint for a location over the next
 * week, e.g. "Paris: highs ~22°C, some rain expected". Returns null on any
 * failure or when the location can't be geocoded.
 */
export async function getWeatherHint(location: string): Promise<string | null> {
  const geo = await geocode(location);
  if (!geo) return null;
  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(geo.latitude));
    url.searchParams.set("longitude", String(geo.longitude));
    url.searchParams.set("daily", "temperature_2m_max,precipitation_probability_max");
    url.searchParams.set("forecast_days", "7");
    url.searchParams.set("timezone", "auto");
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      daily?: { temperature_2m_max?: number[]; precipitation_probability_max?: number[] };
    };
    const temps = data.daily?.temperature_2m_max ?? [];
    const precip = data.daily?.precipitation_probability_max ?? [];
    if (temps.length === 0) return null;
    const avgHigh = Math.round(temps.reduce((a, b) => a + b, 0) / temps.length);
    const maxPrecip = precip.length > 0 ? Math.max(...precip) : 0;
    const rain = maxPrecip >= 50 ? "rain likely" : maxPrecip >= 20 ? "some rain possible" : "mostly dry";
    return `${geo.name}: highs ~${avgHigh}°C this week, ${rain}`;
  } catch {
    return null;
  }
}
