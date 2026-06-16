// Geospatial helpers shared by the API (to compute stored distances) and the
// web client (to format them). The "starting location" is fixed to Seattle, WA
// per product requirements.

export const STARTING_LOCATION = {
  name: "Seattle, WA",
  latitude: 47.6062,
  longitude: -122.3321,
} as const;

const EARTH_RADIUS_MILES = 3958.8;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Great-circle distance between two coordinates, in miles. */
export function haversineMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_MILES * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * Distance in miles from the fixed starting location (Seattle) to the given
 * coordinates, rounded to the nearest mile. Returns null if either coordinate
 * is missing.
 */
export function distanceFromStartMiles(
  latitude: number | null | undefined,
  longitude: number | null | undefined
): number | null {
  if (latitude == null || longitude == null) return null;
  const miles = haversineMiles(
    STARTING_LOCATION.latitude,
    STARTING_LOCATION.longitude,
    latitude,
    longitude
  );
  return Math.round(miles);
}
