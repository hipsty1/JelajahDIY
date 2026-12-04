"use client";

import { useEffect, useState } from "react";
import { isRecord } from "@/types/facility";

interface SessionPayload {
  configured: boolean;
  isAdmin: boolean;
  email: string | null;
}

export default function useAdminSession() {
  const [configured, setConfigured] = useState(true);
  const [email, setEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/admin/session", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as SessionPayload;
      })
      .then((data) => {
        if (!active) {
          return;
        }
        setConfigured(Boolean(data.configured));
        setIsAdmin(Boolean(data.isAdmin));
        setEmail(data.email ?? null);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (!active) {
          return;
        }
        setSessionError(
          `Sesi admin tidak dapat diperiksa: ${
            cause instanceof Error ? cause.message : "permintaan gagal."
          }`,
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = async (loginEmail: string, password: string) => {
    const response = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: loginEmail, password }),
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const errorMessage =
        isRecord(payload) && typeof payload.error === "string"
          ? payload.error
          : "Login admin gagal.";
      throw new Error(errorMessage);
    }

    const sessionEmail =
      isRecord(payload) && typeof payload.email === "string"
        ? payload.email
        : loginEmail;
    setIsAdmin(true);
    setEmail(sessionEmail);
    setSessionError(null);
  };

  const signOut = async () => {
    const response = await fetch("/api/admin/session", { method: "DELETE" });
    if (!response.ok) {
      throw new Error("Gagal keluar dari mode admin.");
    }
    setIsAdmin(false);
    setEmail(null);
  };

  return {
    configured,
    email,
    isAdmin,
    loading,
    sessionError,
    signIn,
    signOut,
  };
}
