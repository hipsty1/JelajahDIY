"use client";

import { useState, type FormEvent } from "react";

export interface FacilityAdminAccessProps {
  configured: boolean;
  sessionError: string | null;
  loading: boolean;
  isAdmin: boolean;
  email: string | null;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onAddFacility: () => void;
}

export default function FacilityAdminAccess({
  configured,
  sessionError,
  loading,
  isAdmin,
  email,
  onSignIn,
  onSignOut,
  onAddFacility,
}: FacilityAdminAccessProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await onSignIn(loginEmail.trim(), password);
      setPassword("");
      setDialogOpen(false);
    } catch (cause) {
      setMessage(
        cause instanceof Error ? cause.message : "Login admin gagal.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await onSignOut();
    } catch (cause) {
      setMessage(
        cause instanceof Error ? cause.message : "Gagal keluar dari akun.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="admin-access-panel" aria-label="Mode akses">
        <div className="admin-access-copy">
          <span className={isAdmin ? "admin-mode-badge" : "guest-mode-badge"}>
            {loading
              ? "Memeriksa sesi..."
              : isAdmin
                ? "Mode admin · CSV"
                : "Mode tamu"}
          </span>
          <p>{isAdmin ? email : "Peta dapat dijelajahi tanpa akun."}</p>
        </div>
        {isAdmin ? (
          <div className="admin-access-actions">
            <button
              className="admin-add-button"
              type="button"
              onClick={onAddFacility}
            >
              + Tambah fasilitas
            </button>
            <button
              className="admin-signout-button"
              type="button"
              onClick={handleSignOut}
              disabled={busy}
            >
              Keluar
            </button>
          </div>
        ) : (
          <button
            className="admin-login-button"
            type="button"
            onClick={() => {
              setMessage(null);
              setDialogOpen(true);
            }}
          >
            Masuk admin
          </button>
        )}
      </section>

      {(sessionError || message) && !dialogOpen && (
        <p className="admin-access-error" role="alert">
          {message ?? sessionError}
        </p>
      )}

      {dialogOpen && (
        <div className="facility-admin-backdrop">
          <section
            className="facility-admin-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-login-title"
          >
            <div className="facility-admin-dialog-heading">
              <div>
                <p className="eyebrow">Akses pengelola CSV</p>
                <h2 id="admin-login-title">Masuk sebagai admin</h2>
              </div>
              <button
                className="facility-admin-close"
                type="button"
                onClick={() => setDialogOpen(false)}
                aria-label="Tutup login admin"
              >
                ×
              </button>
            </div>
            <p className="facility-admin-dialog-description">
              Admin dapat menambah, mengubah, dan menghapus fasilitas langsung
              pada database <code>public/data/facilities.csv</code>.
            </p>

            {!configured ? (
              <p className="admin-configuration-note" role="status">
                Kredensial admin belum diatur pada server ini. Tambahkan{" "}
                <code>ADMIN_EMAIL</code>, <code>ADMIN_PASSWORD</code>, dan{" "}
                <code>ADMIN_SESSION_SECRET</code> di Environment Variables
                Vercel atau <code>.env.local</code>.
              </p>
            ) : (
              <form className="admin-login-form" onSubmit={handleLogin}>
                <label>
                  Email admin
                  <input
                    type="email"
                    autoComplete="username"
                    value={loginEmail}
                    onChange={(event) => setLoginEmail(event.target.value)}
                    required
                  />
                </label>
                <label>
                  Kata sandi
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </label>
                {message && (
                  <p className="admin-access-error" role="alert">
                    {message}
                  </p>
                )}
                <button
                  className="admin-submit-button"
                  type="submit"
                  disabled={busy}
                >
                  {busy ? "Memeriksa..." : "Masuk ke mode admin"}
                </button>
              </form>
            )}

            <button
              className="guest-continue-button"
              type="button"
              onClick={() => setDialogOpen(false)}
            >
              Lanjutkan sebagai tamu
            </button>
          </section>
        </div>
      )}
    </>
  );
}
