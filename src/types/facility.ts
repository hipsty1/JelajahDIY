export const FACILITY_CATEGORIES = [
  "health",
  "transport",
  "public-space",
] as const;

export type FacilityCategory = (typeof FACILITY_CATEGORIES)[number];

export const FACILITY_DISTRICTS = [
  "Sleman",
  "Bantul",
  "Kulon Progo",
  "Gunungkidul",
  "Kota Yogyakarta",
] as const;

export type FacilityDistrict = (typeof FACILITY_DISTRICTS)[number];

export type FacilityVerificationStatus = "verified" | "unverified";

export interface Facility {
  id: string;
  name: string;
  category: FacilityCategory;
  subcategory: string;
  address?: string;
  district: FacilityDistrict;
  latitude: number;
  longitude: number;
  source: string;
  sourceUrl?: string;
  lastVerified?: string;
  verificationStatus: FacilityVerificationStatus;
}

const categorySet = new Set<string>(FACILITY_CATEGORIES);
const districtSet = new Set<string>(FACILITY_DISTRICTS);

export function isFacilityCategory(value: unknown): value is FacilityCategory {
  return typeof value === "string" && categorySet.has(value);
}

export function isFacilityDistrict(value: unknown): value is FacilityDistrict {
  return typeof value === "string" && districtSet.has(value);
}

export function isFacilityVerificationStatus(
  value: unknown,
): value is FacilityVerificationStatus {
  return value === "verified" || value === "unverified";
}

export function isValidCoordinate(
  latitude: unknown,
  longitude: unknown,
): boolean {
  return (
    typeof latitude === "number" &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    typeof longitude === "number" &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
