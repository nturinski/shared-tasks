/**
 * Lazily loads the Google Maps JavaScript SDK (with the Places library) a
 * single time. The API key is read from the build-time env var
 * `VITE_GOOGLE_MAPS_API_KEY`. When no key is configured (e.g. local
 * development), this resolves to `null` so callers can fall back to a plain
 * text input instead of failing.
 */
let loadPromise: Promise<typeof google.maps | null> | null = null;

export function loadGoogleMaps(): Promise<typeof google.maps | null> {
  if (loadPromise) return loadPromise;

  const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  if (!key) {
    loadPromise = Promise.resolve(null);
    return loadPromise;
  }

  loadPromise = new Promise((resolve, reject) => {
    if (window.google?.maps) {
      resolve(window.google.maps);
      return;
    }

    const script = document.createElement("script");
    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}` +
      "&libraries=places&loading=async&v=weekly";
    script.async = true;
    script.onload = () => resolve(window.google?.maps ?? null);
    script.onerror = () => reject(new Error("Failed to load the Google Maps SDK"));
    document.head.appendChild(script);
  });

  return loadPromise;
}
