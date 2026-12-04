import type { Feature, LineString } from "geojson";
import { isRecord, isValidCoordinate } from "../types/facility";

export type DirectionsProfile = "driving" | "walking" | "cycling";

export function isDirectionsProfile(value: string): value is DirectionsProfile {
  return value === "driving" || value === "walking" || value === "cycling";
}

export interface DirectionsCoordinate {
  longitude: number;
  latitude: number;
}

export interface DirectionsRoute {
  geometry: Feature<LineString>;
  distanceMeters: number;
  durationSeconds: number;
  profile: DirectionsProfile;
}

function isLngLatPair(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    isValidCoordinate(value[1], value[0])
  );
}

function isRoute(value: unknown): value is {
  distance: number;
  duration: number;
  geometry: { type: "LineString"; coordinates: [number, number][] };
} {
  if (!isRecord(value)) {
    return false;
  }
  if (
    typeof value.distance !== "number" ||
    !Number.isFinite(value.distance) ||
    value.distance < 0 ||
    typeof value.duration !== "number" ||
    !Number.isFinite(value.duration) ||
    value.duration < 0 ||
    !isRecord(value.geometry)
  ) {
    return false;
  }

  return (
    value.geometry.type === "LineString" &&
    Array.isArray(value.geometry.coordinates) &&
    value.geometry.coordinates.length >= 2 &&
    value.geometry.coordinates.every(isLngLatPair)
  );
}

export async function fetchMapboxRoute(
  origin: DirectionsCoordinate,
  destination: DirectionsCoordinate,
  profile: DirectionsProfile,
  token: string,
  signal?: AbortSignal,
): Promise<DirectionsRoute> {
  if (!token.trim()) {
    throw new Error("Token publik Mapbox belum tersedia.");
  }
  if (
    !isValidCoordinate(origin.latitude, origin.longitude) ||
    !isValidCoordinate(destination.latitude, destination.longitude)
  ) {
    throw new RangeError("Koordinat titik awal atau tujuan tidak valid.");
  }

  const coordinates = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
  const url = new URL(
    `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordinates}`,
  );
  url.searchParams.set("alternatives", "false");
  url.searchParams.set("geometries", "geojson");
  url.searchParams.set("overview", "full");
  url.searchParams.set("steps", "false");
  url.searchParams.set("access_token", token.trim());

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (cause) {
    if (signal?.aborted) {
      throw cause;
    }
    throw new Error(
      "Tidak dapat terhubung ke Mapbox Directions. Periksa koneksi internet lalu coba lagi.",
      { cause },
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (cause) {
    if (!response.ok) {
      throw new Error(
        `Mapbox Directions gagal (HTTP ${response.status}). Periksa token dan koneksi internet.`,
        { cause },
      );
    }
    throw new Error("Respons rute Mapbox tidak dapat dibaca.", { cause });
  }
  if (!isRecord(payload)) {
    throw new Error("Respons rute Mapbox memiliki format yang tidak valid.");
  }

  if (!response.ok) {
    const apiMessage =
      typeof payload.message === "string" ? ` ${payload.message}` : "";
    throw new Error(
      `Mapbox Directions gagal (HTTP ${response.status}).${apiMessage}`,
    );
  }

  if (payload.code === "NoRoute" || payload.code === "NoSegment") {
    throw new Error("Tidak ditemukan jalur untuk titik awal dan tujuan ini.");
  }
  if (payload.code !== "Ok" || !Array.isArray(payload.routes)) {
    throw new Error(
      typeof payload.message === "string"
        ? `Rute tidak dapat diperoleh: ${payload.message}`
        : "Respons rute Mapbox tidak memiliki jalur yang dapat digunakan.",
    );
  }

  const route = payload.routes[0];
  if (!route) {
    throw new Error("Tidak ditemukan jalur untuk titik awal dan tujuan ini.");
  }
  if (!isRoute(route)) {
    throw new Error("Data geometri atau informasi rute dari Mapbox tidak valid.");
  }

  return {
    geometry: {
      type: "Feature",
      properties: {},
      geometry: {
        type: "LineString",
        coordinates: route.geometry.coordinates,
      },
    },
    distanceMeters: route.distance,
    durationSeconds: route.duration,
    profile,
  };
}
