export interface PropertyCoordinates {
  latitude: number;
  longitude: number;
}

/** Returns only finite, in-range coordinates suitable for a map marker. */
export function validPropertyCoordinates(
  latitude: unknown,
  longitude: unknown,
): PropertyCoordinates | null {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  // 0,0 is a known placeholder/default point, not a useful property location.
  if (latitude === 0 && longitude === 0) return null;
  return { latitude, longitude };
}

export function coordinateKey(coordinates: PropertyCoordinates): string {
  // Five decimal places is roughly metre-level at Pakistan latitudes and
  // groups records that are effectively co-located without moving them.
  return `${coordinates.latitude.toFixed(5)},${coordinates.longitude.toFixed(5)}`;
}
