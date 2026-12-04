import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  parseFacilitiesCsvWithReport,
  serializeFacilitiesToCsv,
  type FacilityDatasetReport,
} from "../facilities";
import type { Facility } from "../../types/facility";

export const FACILITIES_CSV_PATH = join(
  process.cwd(),
  "public",
  "data",
  "facilities.csv",
);

let writeChain: Promise<void> = Promise.resolve();

function withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const next = writeChain.then(operation, operation);
  writeChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export async function readFacilitiesReportFromDisk(
  filePath = FACILITIES_CSV_PATH,
): Promise<FacilityDatasetReport> {
  const csvContent = await readFile(/*turbopackIgnore: true*/ filePath, "utf8");
  return parseFacilitiesCsvWithReport(csvContent);
}

export function addFacilityToCsv(
  facility: Facility,
  filePath = FACILITIES_CSV_PATH,
): Promise<Facility> {
  return withWriteLock(async () => {
    const report = await readFacilitiesReportFromDisk(filePath);
    if (report.facilities.some((existing) => existing.id === facility.id)) {
      throw new Error(`ID fasilitas "${facility.id}" sudah terdaftar.`);
    }
    const updated = [...report.facilities, facility].sort((a, b) =>
      a.name.localeCompare(b.name, "id"),
    );
    await writeFile(
      /*turbopackIgnore: true*/ filePath,
      serializeFacilitiesToCsv(updated),
      "utf8",
    );
    return facility;
  });
}

export function updateFacilityInCsv(
  facility: Facility,
  filePath = FACILITIES_CSV_PATH,
): Promise<Facility> {
  return withWriteLock(async () => {
    const report = await readFacilitiesReportFromDisk(filePath);
    const index = report.facilities.findIndex(
      (existing) => existing.id === facility.id,
    );
    if (index === -1) {
      throw new Error(`Fasilitas dengan ID "${facility.id}" tidak ditemukan.`);
    }
    const updated = [...report.facilities];
    updated[index] = facility;
    updated.sort((a, b) => a.name.localeCompare(b.name, "id"));
    await writeFile(
      /*turbopackIgnore: true*/ filePath,
      serializeFacilitiesToCsv(updated),
      "utf8",
    );
    return facility;
  });
}

export function deleteFacilityFromCsv(
  id: string,
  filePath = FACILITIES_CSV_PATH,
): Promise<void> {
  return withWriteLock(async () => {
    const report = await readFacilitiesReportFromDisk(filePath);
    const filtered = report.facilities.filter((existing) => existing.id !== id);
    if (filtered.length === report.facilities.length) {
      throw new Error(`Fasilitas dengan ID "${id}" tidak ditemukan.`);
    }
    await writeFile(
      /*turbopackIgnore: true*/ filePath,
      serializeFacilitiesToCsv(filtered),
      "utf8",
    );
  });
}
