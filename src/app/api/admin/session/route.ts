import { isRecord } from "@/types/facility";
import {
  clearAdminSessionCookie,
  getAdminSession,
  isAdminAuthConfigured,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from "@/lib/server/adminAuth";

export async function GET() {
  const session = await getAdminSession();
  return Response.json(session, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json(
      {
        error:
          "Kredensial admin belum diatur. Isi ADMIN_EMAIL, ADMIN_PASSWORD, dan ADMIN_SESSION_SECRET di .env.local.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 },
    );
  }

  const email =
    isRecord(body) && typeof body.email === "string" ? body.email : "";
  const password =
    isRecord(body) && typeof body.password === "string" ? body.password : "";

  if (!email.trim() || !password) {
    return Response.json(
      { error: "Email dan kata sandi wajib diisi." },
      { status: 400 },
    );
  }

  const verified = verifyAdminCredentials(email, password);
  if (!verified) {
    return Response.json(
      { error: "Email atau kata sandi admin tidak sesuai." },
      { status: 401 },
    );
  }

  await setAdminSessionCookie(verified.email);
  return Response.json({
    configured: true,
    isAdmin: true,
    email: verified.email,
  });
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return Response.json({
    configured: isAdminAuthConfigured(),
    isAdmin: false,
    email: null,
  });
}
