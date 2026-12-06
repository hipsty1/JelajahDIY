import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import fsPromises from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import typescript from "typescript";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));

function loadTypeScriptModule(relativePath, dependencies = {}) {
  const filename = path.resolve(testDirectory, "..", relativePath);
  const source = readFileSync(filename, "utf8");
  const { outputText } = typescript.transpileModule(source, {
    compilerOptions: {
      module: typescript.ModuleKind.CommonJS,
      target: typescript.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  });
  const loadedModule = { exports: {} };
  new Function("module", "exports", "require", outputText)(
    loadedModule,
    loadedModule.exports,
    (specifier) => {
      if (Object.hasOwn(dependencies, specifier)) {
        return dependencies[specifier];
      }
      throw new Error(`Unsupported test dependency: ${specifier}`);
    },
  );
  return loadedModule.exports;
}

const facilityTypes = loadTypeScriptModule("src/types/facility.ts");
const { formatDistance, haversineDistance } = loadTypeScriptModule(
  "src/lib/distance.ts",
  { "../types/facility": facilityTypes },
);
const { aggregateFacilityStatistics, filterFacilities } = loadTypeScriptModule(
  "src/lib/facilityStatistics.ts",
  { "../types/facility": facilityTypes },
);
const facilitiesModule = loadTypeScriptModule("src/lib/facilities.ts", {
  "../types/facility": facilityTypes,
});
const {
  facilitiesToGeoJSON,
  parseFacilitiesCsvWithReport,
  serializeFacilitiesToCsv,
} = facilitiesModule;
const csvStore = loadTypeScriptModule("src/lib/server/csvStore.ts", {
  "node:fs/promises": fsPromises,
  "node:os": os,
  "node:path": path,
  "../facilities": facilitiesModule,
  "../../types/facility": facilityTypes,
});
const { fetchMapboxRoute } = loadTypeScriptModule(
  "src/lib/mapboxDirections.ts",
  { "../types/facility": facilityTypes },
);
const {
  createCompositionGradient,
  facilityCategoryColorMatchExpression,
  facilityCategoryPresentation,
} = loadTypeScriptModule("src/lib/facilityPresentation.ts", {
  "../types/facility": facilityTypes,
});

const sampleCsv = [
  "id,name,category,subcategory,address,district,latitude,longitude,source,sourceUrl,lastVerified,verificationStatus",
  'facility-1,Klinik Sehat,health,Klinik,"Jl. Kaliurang KM 5, Depok, Sleman",Sleman,-7.76,110.37,Survei Tim,,2026-12-01,verified',
  'facility-2,Halte Utama,transport,Halte,"Jl. Parangtritis, Bantul",Bantul,-7.89,110.33,Dishub,,,unverified',
  'facility-3,Taman Kota,public-space,Taman,"Jl. Magelang, Sleman",Sleman,-7.72,110.36,Pemkab,,,unverified',
].join("\n");

test("Haversine returns known distances and handles identical and antipodal points", () => {
  assert.equal(haversineDistance(0, 0, 0, 0), 0);
  assert.ok(Math.abs(haversineDistance(0, 0, 0, 1) - 111_194.9) < 1);
  assert.ok(Math.abs(haversineDistance(0, 0, 0, 180) - 20_015_086.8) < 1);
  assert.equal(formatDistance(999), "999 m");
  assert.equal(formatDistance(1_000), "1.0 km");
});

test("Haversine rejects invalid or non-finite coordinates", () => {
  assert.throws(() => haversineDistance(91, 0, 0, 0), RangeError);
  assert.throws(() => haversineDistance(0, Number.NaN, 0, 0), RangeError);
  assert.throws(
    () => haversineDistance(0, 0, 0, Number.POSITIVE_INFINITY),
    RangeError,
  );
});

test("facility filters are case-insensitive and combine category and district", () => {
  const { facilities } = parseFacilitiesCsvWithReport(sampleCsv);
  assert.deepEqual(
    filterFacilities(facilities, { nameQuery: "kLiNiK" }).map((item) => item.id),
    ["facility-1"],
  );
  assert.deepEqual(
    filterFacilities(facilities, {
      nameQuery: "a",
      category: "transport",
      district: "Bantul",
    }).map((item) => item.id),
    ["facility-2"],
  );
  assert.deepEqual(
    filterFacilities(facilities, { category: "health", district: "Bantul" }),
    [],
  );
});

test("statistics include each valid record once and track verification counts", () => {
  const { facilities } = parseFacilitiesCsvWithReport(sampleCsv);
  const result = aggregateFacilityStatistics(facilities);
  assert.equal(result.total, 3);
  assert.deepEqual(result.byCategory, {
    health: 1,
    transport: 1,
    "public-space": 1,
  });
  assert.equal(result.byDistrict.Sleman, 2);
  assert.equal(result.byDistrict["Kota Yogyakarta"], 0);
  assert.deepEqual(result.byVerification, { verified: 1, unverified: 2 });
});

test("CSV parser and serializer preserve quoted commas and escaped quotes", () => {
  const { facilities } = parseFacilitiesCsvWithReport(sampleCsv);
  facilities[0].address = 'Jl. "Malioboro" No.1, Gedongtengen, Yogyakarta';
  const serialized = serializeFacilitiesToCsv(facilities);
  const reparsed = parseFacilitiesCsvWithReport(serialized);
  assert.equal(reparsed.invalidRecords.length, 0);
  assert.deepEqual(reparsed.facilities, facilities);
});

test("CSV validation excludes invalid categories, districts, dates, and duplicate IDs", () => {
  const invalidCsv = [
    "id,name,category,subcategory,address,district,latitude,longitude,source,sourceUrl,lastVerified,verificationStatus",
    "valid-1,RS Valid,health,RS,,Sleman,-7.77,110.37,Resmi,,2026-12-01,verified",
    "bad-cat,Tes,unknown,RS,,Sleman,-7.77,110.37,Resmi,,,unverified",
    "bad-dist,Tes,health,RS,,Jakarta,-7.77,110.37,Resmi,,,unverified",
    "bad-date,Tes,health,RS,,Sleman,-7.77,110.37,Resmi,,2026-02-31,verified",
    "valid-1,Duplikat,health,RS,,Sleman,-7.77,110.37,Resmi,,,unverified",
  ].join("\n");

  const report = parseFacilitiesCsvWithReport(invalidCsv);
  assert.deepEqual(
    report.facilities.map((facility) => facility.id),
    ["valid-1"],
  );
  assert.equal(report.invalidRecords.length, 4);
});

test("CSV store supports admin create, update, and delete operations", async () => {
  const tempDir = mkdtempSync(path.join(os.tmpdir(), "jelajah-csv-test-"));
  const tempCsvPath = path.join(tempDir, "facilities.csv");
  writeFileSync(tempCsvPath, sampleCsv, "utf8");

  try {
    await csvStore.addFacilityToCsv(
      {
        id: "facility-4",
        name: "Alun-Alun Baru",
        category: "public-space",
        subcategory: "Alun-Alun",
        address: "Jl. Raya, Kota Yogyakarta",
        district: "Kota Yogyakarta",
        latitude: -7.8,
        longitude: 110.36,
        source: "Admin Test",
        verificationStatus: "unverified",
      },
      tempCsvPath,
    );

    let report = await csvStore.readFacilitiesReportFromDisk(tempCsvPath);
    assert.equal(report.facilities.length, 4);

    await csvStore.updateFacilityInCsv(
      {
        id: "facility-4",
        name: "Alun-Alun Baru Terverifikasi",
        category: "public-space",
        subcategory: "Alun-Alun",
        address: "Jl. Raya, Kota Yogyakarta",
        district: "Kota Yogyakarta",
        latitude: -7.8,
        longitude: 110.36,
        source: "Admin Test",
        lastVerified: "2026-12-01",
        verificationStatus: "verified",
      },
      tempCsvPath,
    );

    report = await csvStore.readFacilitiesReportFromDisk(tempCsvPath);
    const updated = report.facilities.find((item) => item.id === "facility-4");
    assert.equal(updated?.verificationStatus, "verified");

    await csvStore.deleteFacilityFromCsv("facility-4", tempCsvPath);
    report = await csvStore.readFacilitiesReportFromDisk(tempCsvPath);
    assert.equal(report.facilities.length, 3);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test("checked-in facilities.csv contains accurate DIY facilities across all categories and districts", () => {
  const csvText = readFileSync(
    path.resolve(testDirectory, "..", "public", "data", "facilities.csv"),
    "utf8",
  );
  const report = parseFacilitiesCsvWithReport(csvText);
  const totals = aggregateFacilityStatistics(report.facilities);

  assert.equal(report.invalidRecords.length, 0);
  assert.ok(report.facilities.length >= 15);
  assert.equal(totals.total, report.facilities.length);

  for (const category of facilityTypes.FACILITY_CATEGORIES) {
    assert.ok(totals.byCategory[category] > 0, `Missing category ${category}`);
  }
  for (const district of facilityTypes.FACILITY_DISTRICTS) {
    assert.ok(totals.byDistrict[district] > 0, `Missing district ${district}`);
  }

  for (const facility of report.facilities) {
    assert.ok(
      facility.latitude >= -8.25 && facility.latitude <= -7.5,
      `Latitude outside DIY bounds for ${facility.id}`,
    );
    assert.ok(
      facility.longitude >= 110.0 && facility.longitude <= 110.85,
      `Longitude outside DIY bounds for ${facility.id}`,
    );
  }
});

test("Mapbox point helper and shared category presentation match", () => {
  const { facilities } = parseFacilitiesCsvWithReport(sampleCsv);
  const collection = facilitiesToGeoJSON(facilities);
  assert.deepEqual(
    collection.features.map((feature) => feature.geometry.coordinates),
    facilities.map((facility) => [facility.longitude, facility.latitude]),
  );
  assert.deepEqual(facilityCategoryColorMatchExpression, [
    "match",
    ["get", "category"],
    "health",
    facilityCategoryPresentation.health.color,
    "transport",
    facilityCategoryPresentation.transport.color,
    "public-space",
    facilityCategoryPresentation["public-space"].color,
    "#64748b",
  ]);
  assert.match(
    createCompositionGradient([{ category: "health", count: 1 }], 1),
    /^conic-gradient\(#d96572/,
  );
});

test("Directions request uses the selected profile and longitude-latitude order", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  globalThis.fetch = async (input) => {
    requestedUrl = new URL(input);
    return new Response(
      JSON.stringify({
        code: "Ok",
        routes: [
          {
            distance: 1250,
            duration: 600,
            geometry: {
              type: "LineString",
              coordinates: [
                [110.2, -7.4],
                [110.3, -7.5],
              ],
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
  try {
    const route = await fetchMapboxRoute(
      { longitude: 110.2, latitude: -7.4 },
      { longitude: 110.3, latitude: -7.5 },
      "cycling",
      "public-test-token",
    );
    assert.match(
      requestedUrl.pathname,
      /\/directions\/v5\/mapbox\/cycling\/110\.2,-7\.4;110\.3,-7\.5$/,
    );
    assert.equal(requestedUrl.searchParams.get("geometries"), "geojson");
    assert.equal(route.distanceMeters, 1250);
    assert.equal(route.durationSeconds, 600);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Directions errors explain missing routes, invalid tokens, and HTTP failures", async () => {
  await assert.rejects(
    fetchMapboxRoute(
      { longitude: 110, latitude: -7 },
      { longitude: 111, latitude: -8 },
      "driving",
      "",
    ),
    /Token publik Mapbox belum tersedia/,
  );

  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ code: "NoRoute", routes: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    await assert.rejects(
      fetchMapboxRoute(
        { longitude: 110, latitude: -7 },
        { longitude: 111, latitude: -8 },
        "driving",
        "public-test-token",
      ),
      /Tidak ditemukan jalur/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
