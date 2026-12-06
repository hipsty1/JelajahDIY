import { access, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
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

const VERCEL_TMP_CSV_PATH = join(tmpdir(), "jelajah-diy-facilities.csv");

let writeChain: Promise<void> = Promise.resolve();

function withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const next = writeChain.then(operation, operation);
  writeChain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function fileExists(targetPath: string): Promise<boolean> {
  try {
    await access(/*turbopackIgnore: true*/ targetPath);
    return true;
  } catch {
    return false;
  }
}

async function resolveTargetWritePath(customPath?: string): Promise<string> {
  if (customPath) {
    return customPath;
  }
  if (process.env.VERCEL === "1") {
    return VERCEL_TMP_CSV_PATH;
  }
  return FACILITIES_CSV_PATH;
}

export async function readFacilitiesReportFromDisk(
  customPath?: string,
): Promise<FacilityDatasetReport> {
  if (customPath) {
    const csvContent = await readFile(/*turbopackIgnore: true*/ customPath, "utf8");
    return parseFacilitiesCsvWithReport(csvContent);
  }

  if (process.env.VERCEL === "1" && (await fileExists(VERCEL_TMP_CSV_PATH))) {
    const tmpCsv = await readFile(
      /*turbopackIgnore: true*/ VERCEL_TMP_CSV_PATH,
      "utf8",
    );
    return parseFacilitiesCsvWithReport(tmpCsv);
  }

  const bundledCsv = await readFile(
    join(process.cwd(), "public", "data", "facilities.csv"),
    "utf8",
  );
  return parseFacilitiesCsvWithReport(bundledCsv);
}

export function addFacilityToCsv(
  facility: Facility,
  customPath?: string,
): Promise<Facility> {
  return withWriteLock(async () => {
    const report = await readFacilitiesReportFromDisk(customPath);
    if (report.facilities.some((existing) => existing.id === facility.id)) {
      throw new Error(`ID fasilitas "${facility.id}" sudah terdaftar.`);
    }
    const updated = [...report.facilities, facility].sort((a, b) =>
      a.name.localeCompare(b.name, "id"),
    );
    const targetPath = await resolveTargetWritePath(customPath);
    await writeFile(
      /*turbopackIgnore: true*/ targetPath,
      serializeFacilitiesToCsv(updated),
      "utf8",
    );
    return facility;
  });
}

export function updateFacilityInCsv(
  facility: Facility,
  customPath?: string,
): Promise<Facility> {
  return withWriteLock(async () => {
    const report = await readFacilitiesReportFromDisk(customPath);
    const index = report.facilities.findIndex(
      (existing) => existing.id === facility.id,
    );
    if (index === -1) {
      throw new Error(`Fasilitas dengan ID "${facility.id}" tidak ditemukan.`);
    }
    const updated = [...report.facilities];
    updated[index] = facility;
    updated.sort((a, b) => a.name.localeCompare(b.name, "id"));
    const targetPath = await resolveTargetWritePath(customPath);
    await writeFile(
      /*turbopackIgnore: true*/ targetPath,
      serializeFacilitiesToCsv(updated),
      "utf8",
    );
    return facility;
  });
}

export function deleteFacilityFromCsv(
  id: string,
  customPath?: string,
): Promise<void> {
  return withWriteLock(async () => {
    const report = await readFacilitiesReportFromDisk(customPath);
    const filtered = report.facilities.filter((existing) => existing.id !== id);
    if (filtered.length === report.facilities.length) {
      throw new Error(`Fasilitas dengan ID "${id}" tidak ditemukan.`);
    }
    const targetPath = await resolveTargetWritePath(customPath);
    await writeFile(
      /*turbopackIgnore: true*/ targetPath,
      serializeFacilitiesToCsv(filtered),
      "utf8",
    );
  });
}
