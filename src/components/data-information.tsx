"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  FACILITY_CSV_HEADERS,
  type FacilityDatasetReport,
} from "@/lib/facilities";
import { loadFacilitiesWithReport } from "@/lib/facilityRepository";
import { aggregateFacilityStatistics } from "@/lib/facilityStatistics";

export default function DataInformation() {
  const [report, setReport] = useState<FacilityDatasetReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadFacilitiesWithReport()
      .then((result) => {
        if (active) {
          setReport(result);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Database CSV fasilitas tidak dapat dimuat.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const verificationStats = report
    ? aggregateFacilityStatistics(report.facilities).byVerification
    : null;

  return (
    <main className="data-page">
      <section className="data-hero">
        <div className="data-hero-copy">
          <p className="eyebrow">Transparansi & penyimpanan CSV</p>
          <h1>Tentang Data</h1>
          <p>
            Jelajah DIY menyimpan seluruh data fasilitas publik secara ringkas
            dalam satu berkas CSV (<code>public/data/facilities.csv</code>) yang
            mudah diperiksa di spreadsheet maupun dikelola langsung lewat menu
            Admin.
          </p>
        </div>
        <div className="data-hero-stamp" aria-hidden="true">
          <span>DIY</span>
          <strong>
            DATA
            <br />
            CSV
          </strong>
          <i />
        </div>
      </section>

      {error && (
        <div className="data-load-state data-load-error" role="alert">
          <strong>Ringkasan dataset belum dapat dimuat</strong>
          <span>{error}</span>
        </div>
      )}
      {!report && !error && (
        <div className="data-load-state" role="status">
          <span className="loading-spinner" aria-hidden="true" />
          <span>Memuat dan memvalidasi database CSV aktif...</span>
        </div>
      )}

      {report && verificationStats && (
        <>
          <section
            className="data-quality-grid"
            aria-label="Ringkasan kualitas dataset"
          >
            <article className="data-quality-card">
              <span
                className="data-quality-symbol quality-symbol-teal"
                aria-hidden="true"
              >
                ✓
              </span>
              <div>
                <span>Baris CSV valid</span>
                <strong>{report.facilities.length}</strong>
                <small>Dari {report.totalRows} baris data di CSV</small>
              </div>
            </article>
            <article className="data-quality-card">
              <span
                className="data-quality-symbol quality-symbol-indigo"
                aria-hidden="true"
              >
                ⌖
              </span>
              <div>
                <span>Status terverifikasi</span>
                <strong>{verificationStats.verified}</strong>
                <small>
                  {verificationStats.unverified} baris berstatus belum
                  diverifikasi
                </small>
              </div>
            </article>
            <article
              className={`data-quality-card${report.invalidRecords.length > 0 ? " data-quality-warning" : ""}`}
            >
              <span
                className="data-quality-symbol quality-symbol-amber"
                aria-hidden="true"
              >
                !
              </span>
              <div>
                <span>Baris dikecualikan</span>
                <strong>{report.invalidRecords.length}</strong>
                <small>Format koordinat/kategori salah atau ID duplikat</small>
              </div>
            </article>
          </section>

          <section className="data-content-grid">
            <article className="data-info-card">
              <div className="data-card-heading">
                <span
                  className="data-card-icon data-card-icon-teal"
                  aria-hidden="true"
                >
                  ◎
                </span>
                <div>
                  <p className="eyebrow">Penyimpanan ringan</p>
                  <h2>Database Berbasis CSV</h2>
                </div>
              </div>
              <p>
                Seluruh fasilitas disimpan di{" "}
                <a href="/data/facilities.csv" download>
                  facilities.csv
                </a>{" "}
                menggunakan 12 kolom standar:{" "}
                <code>{FACILITY_CSV_HEADERS.join(", ")}</code>. Format RFC-4180
                menjaga tanda koma pada alamat tetap aman.
              </p>
            </article>

            <article className="data-info-card">
              <div className="data-card-heading">
                <span
                  className="data-card-icon data-card-icon-indigo"
                  aria-hidden="true"
                >
                  ⌖
                </span>
                <div>
                  <p className="eyebrow">Cakupan wilayah</p>
                  <h2>5 Kabupaten & Kota DIY</h2>
                </div>
              </div>
              <p>
                Data awal mencakup fasilitas utama kesehatan, transportasi
                (stasiun, terminal, bandara), serta ruang publik (alun-alun dan
                taman) yang tersebar di Kota Yogyakarta, Sleman, Bantul, Kulon
                Progo, dan Gunungkidul dengan koordinat akurat.
              </p>
            </article>

            <article className="data-info-card">
              <div className="data-card-heading">
                <span
                  className="data-card-icon data-card-icon-teal"
                  aria-hidden="true"
                >
                  ∑
                </span>
                <div>
                  <p className="eyebrow">Kelola & validasi</p>
                  <h2>CRUD Admin Tervalidasi</h2>
                </div>
              </div>
              <p>
                Pengelola dapat masuk ke <strong>Mode Admin</strong> di halaman
                Peta untuk menambah, mengedit, atau menghapus fasilitas. Server
                memeriksa sesi admin dan memvalidasi rentang koordinat, wilayah,
                kategori, serta tanggal verifikasi sebelum menulis ke CSV.
              </p>
            </article>
          </section>

          <aside className="data-next-step">
            <div>
              <p className="eyebrow">Eksplorasi & kelola</p>
              <strong>
                Ingin menambah fasilitas baru atau melihat grafik wilayah?
              </strong>
              <p>
                Gunakan tombol Masuk Admin di halaman Peta untuk menambah titik
                baru, atau buka halaman Persebaran untuk analisis komposisi.
              </p>
            </div>
            <Link href="/sebaran">
              Lihat analisis persebaran <span aria-hidden="true">→</span>
            </Link>
          </aside>
        </>
      )}
    </main>
  );
}
