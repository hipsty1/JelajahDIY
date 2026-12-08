"use client";

import { useRef, type TouchEvent } from "react";
import { formatDistance } from "@/lib/distance";
import { facilityCategoryPresentation } from "@/lib/facilityPresentation";
import {
  FACILITY_CATEGORIES,
  FACILITY_DISTRICTS,
  isFacilityDistrict,
  type Facility,
  type FacilityCategory,
  type FacilityDistrict,
} from "@/types/facility";
import type {
  UserLocation,
  UserLocationStatus,
} from "@/hooks/useUserLocation";
import type {
  DirectionsProfile,
  DirectionsRoute,
} from "@/lib/mapboxDirections";
import FacilityDetailPanel from "./FacilityDetailPanel";
import FacilityAdminAccess, {
  type FacilityAdminAccessProps,
} from "./FacilityAdminAccess";

interface FacilitySearchResult {
  facility: Facility;
  distanceMeters: number | null;
}

const categoryFilterOptions: {
  value: FacilityCategory | "all";
  label: string;
}[] = [
  { value: "all", label: "Semua" },
  ...FACILITY_CATEGORIES.map((value) => ({
    value,
    label: facilityCategoryPresentation[value].label,
  })),
];

function CategoryIcon({ category }: { category: FacilityCategory }) {
  if (category === "health") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="M12 9v6m-3-3h6" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }
  if (category === "transport") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5 16V7.5A2.5 2.5 0 0 1 7.5 5h9A2.5 2.5 0 0 1 19 7.5V16m-14 0h14m-14 0v2m14-2v2M8 19v-3m8 3v-3M8 9h8"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="8" cy="12.5" r="1" fill="currentColor" />
        <circle cx="16" cy="12.5" r="1" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 20h16M6 20V9l6-5 6 5v11m-9 0v-6h6v6M4 9l8-6 8 6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function FacilityCard({
  facility,
  distanceMeters,
  selected,
  onSelect,
  isAdmin,
  onEdit,
  onDelete,
}: {
  facility: Facility;
  distanceMeters: number | null;
  selected: boolean;
  onSelect: () => void;
  isAdmin: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article
      className={`facility-card${selected ? " facility-card-selected" : ""}`}
      onClick={onSelect}
    >
      <div className={`facility-icon facility-icon-${facility.category}`}>
        <CategoryIcon category={facility.category} />
      </div>
      <div className="facility-copy">
        <div className="facility-heading">
          <h3>
            <button
              className="facility-name-button"
              type="button"
              onClick={onSelect}
            >
              {facility.name}
            </button>
          </h3>
        </div>
        <p className="facility-location">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M8 14s4.5-4 4.5-8A4.5 4.5 0 1 0 3.5 6c0 4 4.5 8 4.5 8Z"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <circle
              cx="8"
              cy="6"
              r="1.5"
              stroke="currentColor"
              strokeWidth="1.4"
            />
          </svg>
          {facility.district}
          <span className="location-separator">·</span>
          {facilityCategoryPresentation[facility.category].label}
        </p>
        <div className="facility-meta">
          <span className="distance-placeholder">
            <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M3 12.5 6 9l2 1.5L13 5m0 0H9.5M13 5v3.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="distance-copy">
              <span className="distance-label">Jarak langsung</span>
              <strong>
                {distanceMeters === null
                  ? "Tentukan titik awal"
                  : formatDistance(distanceMeters)}
              </strong>
            </span>
          </span>
          <span className="detail-button" aria-hidden="true">
            Detail
            <svg className="chevron" viewBox="0 0 16 16" fill="none">
              <path
                d="m6 3 5 5-5 5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </div>
        {isAdmin && (
          <div
            className="facility-admin-actions"
            onClick={(event) => event.stopPropagation()}
          >
            <button type="button" onClick={onEdit}>
              Edit
            </button>
            <button type="button" onClick={onDelete}>
              Hapus
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

interface SearchSidebarProps {
  facilities: FacilitySearchResult[];
  loading: boolean;
  error: string | null;
  query: string;
  category: FacilityCategory | "all";
  district: FacilityDistrict | "all";
  selectedFacilityId: string | null;
  selectedFacility: Facility | null;
  selectedDistanceMeters: number | null;
  originAvailable: boolean;
  route: DirectionsRoute | null;
  routeLoading: boolean;
  routeError: string | null;
  routeProfile: DirectionsProfile;
  onRouteProfileChange: (profile: DirectionsProfile) => void;
  onShowRoute: () => void;
  location: UserLocation | null;
  locationStatus: UserLocationStatus;
  locationError: string | null;
  onQueryChange: (query: string) => void;
  onCategoryChange: (category: FacilityCategory | "all") => void;
  onDistrictChange: (district: FacilityDistrict | "all") => void;
  onResetFilters: () => void;
  onRequestLocation: () => void;
  onChooseOriginManually: () => void;
  onClearLocation: () => void;
  onSelectFacility: (facility: Facility) => void;
  onCloseDetails: () => void;
  onCenterFacility: () => void;
  sheetExpanded: boolean;
  onToggleSheet: () => void;
  onSetSheetExpanded: (expanded: boolean) => void;
  adminAccess: FacilityAdminAccessProps;
  adminActionError: string | null;
  onEditFacility: (facility: Facility) => void;
  onDeleteFacility: (facility: Facility) => void;
}

export default function SearchSidebar({
  facilities,
  loading,
  error,
  query,
  category,
  district,
  selectedFacilityId,
  location,
  locationStatus,
  locationError,
  onQueryChange,
  onCategoryChange,
  onDistrictChange,
  onResetFilters,
  onRequestLocation,
  onChooseOriginManually,
  onClearLocation,
  onSelectFacility,
  selectedFacility,
  selectedDistanceMeters,
  originAvailable,
  route,
  routeLoading,
  routeError,
  routeProfile,
  onRouteProfileChange,
  onShowRoute,
  onCloseDetails,
  onCenterFacility,
  sheetExpanded,
  onToggleSheet,
  onSetSheetExpanded,
  adminAccess,
  adminActionError,
  onEditFacility,
  onDeleteFacility,
}: SearchSidebarProps) {
  const touchStartYRef = useRef<number | null>(null);
  const hasActiveFilters =
    query.trim().length > 0 || category !== "all" || district !== "all";

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStartYRef.current === null) {
      return;
    }
    const endY = event.changedTouches[0]?.clientY;
    if (typeof endY === "number") {
      const deltaY = endY - touchStartYRef.current;
      if (deltaY < -28) {
        onSetSheetExpanded(true);
      } else if (deltaY > 28) {
        onSetSheetExpanded(false);
      }
    }
    touchStartYRef.current = null;
  };

  return (
    <aside
      className={`sidebar${sheetExpanded ? " sidebar-expanded" : " sidebar-collapsed"}`}
      aria-label="Pencarian dan daftar fasilitas"
    >
      <div
        className="mobile-sheet-header"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          className="sheet-handle"
          type="button"
          onClick={onToggleSheet}
          aria-expanded={sheetExpanded}
          aria-label={sheetExpanded ? "Lipat panel hasil" : "Buka panel hasil"}
        >
          <span />
        </button>
        <div className="sidebar-heading">
          <div>
            <p className="eyebrow">Jelajahi sekitar</p>
            <h1 className="sidebar-title">Temukan fasilitas</h1>
          </div>
          <div className="sidebar-heading-meta">
            <button
              className="mobile-sheet-toggle"
              type="button"
              onClick={onToggleSheet}
              aria-expanded={sheetExpanded}
            >
              {sheetExpanded ? "Lihat Peta" : "Buka Daftar"}
            </button>
            <span
              className="result-count"
              aria-label={`${facilities.length} hasil`}
            >
              {loading ? "…" : facilities.length}
            </span>
          </div>
        </div>
      </div>
      <FacilityAdminAccess {...adminAccess} />
      {adminActionError && (
        <p className="admin-access-error admin-list-error" role="alert">
          {adminActionError}
        </p>
      )}

      <label className="search-field">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle
            cx="8.8"
            cy="8.8"
            r="5.8"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <path
            d="m13.2 13.2 4 4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
        <span className="visually-hidden">Cari nama fasilitas</span>
        <input
          type="search"
          placeholder="Cari nama fasilitas..."
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </label>

      <div className="category-chips" aria-label="Filter kategori">
        {categoryFilterOptions.map((item) => (
          <button
            className={
              category === item.value
                ? "category-chip chip-active"
                : "category-chip"
            }
            key={item.value}
            type="button"
            onClick={() => onCategoryChange(item.value)}
            aria-pressed={category === item.value}
          >
            {item.label}
          </button>
        ))}
      </div>

      <label className="district-select-label">
        <span>Kabupaten / kota</span>
        <span className="select-wrap">
          <select
            value={district}
            onChange={(event) => {
              const value = event.currentTarget.value;
              onDistrictChange(
                value === "all" || isFacilityDistrict(value) ? value : "all",
              );
            }}
          >
            <option value="all">Semua wilayah</option>
            {FACILITY_DISTRICTS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="m4 6 4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </label>

      {hasActiveFilters && (
        <button
          className="reset-filters"
          type="button"
          onClick={onResetFilters}
        >
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path
              d="M3.3 5.3A5.2 5.2 0 1 1 3 9m.3-3.7V2.8m0 2.5h2.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Reset filter
        </button>
      )}

      <section className="origin-panel" aria-label="Titik awal">
        <div className="origin-heading">
          <div>
            <p className="origin-title">Titik awal</p>
            <p className="origin-status">
              {location
                ? `${location.source === "gps" ? "Lokasi GPS" : "Titik manual"} · ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`
                : "Tentukan lokasi untuk mengurutkan jarak"}
            </p>
          </div>
          {location && (
            <button
              className="origin-clear"
              type="button"
              onClick={onClearLocation}
              aria-label="Hapus titik awal"
              title="Hapus titik awal"
            >
              ×
            </button>
          )}
        </div>
        <div className="origin-actions">
          <button
            className="location-button"
            type="button"
            onClick={onRequestLocation}
            disabled={locationStatus === "requesting"}
          >
            {locationStatus === "requesting" ? (
              <span className="loading-spinner" aria-hidden="true" />
            ) : (
              <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle
                  cx="10"
                  cy="10"
                  r="5.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <circle cx="10" cy="10" r="1.5" fill="currentColor" />
                <path
                  d="M10 2v2m0 12v2M2 10h2m12 0h2"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            )}
            {locationStatus === "requesting"
              ? "Meminta lokasi..."
              : "Gunakan Lokasi Saya"}
          </button>
          <button
            className="manual-location-button"
            type="button"
            onClick={onChooseOriginManually}
          >
            Pilih titik di peta
          </button>
        </div>
        {locationError && (
          <p
            className={`location-message${locationStatus === "denied" ? " location-message-denied" : ""}`}
            role="alert"
          >
            {locationError}
          </p>
        )}
        {locationStatus === "success" && location && (
          <p
            className="location-message location-message-success"
            role="status"
          >
            Titik awal siap. Jarak yang ditampilkan adalah jarak langsung, bukan
            jarak rute.
          </p>
        )}
      </section>

      {selectedFacility && (
        <FacilityDetailPanel
          facility={selectedFacility}
          distanceMeters={selectedDistanceMeters}
          originAvailable={originAvailable}
          route={route}
          routeLoading={routeLoading}
          routeError={routeError}
          routeProfile={routeProfile}
          onRouteProfileChange={onRouteProfileChange}
          onShowRoute={onShowRoute}
          onClose={onCloseDetails}
          onCenterOnMap={onCenterFacility}
        />
      )}

      <div className="results-heading" id="hasil">
        <h2>Fasilitas sekitar</h2>
        <span>{loading ? "Memuat..." : `${facilities.length} ditemukan`}</span>
      </div>

      <div className="results-list" aria-live="polite">
        {loading && (
          <div className="state-card" role="status">
            <span className="loading-spinner" aria-hidden="true" />
            <span>Memuat database CSV fasilitas...</span>
          </div>
        )}

        {!loading && error && (
          <div className="state-card state-error" role="alert">
            <span className="state-icon" aria-hidden="true">
              !
            </span>
            <strong>Data belum dapat dimuat</strong>
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && facilities.length === 0 && (
          <div className="state-card">
            <span className="state-icon" aria-hidden="true">
              ⌕
            </span>
            <strong>Tidak ada hasil</strong>
            <span>Coba ubah kata kunci atau filter yang dipilih.</span>
          </div>
        )}

        {!loading &&
          !error &&
          facilities.map(({ facility, distanceMeters }) => (
            <FacilityCard
              key={facility.id}
              facility={facility}
              distanceMeters={distanceMeters}
              selected={selectedFacilityId === facility.id}
              onSelect={() => onSelectFacility(facility)}
              isAdmin={adminAccess.isAdmin}
              onEdit={() => onEditFacility(facility)}
              onDelete={() => onDeleteFacility(facility)}
            />
          ))}
      </div>

      <p className="data-note" id="tentang-data">
        <span className="data-note-dot" aria-hidden="true" />
        Sumber & status verifikasi dicantumkan pada panel detail setiap tempat
      </p>
    </aside>
  );
}
