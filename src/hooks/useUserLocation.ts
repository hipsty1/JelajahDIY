"use client";

import { useCallback, useRef, useState } from "react";
import { isValidCoordinate } from "@/types/facility";

export interface UserLocation {
  latitude: number;
  longitude: number;
  source: "gps" | "manual";
}

export type UserLocationStatus =
  | "idle"
  | "requesting"
  | "success"
  | "denied"
  | "error";

interface UseUserLocationResult {
  location: UserLocation | null;
  status: UserLocationStatus;
  error: string | null;
  requestLocation: () => void;
  setManualLocation: (latitude: number, longitude: number) => void;
  clearLocation: () => void;
}

export function useUserLocation(): UseUserLocationResult {
  const requestIdRef = useRef(0);
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [status, setStatus] = useState<UserLocationStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback(() => {
    const requestId = ++requestIdRef.current;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocation(null);
      setStatus("error");
      setError("Browser ini tidak mendukung layanan lokasi.");
      return;
    }

    setStatus("requesting");
    setError(null);
    try {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (requestId !== requestIdRef.current) {
            return;
          }
          if (!isValidCoordinate(coords.latitude, coords.longitude)) {
            setLocation(null);
            setStatus("error");
            setError("GPS mengembalikan koordinat yang tidak valid.");
            return;
          }
          setLocation({
            latitude: coords.latitude,
            longitude: coords.longitude,
            source: "gps",
          });
          setStatus("success");
        },
        (geolocationError) => {
          if (requestId !== requestIdRef.current) {
            return;
          }
          setLocation(null);
          if (geolocationError.code === geolocationError.PERMISSION_DENIED) {
            setStatus("denied");
            setError(
              "Izin lokasi ditolak. Izinkan akses lokasi di pengaturan browser atau pilih titik secara manual.",
            );
            return;
          }
          setStatus("error");
          setError(
            geolocationError.code === geolocationError.TIMEOUT
              ? "Permintaan lokasi melewati batas waktu. Coba lagi."
              : "Lokasi tidak dapat ditentukan. Periksa GPS atau jaringan, lalu coba lagi.",
          );
        },
        {
          enableHighAccuracy: true,
          timeout: 15_000,
          maximumAge: 60_000,
        },
      );
    } catch (cause) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      setLocation(null);
      setStatus("error");
      setError(
        cause instanceof Error
          ? `Layanan lokasi gagal dimulai: ${cause.message}`
          : "Layanan lokasi gagal dimulai. Coba pilih titik secara manual.",
      );
    }
  }, []);

  const setManualLocation = useCallback(
    (latitude: number, longitude: number) => {
      requestIdRef.current += 1;
      if (!isValidCoordinate(latitude, longitude)) {
        setLocation(null);
        setStatus("error");
        setError("Titik awal manual memiliki koordinat yang tidak valid.");
        return;
      }

      setLocation({ latitude, longitude, source: "manual" });
      setStatus("success");
      setError(null);
    },
    [],
  );

  const clearLocation = useCallback(() => {
    requestIdRef.current += 1;
    setLocation(null);
    setStatus("idle");
    setError(null);
  }, []);

  return {
    location,
    status,
    error,
    requestLocation,
    setManualLocation,
    clearLocation,
  };
}
