import type {
  Facility,
  FacilityCategory,
  FacilityDistrict,
  FacilityVerificationStatus,
} from "../types/facility";

export interface FacilityFilters {
  nameQuery?: string;
  category?: FacilityCategory | "all";
  district?: FacilityDistrict | "all";
}

export interface FacilityStatistics {
  total: number;
  byCategory: Record<FacilityCategory, number>;
  byDistrict: Record<FacilityDistrict, number>;
  byVerification: Record<FacilityVerificationStatus, number>;
}

export function filterFacilities(
  facilities: readonly Facility[],
  filters: FacilityFilters,
): Facility[] {
  const normalizedQuery = (filters.nameQuery ?? "")
    .trim()
    .toLocaleLowerCase("id");
  return facilities.filter((facility) => {
    const matchesName =
      normalizedQuery.length === 0 ||
      facility.name.toLocaleLowerCase("id").includes(normalizedQuery);
    const matchesCategory =
      !filters.category ||
      filters.category === "all" ||
      facility.category === filters.category;
    const matchesDistrict =
      !filters.district ||
      filters.district === "all" ||
      facility.district === filters.district;
    return matchesName && matchesCategory && matchesDistrict;
  });
}

export function aggregateFacilityStatistics(
  facilities: readonly Facility[],
): FacilityStatistics {
  const byCategory: FacilityStatistics["byCategory"] = {
    health: 0,
    transport: 0,
    "public-space": 0,
  };
  const byDistrict: FacilityStatistics["byDistrict"] = {
    Sleman: 0,
    Bantul: 0,
    "Kulon Progo": 0,
    Gunungkidul: 0,
    "Kota Yogyakarta": 0,
  };
  const byVerification: FacilityStatistics["byVerification"] = {
    verified: 0,
    unverified: 0,
  };

  for (const facility of facilities) {
    byCategory[facility.category] += 1;
    byDistrict[facility.district] += 1;
    byVerification[facility.verificationStatus] += 1;
  }

  return {
    total: facilities.length,
    byCategory,
    byDistrict,
    byVerification,
  };
}
