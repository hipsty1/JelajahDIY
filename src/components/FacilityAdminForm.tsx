"use client";

import { useState, type FormEvent } from "react";
import { generateFacilityId, isValidVerificationDate } from "@/lib/facilities";
import { facilityCategoryPresentation } from "@/lib/facilityPresentation";
import {
  FACILITY_CATEGORIES,
  FACILITY_DISTRICTS,
  isFacilityCategory,
  isFacilityDistrict,
  isValidCoordinate,
  type Facility,
  type FacilityCategory,
  type FacilityDistrict,
  type FacilityVerificationStatus,
} from "@/types/facility";

interface FacilityAdminFormProps {
  facility: Facility | null;
  suggestedOrigin?: { latitude: number; longitude: number } | null;
  onSave: (facility: Facility) => Promise<void>;
  onCancel: () => void;
}

export default function FacilityAdminForm({
  facility,
  suggestedOrigin = null,
  onSave,
  onCancel,
}: FacilityAdminFormProps) {
  const [name, setName] = useState(facility?.name ?? "");
  const [category, setCategory] = useState<FacilityCategory>(
    facility?.category ?? "health",
  );
  const [subcategory, setSubcategory] = useState(facility?.subcategory ?? "");
  const [address, setAddress] = useState(facility?.address ?? "");
  const [district, setDistrict] = useState<FacilityDistrict>(
    facility?.district ?? "Kota Yogyakarta",
  );
  const [latitude, setLatitude] = useState(
    facility ? String(facility.latitude) : "",
  );
  const [longitude, setLongitude] = useState(
    facility ? String(facility.longitude) : "",
  );
  const [source, setSource] = useState(facility?.source ?? "");
  const [sourceUrl, setSourceUrl] = useState(facility?.sourceUrl ?? "");
  const [lastVerified, setLastVerified] = useState(
    facility?.lastVerified ?? "",
  );
  const [verificationStatus, setVerificationStatus] =
    useState<FacilityVerificationStatus>(
      facility?.verificationStatus ?? "unverified",
    );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const parsedLatitude = Number(latitude);
    const parsedLongitude = Number(longitude);
    if (!isValidCoordinate(parsedLatitude, parsedLongitude)) {
      setError("Latitude (-90..90) atau longitude (-180..180) tidak valid.");
      setSaving(false);
      return;
    }

    if (
      verificationStatus === "verified" &&
      (!lastVerified || !isValidVerificationDate(lastVerified))
    ) {
      setError(
        "Tanggal verifikasi valid (YYYY-MM-DD) wajib diisi untuk status terverifikasi.",
      );
      setSaving(false);
      return;
    }

    const trimmedName = name.trim();
    const nextFacility: Facility = {
      id: facility?.id ?? generateFacilityId(category, district, trimmedName),
      name: trimmedName,
      category,
      subcategory: subcategory.trim(),
      ...(address.trim() ? { address: address.trim() } : {}),
      district,
      latitude: parsedLatitude,
      longitude: parsedLongitude,
      source: source.trim(),
      ...(sourceUrl.trim() ? { sourceUrl: sourceUrl.trim() } : {}),
      ...(lastVerified ? { lastVerified } : {}),
      verificationStatus,
    };

    try {
      await onSave(nextFacility);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Fasilitas tidak dapat disimpan ke CSV.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="facility-admin-backdrop">
      <section
        className="facility-admin-dialog facility-editor-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="facility-editor-title"
      >
        <div className="facility-admin-dialog-heading">
          <div>
            <p className="eyebrow">Database CSV · Fasilitas publik</p>
            <h2 id="facility-editor-title">
              {facility ? "Edit fasilitas" : "Tambah fasilitas baru"}
            </h2>
          </div>
          <button
            className="facility-admin-close"
            type="button"
            onClick={onCancel}
            aria-label="Tutup formulir fasilitas"
            disabled={saving}
          >
            ×
          </button>
        </div>
        <form className="facility-editor-form" onSubmit={handleSubmit}>
          <label>
            Nama fasilitas
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Mis. Puskesmas Gondokusuman I"
              required
              maxLength={180}
            />
          </label>
          <div className="facility-editor-fields">
            <label>
              Kategori
              <select
                value={category}
                onChange={(event) => {
                  if (isFacilityCategory(event.currentTarget.value)) {
                    setCategory(event.currentTarget.value);
                  }
                }}
              >
                {FACILITY_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {facilityCategoryPresentation[value].label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Subkategori
              <input
                value={subcategory}
                onChange={(event) => setSubcategory(event.target.value)}
                placeholder="Rumah Sakit / Stasiun / Taman"
                required
                maxLength={120}
              />
            </label>
          </div>
          <label>
            Alamat (opsional)
            <input
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Jl. ..."
              maxLength={240}
            />
          </label>
          <label>
            Kabupaten / kota
            <select
              value={district}
              onChange={(event) => {
                if (isFacilityDistrict(event.currentTarget.value)) {
                  setDistrict(event.currentTarget.value);
                }
              }}
            >
              {FACILITY_DISTRICTS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <div className="facility-editor-fields">
            <label>
              Latitude
              <input
                type="number"
                min="-90"
                max="90"
                step="any"
                placeholder="-7.7956"
                value={latitude}
                onChange={(event) => setLatitude(event.target.value)}
                required
              />
            </label>
            <label>
              Longitude
              <input
                type="number"
                min="-180"
                max="180"
                step="any"
                placeholder="110.3695"
                value={longitude}
                onChange={(event) => setLongitude(event.target.value)}
                required
              />
            </label>
          </div>
          {suggestedOrigin && (
            <button
              className="admin-origin-fill-button"
              type="button"
              onClick={() => {
                setLatitude(suggestedOrigin.latitude.toFixed(6));
                setLongitude(suggestedOrigin.longitude.toFixed(6));
              }}
            >
              Gunakan titik aktif di peta (
              {suggestedOrigin.latitude.toFixed(5)},{" "}
              {suggestedOrigin.longitude.toFixed(5)})
            </button>
          )}
          <label>
            Sumber data
            <input
              value={source}
              onChange={(event) => setSource(event.target.value)}
              placeholder="Mis. Survei lapangan / Pemda DIY / Google Maps"
              required
              maxLength={180}
            />
          </label>
          <label>
            URL sumber (opsional)
            <input
              type="url"
              value={sourceUrl}
              onChange={(event) => setSourceUrl(event.target.value)}
              placeholder="https://"
            />
          </label>
          <div className="facility-editor-fields">
            <label>
              Status verifikasi
              <select
                value={verificationStatus}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (value === "verified" || value === "unverified") {
                    setVerificationStatus(value);
                    if (value === "verified" && !lastVerified) {
                      setLastVerified(new Date().toISOString().slice(0, 10));
                    }
                  }
                }}
              >
                <option value="unverified">Belum diverifikasi</option>
                <option value="verified">Terverifikasi</option>
              </select>
            </label>
            <label>
              Tanggal verifikasi
              <input
                type="date"
                value={lastVerified}
                onChange={(event) => setLastVerified(event.target.value)}
                required={verificationStatus === "verified"}
              />
            </label>
          </div>
          {error && (
            <p className="admin-access-error" role="alert">
              {error}
            </p>
          )}
          <div className="facility-editor-actions">
            <button
              className="guest-continue-button"
              type="button"
              onClick={onCancel}
              disabled={saving}
            >
              Batal
            </button>
            <button
              className="admin-submit-button"
              type="submit"
              disabled={saving}
            >
              {saving ? "Menyimpan ke CSV..." : "Simpan ke CSV"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
