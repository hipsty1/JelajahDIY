"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { loadFacilitiesWithReport } from "@/lib/facilityRepository";
import type { FacilityDatasetReport } from "@/lib/facilities";
import {
  createCompositionGradient,
  facilityCategoryPresentation,
} from "@/lib/facilityPresentation";
import {
  aggregateFacilityStatistics,
  filterFacilities,
} from "@/lib/facilityStatistics";
import {
  FACILITY_CATEGORIES,
  FACILITY_DISTRICTS,
  isFacilityCategory,
  isFacilityDistrict,
  type FacilityCategory,
  type FacilityDistrict,
} from "@/types/facility";

export default function DistributionDashboard() {
  const [report, setReport] = useState<FacilityDatasetReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<FacilityCategory | "all">("all");
  const [district, setDistrict] = useState<FacilityDistrict | "all">("all");

  useEffect(() => {
    let active = true;
    loadFacilitiesWithReport()
      .then((result) => {
        if (active) {
          setReport(result);
          setLoading(false);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Database CSV fasilitas tidak dapat dimuat.",
          );
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const facilities = report?.facilities ?? [];
    const filtered = filterFacilities(facilities, { category, district });
    const aggregate = aggregateFacilityStatistics(filtered);
    const byCategory = FACILITY_CATEGORIES.map((value) => ({
      category: value,
      label: facilityCategoryPresentation[value].label,
      color: facilityCategoryPresentation[value].color,
      count: aggregate.byCategory[value],
    }));
    const byDistrict = FACILITY_DISTRICTS.map((name) => ({
      name,
      count: aggregate.byDistrict[name],
    }));
    return {
      filtered,
      byCategory,
      byDistrict,
      byVerification: aggregate.byVerification,
      maxDistrictCount: Math.max(1, ...byDistrict.map((item) => item.count)),
      compositionGradient: createCompositionGradient(
        byCategory,
        filtered.length,
      ),
    };
  }, [category, district, report]);

  return (
    <main className="distribution-page">
      <section className="distribution-intro">
        <div>
          <div className="distribution-kicker">
            <span className="distribution-kicker-mark" aria-hidden="true">
              ↗
            </span>
            <p className="eyebrow">
              Jelajah data CSV · Daerah Istimewa Yogyakarta
            </p>
          </div>
          <h1>Persebaran Fasilitas</h1>
          <p>
            Baca komposisi dan cakupan fasilitas langsung dari database CSV
            aktif. Semua angka dihitung dinamis dari baris yang lolos validasi.
          </p>
        </div>
        <span className="distribution-live-badge">
          <span aria-hidden="true" />
          Database CSV aktif
        </span>
      </section>

      {loading && (
        <div className="distribution-state" role="status">
          <span className="loading-spinner" aria-hidden="true" />
          <span>Memuat dan memvalidasi database CSV...</span>
        </div>
      )}

      {!loading && error && (
        <div
          className="distribution-state distribution-state-error"
          role="alert"
        >
          <strong>Analisis belum dapat dimuat</strong>
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && report && (
        <>
          <section
            className="distribution-insight-banner"
            aria-label="Catatan dataset"
          >
            <div className="distribution-insight-icon" aria-hidden="true">
              i
            </div>
            <div>
              <strong>Terhubung langsung ke public/data/facilities.csv</strong>
              <p>
                Setiap fasilitas yang ditambah atau diperbarui melalui menu
                Admin pada halaman peta otomatis tercermin pada grafik ini.
              </p>
            </div>
            <Link href="/tentang-data">
              Tentang data <span aria-hidden="true">→</span>
            </Link>
          </section>

          <section
            className="distribution-filters"
            aria-label="Filter analisis"
          >
            <div className="distribution-filter-title">
              <span className="filter-glyph" aria-hidden="true">
                ⌕
              </span>
              <div>
                <strong>Sesuaikan analisis</strong>
                <span>Pilih kategori atau kabupaten/kota</span>
              </div>
            </div>
            <label>
              <span>Kategori</span>
              <select
                value={category}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setCategory(isFacilityCategory(value) ? value : "all");
                }}
              >
                <option value="all">Semua kategori</option>
                {FACILITY_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {facilityCategoryPresentation[value].label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Kabupaten / kota</span>
              <select
                value={district}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setDistrict(isFacilityDistrict(value) ? value : "all");
                }}
              >
                <option value="all">Semua wilayah</option>
                {FACILITY_DISTRICTS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {(category !== "all" || district !== "all") && (
              <button
                className="distribution-reset"
                type="button"
                onClick={() => {
                  setCategory("all");
                  setDistrict("all");
                }}
              >
                Reset filter
              </button>
            )}
          </section>

          {report.invalidRecords.length > 0 && (
            <p className="distribution-validation-note" role="status">
              {report.invalidRecords.length} baris CSV tidak valid dikecualikan.
              Statistik hanya menggunakan {report.facilities.length} baris
              valid.
            </p>
          )}

          <section className="distribution-summary" aria-label="Ringkasan">
            <article className="distribution-total-card">
              <span
                className="distribution-stat-icon stat-icon-teal"
                aria-hidden="true"
              >
                ⌖
              </span>
              <div>
                <span>Total baris CSV valid</span>
                <strong>{report.facilities.length}</strong>
                <small>Seluruh dataset aktif</small>
              </div>
            </article>
            <article className="distribution-total-card">
              <span
                className="distribution-stat-icon stat-icon-indigo"
                aria-hidden="true"
              >
                ◉
              </span>
              <div>
                <span>Sesuai filter aktif</span>
                <strong>{stats.filtered.length}</strong>
                <small>
                  {stats.byVerification.verified} terverifikasi ·{" "}
                  {stats.byVerification.unverified} belum diverifikasi
                </small>
              </div>
            </article>
          </section>

          {stats.filtered.length === 0 ? (
            <div className="distribution-state distribution-empty">
              <strong>Tidak ada fasilitas untuk filter ini</strong>
              <span>Ubah atau reset filter untuk melihat ringkasan lainnya.</span>
            </div>
          ) : (
            <div className="distribution-grid">
              <section
                className="distribution-card"
                aria-labelledby="category-count-title"
              >
                <div className="distribution-card-heading">
                  <div>
                    <p className="eyebrow">Ringkasan kategori</p>
                    <h2 id="category-count-title">Komposisi Fasilitas</h2>
                  </div>
                  <span>{stats.filtered.length} fasilitas</span>
                </div>
                <div
                  className="composition-donut"
                  role="img"
                  aria-label={stats.byCategory
                    .map(
                      (item) =>
                        `${item.label} ${item.count} (${Math.round((item.count / stats.filtered.length) * 100)}%)`,
                    )
                    .join(", ")}
                  style={{ background: stats.compositionGradient }}
                >
                  <span className="composition-donut-center">
                    <strong>{stats.filtered.length}</strong>
                    <small>fasilitas</small>
                  </span>
                </div>
                <div className="category-stat-list">
                  {stats.byCategory.map((item) => {
                    const percentage =
                      stats.filtered.length === 0
                        ? 0
                        : (item.count / stats.filtered.length) * 100;
                    return (
                      <div className="category-stat" key={item.category}>
                        <span
                          className="category-stat-dot"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        <span>{item.label}</span>
                        <strong>{item.count}</strong>
                        <small>{percentage.toFixed(1)}%</small>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section
                className="distribution-card"
                aria-labelledby="district-count-title"
              >
                <div className="distribution-card-heading">
                  <div>
                    <p className="eyebrow">Distribusi wilayah</p>
                    <h2 id="district-count-title">
                      Fasilitas per Kabupaten/Kota
                    </h2>
                  </div>
                </div>
                <div
                  className="district-chart"
                  role="img"
                  aria-label={stats.byDistrict
                    .map((item) => `${item.name}: ${item.count} fasilitas`)
                    .join(", ")}
                >
                  {stats.byDistrict.map((item) => (
                    <div className="district-bar-row" key={item.name}>
                      <span className="district-bar-label">{item.name}</span>
                      <span className="district-bar-track" aria-hidden="true">
                        <span
                          className="district-bar-fill"
                          style={{
                            width: `${(item.count / stats.maxDistrictCount) * 100}%`,
                          }}
                        />
                      </span>
                      <strong>{item.count}</strong>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          <p className="distribution-method" id="metode">
            <strong>Metode penghitungan</strong>
            <span>
              Satu baris CSV valid dengan ID unik dihitung satu kali. Filter
              diterapkan sebelum agregasi kategori dan wilayah; persentase
              kategori memakai jumlah record terfilter sebagai penyebut. Kelima
              wilayah DIY tetap ditampilkan termasuk nilai nol.
            </span>
          </p>
        </>
      )}
    </main>
  );
}
