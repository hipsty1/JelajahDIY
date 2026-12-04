import { connection } from "next/server";
import { validateFacilityInput } from "@/lib/facilities";
import { getAdminSession } from "@/lib/server/adminAuth";
import {
  addFacilityToCsv,
  deleteFacilityFromCsv,
  readFacilitiesReportFromDisk,
  updateFacilityInCsv,
} from "@/lib/server/csvStore";

export async function GET() {
  await connection();
  try {
    const report = await readFacilitiesReportFromDisk();
    const sortedFacilities = [...report.facilities].sort((a, b) =>
      a.name.localeCompare(b.name, "id"),
    );
    return Response.json(
      {
        facilities: sortedFacilities,
        invalidRecords: report.invalidRecords,
        totalRows: report.totalRows,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (cause) {
    return Response.json(
      {
        error:
          cause instanceof Error
            ? cause.message
            : "Gagal membaca database CSV fasilitas.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return Response.json(
      { error: "Sesi admin diperlukan untuk menambah fasilitas." },
      { status: 401 },
    );
  }

  try {
    const payload: unknown = await request.json();
    const facility = validateFacilityInput(payload);
    const saved = await addFacilityToCsv(facility);
    return Response.json({ facility: saved }, { status: 201 });
  } catch (cause) {
    return Response.json(
      {
        error:
          cause instanceof Error
            ? cause.message
            : "Gagal menambahkan fasilitas ke CSV.",
      },
      { status: 400 },
    );
  }
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return Response.json(
      { error: "Sesi admin diperlukan untuk mengubah fasilitas." },
      { status: 401 },
    );
  }

  try {
    const payload: unknown = await request.json();
    const facility = validateFacilityInput(payload);
    const saved = await updateFacilityInCsv(facility);
    return Response.json({ facility: saved });
  } catch (cause) {
    return Response.json(
      {
        error:
          cause instanceof Error
            ? cause.message
            : "Gagal memperbarui fasilitas pada CSV.",
      },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getAdminSession();
  if (!session.isAdmin) {
    return Response.json(
      { error: "Sesi admin diperlukan untuk menghapus fasilitas." },
      { status: 401 },
    );
  }

  const id = new URL(request.url).searchParams.get("id")?.trim();
  if (!id) {
    return Response.json(
      { error: "ID fasilitas yang akan dihapus wajib disertakan." },
      { status: 400 },
    );
  }

  try {
    await deleteFacilityFromCsv(id);
    return Response.json({ deletedId: id });
  } catch (cause) {
    return Response.json(
      {
        error:
          cause instanceof Error
            ? cause.message
            : "Gagal menghapus fasilitas dari CSV.",
      },
      { status: 404 },
    );
  }
}
