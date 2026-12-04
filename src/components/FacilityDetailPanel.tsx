"use client";

import { useEffect, useRef } from "react";
import { formatDistance } from "@/lib/distance";
import { facilityCategoryPresentation } from "@/lib/facilityPresentation";
import {
  isDirectionsProfile,
  type DirectionsProfile,
  type DirectionsRoute,
} from "@/lib/mapboxDirections";
import type { Facility } from "@/types/facility";

interface FacilityDetailPanelProps {
  facility: Facility;
  distanceMeters: number | null;
  originAvailable: boolean;
  route: DirectionsRoute | null;
  routeLoading: boolean;
  routeError: string | null;
  routeProfile: DirectionsProfile;
  onRouteProfileChange: (profile: DirectionsProfile) => void;
  onShowRoute: () => void;
  onClose: () => void;
  onCenterOnMap: () => void;
}

export default function FacilityDetailPanel({
  facility,
  distanceMeters,
  originAvailable,
  route,
  routeLoading,
  routeError,
  routeProfile,
  onRouteProfileChange,
  onShowRoute,
  onClose,
  onCenterOnMap,
}: FacilityDetailPanelProps) {
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const panel = panelRef.current;
    const sidebar = panel?.closest<HTMLElement>(".sidebar");
    if (!panel || !sidebar) {
      return;
    }
    const targetTop = Math.max(0, panel.offsetTop - 12);
    sidebar.scrollTo({ top: targetTop, behavior: "smooth" });
  }, [facility.id]);

  return (
    <section
      ref={panelRef}
      className="facility-detail-panel"
      aria-labelledby="facility-detail-title"
      aria-busy={routeLoading}
    >
      <div className="facility-detail-heading">
        <div>
          <p className="facility-detail-eyebrow">Detail fasilitas</p>
          <h2 id="facility-detail-title">{facility.name}</h2>
        </div>
        <button
          className="facility-detail-close"
          type="button"
          onClick={onClose}
          aria-label="Tutup detail fasilitas"
          title="Tutup detail"
        >
          ×
        </button>
      </div>

      <dl className="facility-detail-list">
        <div>
          <dt>Kategori</dt>
          <dd>
            {facilityCategoryPresentation[facility.category].label} ·{" "}
            {facility.subcategory}
          </dd>
        </div>
        <div>
          <dt>Kabupaten / kota</dt>
          <dd>{facility.district}</dd>
        </div>
        {facility.address && (
          <div>
            <dt>Alamat</dt>
            <dd>{facility.address}</dd>
          </div>
        )}
        <div>
          <dt>Koordinat</dt>
          <dd>
            {facility.latitude.toFixed(6)}, {facility.longitude.toFixed(6)}
            {" · "}
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${facility.latitude}%2C${facility.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Maps
              <span className="visually-hidden"> (tab baru)</span>
            </a>
          </dd>
        </div>
        <div>
          <dt>Sumber data</dt>
          <dd>
            {facility.sourceUrl ? (
              <a
                href={facility.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {facility.source}
              </a>
            ) : (
              facility.source
            )}
          </dd>
        </div>
        <div>
          <dt>Verifikasi</dt>
          <dd>
            {facility.verificationStatus === "verified"
              ? `Terverifikasi${facility.lastVerified ? ` (${facility.lastVerified})` : ""}`
              : "Belum diverifikasi"}
          </dd>
        </div>
        {distanceMeters !== null && (
          <div>
            <dt>Jarak langsung</dt>
            <dd>{formatDistance(distanceMeters)}</dd>
          </div>
        )}
      </dl>

      <div className="facility-detail-actions">
        <button
          className="facility-center-button"
          type="button"
          onClick={onCenterOnMap}
        >
          Pusatkan di Peta
        </button>
        <button
          className="facility-route-button"
          type="button"
          onClick={onShowRoute}
          disabled={routeLoading || !originAvailable}
        >
          {routeLoading ? "Memuat rute..." : "Tampilkan Rute"}
        </button>
      </div>
      <label className="route-profile-label">
        <span>Moda perjalanan</span>
        <select
          value={routeProfile}
          onChange={(event) => {
            const profile = event.currentTarget.value;
            if (isDirectionsProfile(profile)) {
              onRouteProfileChange(profile);
            }
          }}
        >
          <option value="driving">Berkendara</option>
          <option value="walking">Berjalan kaki</option>
          <option value="cycling">Bersepeda</option>
        </select>
      </label>
      {!originAvailable && (
        <p className="facility-route-message" role="status">
          Tentukan titik awal dengan GPS atau pilih titik manual sebelum meminta
          rute.
        </p>
      )}
      {routeError && (
        <p className="facility-route-error" role="alert">
          {routeError}
        </p>
      )}
      {route && (
        <div className="route-summary" role="status">
          <strong>Informasi rute</strong>
          <span>Jarak rute: {formatDistance(route.distanceMeters)}</span>
          <span>Estimasi durasi: {formatDuration(route.durationSeconds)}</span>
          <span>Moda: {profileLabel(route.profile)}</span>
          <span className="route-disclaimer">
            Jarak dan durasi rute berbeda dari jarak langsung Haversine.
          </span>
        </div>
      )}
    </section>
  );
}

function profileLabel(profile: DirectionsProfile): string {
  switch (profile) {
    case "driving":
      return "Berkendara";
    case "walking":
      return "Berjalan kaki";
    case "cycling":
      return "Bersepeda";
  }
}

function formatDuration(seconds: number): string {
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes} menit`;
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours} jam` : `${hours} jam ${minutes} menit`;
}
