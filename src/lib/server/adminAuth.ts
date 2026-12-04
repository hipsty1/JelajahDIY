import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const SESSION_COOKIE_NAME = "jelajah_admin_session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 12; // 12 jam

interface AdminEnvConfig {
  email: string;
  password: string;
  secret: string;
}

function getAdminConfig(): AdminEnvConfig | null {
  const email = process.env.ADMIN_EMAIL?.trim() ?? "";
  const password = process.env.ADMIN_PASSWORD?.trim() ?? "";
  const secret = process.env.ADMIN_SESSION_SECRET?.trim() ?? "";
  if (!email || !password || !secret) {
    return null;
  }
  return { email, password, secret };
}

export function isAdminAuthConfigured(): boolean {
  return getAdminConfig() !== null;
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

function signPayload(payloadBase64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadBase64).digest("base64url");
}

function createSessionToken(email: string, secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + SESSION_DURATION_MS }),
    "utf8",
  ).toString("base64url");
  const signature = signPayload(payload, secret);
  return `${payload}.${signature}`;
}

function verifySessionToken(token: string): { email: string } | null {
  const config = getAdminConfig();
  if (!config) {
    return null;
  }

  const separator = token.indexOf(".");
  if (separator <= 0) {
    return null;
  }
  const payloadPart = token.slice(0, separator);
  const signaturePart = token.slice(separator + 1);
  const expectedSignature = signPayload(payloadPart, config.secret);

  if (!safeEqualText(signaturePart, expectedSignature)) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8"),
    );
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("email" in parsed) ||
      typeof parsed.email !== "string" ||
      !("exp" in parsed) ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    if (parsed.email.toLowerCase() !== config.email.toLowerCase()) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export function verifyAdminCredentials(
  email: string,
  password: string,
): { email: string } | null {
  const config = getAdminConfig();
  if (!config) {
    return null;
  }
  const emailMatches = safeEqualText(
    email.trim().toLowerCase(),
    config.email.toLowerCase(),
  );
  const passwordMatches = safeEqualText(password, config.password);
  if (!emailMatches || !passwordMatches) {
    return null;
  }
  return { email: config.email };
}

export async function getAdminSession(): Promise<{
  configured: boolean;
  isAdmin: boolean;
  email: string | null;
}> {
  const configured = isAdminAuthConfigured();
  if (!configured) {
    return { configured: false, isAdmin: false, email: null };
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return { configured: true, isAdmin: false, email: null };
  }
  const verified = verifySessionToken(rawToken);
  if (!verified) {
    return { configured: true, isAdmin: false, email: null };
  }
  return { configured: true, isAdmin: true, email: verified.email };
}

export async function setAdminSessionCookie(email: string): Promise<void> {
  const config = getAdminConfig();
  if (!config) {
    throw new Error("Kredensial admin pada .env.local belum dikonfigurasi.");
  }
  const cookieStore = await cookies();
  cookieStore.set(
    SESSION_COOKIE_NAME,
    createSessionToken(email, config.secret),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(SESSION_DURATION_MS / 1000),
    },
  );
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}
