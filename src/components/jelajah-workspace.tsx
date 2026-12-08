"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useUserLocation } from "@/hooks/useUserLocation";
import { haversineDistance } from "@/lib/distance";
import {
  createFacility,
  deleteFacility,
  loadFacilities,
  updateFacility,
} from "@/lib/facilityRepository";
import { filterFacilities } from "@/lib/facilityStatistics";
import useAdminSession from "@/hooks/useAdminSession";
import {
  fetchMapboxRoute,
  type DirectionsProfile,
  type DirectionsRoute,
} from "@/lib/mapboxDirections";
import type {
  Facility,
  FacilityCategory,
  FacilityDistrict,
} from "@/types/facility";
import SearchSidebar from "./search-sidebar";
import FacilityAdminForm from "./FacilityAdminForm";

const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <section className="map-panel map-panel-live" aria-label="Peta DIY">
      <div className="map-state-overlay" role="status">
        <span className="loading-spinner" aria-hidden="true" />
        <span>Menyiapkan peta...</span>
      </div>
    </section>
  ),
});

interface LoadedFacilityRoute extends DirectionsRoute {
  facilityId: string;
}

export default function JelajahWorkspace() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(
    null,
  );
  const [centerRequestId, setCenterRequestId] = useState(0);
  const [sheetExpanded, setSheetExpanded] = useState(true);
  const [routeProfile, setRouteProfile] =
    useState<DirectionsProfile>("driving");
  const [route, setRoute] = useState<LoadedFacilityRoute | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const routeRequestRef = useRef<AbortController | null>(null);
  const routeRequestIdRef = useRef(0);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<FacilityCategory | "all">("all");
  const [district, setDistrict] = useState<FacilityDistrict | "all">("all");
  const [choosingOrigin, setChoosingOrigin] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingFacility, setEditingFacility] = useState<Facility | null>(null);
  const [adminActionError, setAdminActionError] = useState<string | null>(null);
  const adminSession = useAdminSession();
  const {
    location,
    status: locationStatus,
    error: locationError,
    requestLocation,
    setManualLocation,
    clearLocation,
  } = useUserLocation();

  useEffect(() => () => routeRequestRef.current?.abort(), []);

  useEffect(() => {
    let active = true;

    loadFacilities()
      .then((data) => {
        if (active) {
          setFacilities(data);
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

  const clearRoute = useCallback(() => {
    routeRequestRef.current?.abort();
    routeRequestRef.current = null;
    routeRequestIdRef.current += 1;
    setRoute(null);
    setRouteLoading(false);
    setRouteError(null);
  }, []);

  const handleSelectFacility = (facility: Facility) => {
    if (facility.id !== selectedFacilityId) {
      clearRoute();
    }
    setSelectedFacilityId(facility.id);
    setSheetExpanded(true);
  };

  const filteredFacilities = useMemo(() => {
    const matches = filterFacilities(facilities, {
      nameQuery: query,
      category,
      district,
    });
    if (!location) {
      return matches.map((facility) => ({ facility, distanceMeters: null }));
    }

    return matches
      .map((facility, index) => ({
        facility,
        index,
        distanceMeters: haversineDistance(
          location.latitude,
          location.longitude,
          facility.latitude,
          facility.longitude,
        ),
      }))
      .sort(
        (first, second) =>
          first.distanceMeters - second.distanceMeters ||
          first.index - second.index,
      );
  }, [category, district, facilities, location, query]);

  const visibleFacilities = useMemo(
    () => filteredFacilities.map(({ facility }) => facility),
    [filteredFacilities],
  );

  const visibleSelectedFacilityId = visibleFacilities.some(
    (facility) => facility.id === selectedFacilityId,
  )
    ? selectedFacilityId
    : null;
  const selectedResult =
    filteredFacilities.find(
      ({ facility }) => facility.id === visibleSelectedFacilityId,
    ) ?? null;

  const handleShowRoute = async () => {
    if (!location || !selectedResult) {
      setRouteError(
        "Tentukan titik awal dengan GPS atau pilih titik manual sebelum meminta rute.",
      );
      return;
    }

    routeRequestRef.current?.abort();
    const controller = new AbortController();
    const requestId = ++routeRequestIdRef.current;
    routeRequestRef.current = controller;
    setRoute(null);
    setRouteError(null);
    setRouteLoading(true);

    try {
      const result = await fetchMapboxRoute(
        { latitude: location.latitude, longitude: location.longitude },
        {
          latitude: selectedResult.facility.latitude,
          longitude: selectedResult.facility.longitude,
        },
        routeProfile,
        process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() ?? "",
        controller.signal,
      );
      if (requestId !== routeRequestIdRef.current) {
        return;
      }
      setRoute({ ...result, facilityId: selectedResult.facility.id });
    } catch (cause) {
      if (
        controller.signal.aborted ||
        requestId !== routeRequestIdRef.current
      ) {
        return;
      }
      setRouteError(
        cause instanceof Error
          ? cause.message
          : "Rute tidak dapat diperoleh. Silakan coba lagi.",
      );
    } finally {
      if (requestId === routeRequestIdRef.current) {
        setRouteLoading(false);
        routeRequestRef.current = null;
      }
    }
  };

  const handleSaveFacility = async (facility: Facility) => {
    if (!adminSession.isAdmin) {
      throw new Error("Sesi admin diperlukan untuk mengelola fasilitas.");
    }

    const saved = editingFacility
      ? await updateFacility(facility)
      : await createFacility(facility);

    setFacilities((current) =>
      [...current.filter((item) => item.id !== saved.id), saved].sort(
        (first, second) => first.name.localeCompare(second.name, "id"),
      ),
    );
    clearRoute();
    setQuery("");
    setCategory("all");
    setDistrict("all");
    setSelectedFacilityId(saved.id);
    setCenterRequestId((current) => current + 1);
    setEditorOpen(false);
    setEditingFacility(null);
    setAdminActionError(null);
  };

  const handleDeleteFacility = async (facility: Facility) => {
    if (!adminSession.isAdmin) {
      setAdminActionError("Sesi admin diperlukan untuk menghapus fasilitas.");
      return;
    }
    if (!window.confirm(`Hapus fasilitas "${facility.name}" dari CSV?`)) {
      return;
    }

    try {
      await deleteFacility(facility.id);
      setFacilities((current) =>
        current.filter((item) => item.id !== facility.id),
      );
      setSelectedFacilityId((current) =>
        current === facility.id ? null : current,
      );
      clearRoute();
      setAdminActionError(null);
    } catch (cause) {
      setAdminActionError(
        cause instanceof Error
          ? cause.message
          : "Fasilitas tidak dapat dihapus.",
      );
    }
  };

  return (
    <main className="workspace" aria-label="Jelajah fasilitas publik DIY">
      <SearchSidebar
        facilities={filteredFacilities}
        loading={loading}
        error={error}
        query={query}
        category={category}
        district={district}
        selectedFacilityId={visibleSelectedFacilityId}
        selectedFacility={selectedResult?.facility ?? null}
        selectedDistanceMeters={selectedResult?.distanceMeters ?? null}
        location={location}
        locationStatus={locationStatus}
        locationError={locationError}
        onQueryChange={(nextQuery) => {
          clearRoute();
          setQuery(nextQuery);
          setSelectedFacilityId(null);
        }}
        onCategoryChange={(nextCategory) => {
          clearRoute();
          setCategory(nextCategory);
          setSelectedFacilityId(null);
        }}
        onDistrictChange={(nextDistrict) => {
          clearRoute();
          setDistrict(nextDistrict);
          setSelectedFacilityId(null);
        }}
        onResetFilters={() => {
          clearRoute();
          setQuery("");
          setCategory("all");
          setDistrict("all");
          setSelectedFacilityId(null);
        }}
        onRequestLocation={() => {
          clearRoute();
          setChoosingOrigin(false);
          requestLocation();
        }}
        onChooseOriginManually={() => {
          clearRoute();
          setChoosingOrigin(true);
          clearLocation();
          if (typeof window !== "undefined" && window.innerWidth <= 760) {
            setSheetExpanded(false);
          }
        }}
        onClearLocation={() => {
          clearRoute();
          setChoosingOrigin(false);
          clearLocation();
        }}
        onSelectFacility={handleSelectFacility}
        onCloseDetails={() => {
          clearRoute();
          setSelectedFacilityId(null);
        }}
        onCenterFacility={() => {
          if (typeof window !== "undefined" && window.innerWidth <= 760) {
            setSheetExpanded(false);
          }
          setCenterRequestId((current) => current + 1);
        }}
        originAvailable={location !== null}
        route={route?.facilityId === visibleSelectedFacilityId ? route : null}
        routeLoading={routeLoading}
        routeError={routeError}
        routeProfile={routeProfile}
        onRouteProfileChange={(profile) => {
          clearRoute();
          setRouteProfile(profile);
        }}
        onShowRoute={handleShowRoute}
        sheetExpanded={sheetExpanded}
        onToggleSheet={() => setSheetExpanded((expanded) => !expanded)}
        onSetSheetExpanded={setSheetExpanded}
        adminAccess={{
          configured: adminSession.configured,
          sessionError: adminSession.sessionError,
          loading: adminSession.loading,
          isAdmin: adminSession.isAdmin,
          email: adminSession.email,
          onSignIn: adminSession.signIn,
          onSignOut: adminSession.signOut,
          onAddFacility: () => {
            setEditingFacility(null);
            setEditorOpen(true);
          },
        }}
        adminActionError={adminActionError}
        onEditFacility={(facility) => {
          setEditingFacility(facility);
          setEditorOpen(true);
        }}
        onDeleteFacility={handleDeleteFacility}
      />
      <MapView
        facilities={visibleFacilities}
        selectedFacilityId={visibleSelectedFacilityId}
        centerRequestId={centerRequestId}
        origin={location}
        choosingOrigin={choosingOrigin}
        sheetExpanded={sheetExpanded}
        onCancelChoosingOrigin={() => {
          setChoosingOrigin(false);
          setSheetExpanded(true);
        }}
        onSelectOrigin={(latitude, longitude) => {
          clearRoute();
          setManualLocation(latitude, longitude);
          setChoosingOrigin(false);
          setSelectedFacilityId(null);
          setSheetExpanded(true);
        }}
        onSelectFacility={handleSelectFacility}
        route={route?.facilityId === visibleSelectedFacilityId ? route : null}
      />
      {editorOpen && adminSession.isAdmin && (
        <FacilityAdminForm
          key={editingFacility?.id ?? "new-facility"}
          facility={editingFacility}
          suggestedOrigin={location}
          onSave={handleSaveFacility}
          onCancel={() => {
            setEditorOpen(false);
            setEditingFacility(null);
          }}
        />
      )}
    </main>
  );
}
