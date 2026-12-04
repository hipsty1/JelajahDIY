import type { FeatureCollection, Point } from "geojson";
import {
  isFacilityCategory,
  isFacilityDistrict,
  isFacilityVerificationStatus,
  isRecord,
  isValidCoordinate,
  type Facility,
} from "../types/facility";

export const FACILITY_CSV_HEADERS = [
  "id",
  "name",
  "category",
  "subcategory",
  "address",
  "district",
  "latitude",
  "longitude",
  "source",
  "sourceUrl",
  "lastVerified",
  "verificationStatus",
] as const;

export interface FacilityDatasetReport {
  facilities: Facility[];
  invalidRecords: string[];
  totalRows: number;
}

export function isValidVerificationDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function requiredText(
  record: Record<string, unknown>,
  key: string,
  rowLabel: string,
): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${rowLabel}: "${key}" wajib diisi berupa teks.`);
  }
  return value.trim();
}

function optionalText(
  record: Record<string, unknown>,
  key: string,
  rowLabel: string,
): string | undefined {
  const value = record[key];
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new Error(`${rowLabel}: "${key}" harus berupa teks.`);
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseCoordinateField(
  raw: unknown,
  key: string,
  rowLabel: string,
): number {
  if (typeof raw === "number") {
    return raw;
  }
  if (typeof raw === "string" && raw.trim().length > 0) {
    const parsed = Number(raw.trim());
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  throw new Error(`${rowLabel}: "${key}" harus berupa angka koordinat valid.`);
}

export function validateFacilityInput(
  input: unknown,
  rowLabel = "Input fasilitas",
): Facility {
  if (!isRecord(input)) {
    throw new Error(`${rowLabel}: data harus berupa objek.`);
  }

  const id = requiredText(input, "id", rowLabel);
  const name = requiredText(input, "name", rowLabel);
  const category = requiredText(input, "category", rowLabel);
  const subcategory = requiredText(input, "subcategory", rowLabel);
  const district = requiredText(input, "district", rowLabel);
  const source = requiredText(input, "source", rowLabel);

  if (!isFacilityCategory(category)) {
    throw new Error(`${rowLabel}: kategori "${category}" tidak valid.`);
  }
  if (!isFacilityDistrict(district)) {
    throw new Error(`${rowLabel}: wilayah "${district}" tidak valid.`);
  }

  const latitude = parseCoordinateField(input.latitude, "latitude", rowLabel);
  const longitude = parseCoordinateField(input.longitude, "longitude", rowLabel);
  if (!isValidCoordinate(latitude, longitude)) {
    throw new Error(`${rowLabel}: koordinat berada di luar rentang bumi.`);
  }

  const address = optionalText(input, "address", rowLabel);
  const sourceUrl = optionalText(input, "sourceUrl", rowLabel);
  const lastVerified = optionalText(input, "lastVerified", rowLabel);

  const rawStatus = optionalText(input, "verificationStatus", rowLabel);
  const verificationStatus = rawStatus ?? "unverified";
  if (!isFacilityVerificationStatus(verificationStatus)) {
    throw new Error(
      `${rowLabel}: status verifikasi harus "verified" atau "unverified".`,
    );
  }
  if (
    verificationStatus === "verified" &&
    (!lastVerified || !isValidVerificationDate(lastVerified))
  ) {
    throw new Error(
      `${rowLabel}: status verified memerlukan lastVerified dengan format YYYY-MM-DD yang valid.`,
    );
  }

  return {
    id,
    name,
    category,
    subcategory,
    ...(address ? { address } : {}),
    district,
    latitude,
    longitude,
    source,
    ...(sourceUrl ? { sourceUrl } : {}),
    ...(lastVerified ? { lastVerified } : {}),
    verificationStatus,
  };
}

/** RFC-4180 CSV parser supporting quoted commas, escaped quotes, and CRLF/LF. */
export function parseCsvRows(csvText: string): string[][] {
  const normalized = csvText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i];
    if (inQuotes) {
      if (char === '"') {
        if (normalized[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (char === "\r" || char === "\n") {
      if (char === "\r" && normalized[i + 1] === "\n") {
        i += 1;
      }
      currentRow.push(currentField);
      if (currentRow.some((cell) => cell.trim().length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += char;
    }
  }

  if (inQuotes) {
    throw new Error("Format CSV tidak valid: tanda kutip belum ditutup.");
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some((cell) => cell.trim().length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function escapeCsvCell(value: string | number | undefined): string {
  const text = value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function serializeFacilitiesToCsv(
  facilities: readonly Facility[],
): string {
  const lines = [
    FACILITY_CSV_HEADERS.join(","),
    ...facilities.map((facility) =>
      [
        facility.id,
        facility.name,
        facility.category,
        facility.subcategory,
        facility.address,
        facility.district,
        facility.latitude,
        facility.longitude,
        facility.source,
        facility.sourceUrl,
        facility.lastVerified,
        facility.verificationStatus,
      ]
        .map(escapeCsvCell)
        .join(","),
    ),
  ];
  return `${lines.join("\n")}\n`;
}

export function parseFacilitiesCsvWithReport(
  csvText: string,
): FacilityDatasetReport {
  const rows = parseCsvRows(csvText);
  if (rows.length === 0) {
    throw new Error("File CSV fasilitas kosong atau tidak memiliki header.");
  }

  const headerRow = rows[0].map((col) => col.trim());
  const missingHeaders = FACILITY_CSV_HEADERS.filter(
    (expected) => !headerRow.includes(expected),
  );
  if (missingHeaders.length > 0) {
    throw new Error(
      `Header CSV belum lengkap. Kolom yang hilang: ${missingHeaders.join(", ")}.`,
    );
  }

  const columnIndex = Object.fromEntries(
    headerRow.map((name, index) => [name, index]),
  );

  const facilities: Facility[] = [];
  const invalidRecords: string[] = [];
  const seenIds = new Set<string>();
  const dataRows = rows.slice(1);

  for (const [offset, cells] of dataRows.entries()) {
    const rowNumber = offset + 2;
    const rawRecord: Record<string, string> = {};
    for (const key of FACILITY_CSV_HEADERS) {
      rawRecord[key] = cells[columnIndex[key]] ?? "";
    }

    let facility: Facility;
    try {
      facility = validateFacilityInput(rawRecord, `Baris ${rowNumber}`);
    } catch (cause) {
      invalidRecords.push(
        cause instanceof Error
          ? cause.message
          : `Baris ${rowNumber}: record fasilitas tidak valid.`,
      );
      continue;
    }

    if (seenIds.has(facility.id)) {
      invalidRecords.push(
        `Baris ${rowNumber}: ID fasilitas "${facility.id}" duplikat.`,
      );
      continue;
    }
    seenIds.add(facility.id);
    facilities.push(facility);
  }

  return {
    facilities,
    invalidRecords,
    totalRows: dataRows.length,
  };
}

export function generateFacilityId(
  category: Facility["category"],
  district: Facility["district"],
  name: string,
): string {
  const prefix = category === "public-space" ? "space" : category;
  const districtSlug = district.toLowerCase().replace(/\s+/g, "-");
  const nameSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  const shortSuffix = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${districtSlug}-${nameSlug || "item"}-${shortSuffix}`;
}

export type FacilityFeatureCollection = FeatureCollection<
  Point,
  Omit<Facility, "latitude" | "longitude">
>;

/** Mengubah daftar fasilitas ke sumber layer titik Mapbox GL JS. */
export function facilitiesToGeoJSON(
  facilities: readonly Facility[],
): FacilityFeatureCollection {
  return {
    type: "FeatureCollection",
    features: facilities.map(
      ({ latitude, longitude, ...properties }, index) => ({
        type: "Feature",
        id: index,
        geometry: {
          type: "Point",
          coordinates: [longitude, latitude],
        },
        properties,
      }),
    ),
  };
}
