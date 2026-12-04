import { isValidCoordinate } from "../types/facility";

const earthRadiusMeters = 6_371_000;

function assertCoordinate(latitude: number, longitude: number): void {
  if (!isValidCoordinate(latitude, longitude)) {
    throw new RangeError(
      "Koordinat harus memiliki latitude -90..90 dan longitude -180..180.",
    );
  }
}

/** Mengembalikan jarak lingkaran besar antara dua koordinat dalam meter. */
export function haversineDistance(
  latitude1: number,
  longitude1: number,
  latitude2: number,
  longitude2: number,
): number {
  assertCoordinate(latitude1, longitude1);
  assertCoordinate(latitude2, longitude2);

  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = toRadians(latitude2 - latitude1);
  const longitudeDelta = toRadians(longitude2 - longitude1);
  const startLatitude = toRadians(latitude1);
  const endLatitude = toRadians(latitude2);

  const haversineValue =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(startLatitude) *
      Math.cos(endLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;
  const haversine = Math.min(1, Math.max(0, haversineValue));
  const centralAngle =
    2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));

  return earthRadiusMeters * centralAngle;
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) {
    throw new RangeError("Jarak harus berupa angka non-negatif yang valid.");
  }

  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}
