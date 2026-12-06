import {
  parseFacilitiesCsvWithReport,
  type FacilityDatasetReport,
} from "./facilities";
import { isRecord, type Facility } from "../types/facility";

async function requestJson<T>(
  input: string,
  init?: RequestInit,
  fallbackError = "Permintaan gagal diproses.",
): Promise<T> {
  const response = await fetch(input, init);
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new Error(`${fallbackError} (HTTP ${response.status}).`);
    }
  }

  if (!response.ok) {
    const apiMessage =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : `${fallbackError} (HTTP ${response.status}).`;
    throw new Error(apiMessage);
  }

  return payload as T;
}

export async function loadFacilitiesWithReport(): Promise<FacilityDatasetReport> {
  try {
    return await requestJson<FacilityDatasetReport>(
      "/api/facilities",
      { cache: "no-store" },
      "Gagal memuat database CSV fasilitas",
    );
  } catch {
    const response = await fetch("/data/facilities.csv", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(
        `Gagal memuat database CSV fasilitas (HTTP ${response.status}).`,
      );
    }
    const csvText = await response.text();
    const report = parseFacilitiesCsvWithReport(csvText);
    report.facilities.sort((a, b) => a.name.localeCompare(b.name, "id"));
    return report;
  }
}

export async function loadFacilities(): Promise<Facility[]> {
  const report = await loadFacilitiesWithReport();
  return report.facilities;
}

export async function createFacility(facility: Facility): Promise<Facility> {
  const result = await requestJson<{ facility: Facility }>(
    "/api/facilities",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(facility),
    },
    "Gagal menambahkan fasilitas",
  );
  return result.facility;
}

export async function updateFacility(facility: Facility): Promise<Facility> {
  const result = await requestJson<{ facility: Facility }>(
    "/api/facilities",
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(facility),
    },
    "Gagal memperbarui fasilitas",
  );
  return result.facility;
}

export async function deleteFacility(id: string): Promise<void> {
  await requestJson<{ deletedId: string }>(
    `/api/facilities?id=${encodeURIComponent(id)}`,
    { method: "DELETE" },
    "Gagal menghapus fasilitas",
  );
}
