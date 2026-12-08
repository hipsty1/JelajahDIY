"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import mapboxgl, {
  type GeoJSONSource,
  type Map,
  type MapLayerMouseEvent,
  type MapMouseEvent,
  type Popup,
} from "mapbox-gl";
import type { FeatureCollection, LineString } from "geojson";
import { useCallback, useEffect, useRef, useState } from "react";
import { facilitiesToGeoJSON } from "@/lib/facilities";
import {
  facilityCategoryColorMatchExpression,
  facilityCategoryPresentation,
} from "@/lib/facilityPresentation";
import type { DirectionsRoute } from "@/lib/mapboxDirections";
import type { UserLocation } from "@/hooks/useUserLocation";
import { FACILITY_CATEGORIES, type Facility } from "@/types/facility";

const mapCenter: [number, number] = [110.3695, -7.7956];
const sourceId = "public-facilities";
const layerId = "facility-points";
const routeSourceId = "facility-route";
const routeLayerId = "facility-route-line";
const emptyRoute: FeatureCollection<LineString> = {
  type: "FeatureCollection",
  features: [],
};

interface MapViewProps {
  facilities: Facility[];
  selectedFacilityId: string | null;
  route: DirectionsRoute | null;
  centerRequestId: number;
  origin: UserLocation | null;
  choosingOrigin: boolean;
  sheetExpanded?: boolean;
  onCancelChoosingOrigin?: () => void;
  onSelectOrigin: (latitude: number, longitude: number) => void;
  onSelectFacility: (facility: Facility) => void;
}

function popupContent(facility: Facility): HTMLElement {
  const content = document.createElement("div");
  content.className = "facility-popup";

  const name = document.createElement("strong");
  name.textContent = facility.name;
  const district = document.createElement("span");
  district.textContent = `${facility.district} · ${facility.subcategory}`;
  const source = document.createElement("small");
  source.textContent = `${facility.latitude.toFixed(5)}, ${facility.longitude.toFixed(5)} · ${facility.source}`;

  content.append(name, district, source);
  return content;
}

function mapErrorMessage(): string {
  return "Peta Mapbox gagal dimuat. Periksa token publik, koneksi internet, dan akses ke style Mapbox.";
}

export default function MapView({
  facilities,
  selectedFacilityId,
  route,
  centerRequestId,
  origin,
  choosingOrigin,
  sheetExpanded = true,
  onCancelChoosingOrigin,
  onSelectOrigin,
  onSelectFacility,
}: MapViewProps) {
  const panelRef = useRef<HTMLElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const popupRef = useRef<Popup | null>(null);
  const facilitiesRef = useRef(facilities);
  const routeRef = useRef(route);
  const selectedRef = useRef(selectedFacilityId);
  const sheetExpandedRef = useRef(sheetExpanded);
  const prevCenterRequestRef = useRef(centerRequestId);
  const onSelectRef = useRef(onSelectFacility);
  const originRef = useRef(origin);
  const selectingOriginRef = useRef(choosingOrigin);
  const onSelectOriginRef = useRef(onSelectOrigin);
  const originMarkerRef = useRef<mapboxgl.Marker | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() ?? "";

  const syncOriginMarker = useCallback(
    (map: Map, currentOrigin: UserLocation | null) => {
      if (!currentOrigin) {
        originMarkerRef.current?.remove();
        originMarkerRef.current = null;
        return;
      }

      if (!originMarkerRef.current) {
        const element = document.createElement("div");
        element.setAttribute("role", "img");
        originMarkerRef.current = new mapboxgl.Marker({
          element,
          anchor: "bottom",
        });
      }

      const element = originMarkerRef.current.getElement();
      element.className = `origin-marker origin-marker-${currentOrigin.source}`;
      element.setAttribute(
        "aria-label",
        currentOrigin.source === "gps"
          ? "Titik awal GPS"
          : "Titik awal manual",
      );
      originMarkerRef.current
        .setLngLat([currentOrigin.longitude, currentOrigin.latitude])
        .addTo(map);
    },
    [],
  );

  const applyRoute = useCallback(
    (map: Map, currentRoute: DirectionsRoute | null) => {
      const source = map.getSource(routeSourceId);
      if (source?.type === "geojson") {
        (source as GeoJSONSource).setData(currentRoute?.geometry ?? emptyRoute);
      }
      if (
        !currentRoute ||
        currentRoute.geometry.geometry.coordinates.length < 2
      ) {
        return;
      }

      const coordinates = currentRoute.geometry.geometry.coordinates;
      const firstCoordinate = coordinates[0];
      const bounds = new mapboxgl.LngLatBounds(
        [firstCoordinate[0], firstCoordinate[1]],
        [firstCoordinate[0], firstCoordinate[1]],
      );
      for (const coordinate of coordinates.slice(1)) {
        bounds.extend([coordinate[0], coordinate[1]]);
      }
      const isMobile =
        typeof window !== "undefined" && window.innerWidth <= 760;
      map.fitBounds(bounds, {
        padding: isMobile
          ? {
              top: 56,
              bottom: sheetExpandedRef.current ? 260 : 96,
              left: 32,
              right: 32,
            }
          : 64,
        maxZoom: 15.5,
        duration: 700,
        essential: true,
      });
    },
    [],
  );

  const showPopup = useCallback((map: Map, facility: Facility) => {
    popupRef.current?.remove();
    popupRef.current = new mapboxgl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 12,
      maxWidth: "260px",
    })
      .setLngLat([facility.longitude, facility.latitude])
      .setDOMContent(popupContent(facility))
      .addTo(map);
  }, []);

  useEffect(() => {
    facilitiesRef.current = facilities;
    const source = mapRef.current?.getSource(sourceId);
    if (source?.type === "geojson") {
      (source as GeoJSONSource).setData(facilitiesToGeoJSON(facilities));
    }
  }, [facilities]);

  useEffect(() => {
    routeRef.current = route;
    const map = mapRef.current;
    if (map?.getSource(routeSourceId)) {
      applyRoute(map, route);
    }
  }, [applyRoute, route]);

  useEffect(() => {
    sheetExpandedRef.current = sheetExpanded;
  }, [sheetExpanded]);

  useEffect(() => {
    selectedRef.current = selectedFacilityId;
    const map = mapRef.current;
    if (map?.getLayer(layerId)) {
      map.setPaintProperty(layerId, "circle-radius", [
        "case",
        ["==", ["get", "id"], selectedFacilityId ?? ""],
        10,
        7,
      ]);
      map.setPaintProperty(layerId, "circle-stroke-width", [
        "case",
        ["==", ["get", "id"], selectedFacilityId ?? ""],
        3,
        1.5,
      ]);
    }

    const isExplicitCenterRequest =
      centerRequestId !== prevCenterRequestRef.current;
    prevCenterRequestRef.current = centerRequestId;

    const selectedFacility = facilitiesRef.current.find(
      (facility) => facility.id === selectedFacilityId,
    );
    if (map && selectedFacility) {
      map.resize();
      const targetZoom = isExplicitCenterRequest
        ? Math.max(map.getZoom(), 16.5)
        : Math.max(map.getZoom(), 15.5);
      const isMobile =
        typeof window !== "undefined" && window.innerWidth <= 760;
      const mobileBottomPadding = isExplicitCenterRequest
        ? 92
        : sheetExpandedRef.current
          ? 250
          : 92;
      map.flyTo({
        center: [selectedFacility.longitude, selectedFacility.latitude],
        zoom: targetZoom,
        padding: isMobile
          ? { top: 44, bottom: mobileBottomPadding, left: 24, right: 24 }
          : { top: 40, bottom: 40, left: 40, right: 40 },
        duration: 750,
        essential: true,
      });
      showPopup(map, selectedFacility);
    } else if (selectedFacilityId === null) {
      popupRef.current?.remove();
      popupRef.current = null;
    }
  }, [centerRequestId, selectedFacilityId, showPopup]);

  useEffect(() => {
    onSelectRef.current = onSelectFacility;
  }, [onSelectFacility]);

  useEffect(() => {
    originRef.current = origin;
    if (mapRef.current) {
      syncOriginMarker(mapRef.current, origin);
    }
  }, [origin, syncOriginMarker]);

  useEffect(() => {
    selectingOriginRef.current = choosingOrigin;
    const map = mapRef.current;
    if (map) {
      map.getCanvas().style.cursor = choosingOrigin ? "crosshair" : "";
    }
  }, [choosingOrigin]);

  useEffect(() => {
    onSelectOriginRef.current = onSelectOrigin;
  }, [onSelectOrigin]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !token) {
      return;
    }

    let map: Map;
    try {
      mapboxgl.accessToken = token;
      map = new mapboxgl.Map({
        container,
        style: "mapbox://styles/mapbox/streets-v12",
        center: mapCenter,
        zoom: 9.2,
        minZoom: 7,
        maxZoom: 18,
        attributionControl: true,
      });
    } catch (cause) {
      const message =
        cause instanceof Error
          ? mapErrorMessage()
          : "Peta Mapbox tidak dapat diinisialisasi.";
      const errorTimer = window.setTimeout(() => setMapError(message), 0);
      return () => window.clearTimeout(errorTimer);
    }

    mapRef.current = map;
    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
      "top-right",
    );
    let layerListenersAttached = false;

    const handleError = () => {
      setMapError(mapErrorMessage());
    };

    const getFacilityFromEvent = (event: MapLayerMouseEvent) => {
      const properties = event.features?.[0]?.properties;
      const id =
        properties && typeof properties === "object"
          ? properties.id
          : undefined;
      if (typeof id !== "string") {
        return undefined;
      }
      return facilitiesRef.current.find((facility) => facility.id === id);
    };

    const handleClick = (event: MapLayerMouseEvent) => {
      const facility = getFacilityFromEvent(event);
      if (!facility) {
        return;
      }
      showPopup(map, facility);
      onSelectRef.current(facility);
    };

    const handleMouseEnter = (event: MapLayerMouseEvent) => {
      map.getCanvas().style.cursor = "pointer";
      const facility = getFacilityFromEvent(event);
      if (facility) {
        showPopup(map, facility);
      }
    };

    const handleMouseLeave = () => {
      map.getCanvas().style.cursor = selectingOriginRef.current
        ? "crosshair"
        : "";
      const selectedFacility = facilitiesRef.current.find(
        (facility) => facility.id === selectedRef.current,
      );
      if (selectedFacility) {
        showPopup(map, selectedFacility);
      } else {
        popupRef.current?.remove();
        popupRef.current = null;
      }
    };

    const handleLoad = () => {
      if (map.getSource(sourceId)) {
        return;
      }

      map.addSource(sourceId, {
        type: "geojson",
        data: facilitiesToGeoJSON(facilitiesRef.current),
      });
      map.addSource(routeSourceId, {
        type: "geojson",
        data: routeRef.current?.geometry ?? emptyRoute,
      });
      map.addLayer({
        id: routeLayerId,
        type: "line",
        source: routeSourceId,
        layout: {
          "line-cap": "round",
          "line-join": "round",
        },
        paint: {
          "line-color": "#087f78",
          "line-width": 5,
          "line-opacity": 0.88,
          "line-blur": 0.2,
        },
      });
      map.addLayer({
        id: layerId,
        type: "circle",
        source: sourceId,
        paint: {
          "circle-radius": [
            "case",
            ["==", ["get", "id"], selectedRef.current ?? ""],
            10,
            7,
          ],
          "circle-color": [...facilityCategoryColorMatchExpression],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": [
            "case",
            ["==", ["get", "id"], selectedRef.current ?? ""],
            3,
            1.5,
          ],
          "circle-opacity": 0.96,
        },
      });
      if (routeRef.current) {
        applyRoute(map, routeRef.current);
      }
      if (originRef.current) {
        syncOriginMarker(map, originRef.current);
      }
      map.on("click", layerId, handleClick);
      map.on("mouseenter", layerId, handleMouseEnter);
      map.on("mouseleave", layerId, handleMouseLeave);
      layerListenersAttached = true;
    };

    const handleMapClick = (event: MapMouseEvent) => {
      if (!selectingOriginRef.current) {
        return;
      }
      if (
        map.getLayer(layerId) &&
        map.queryRenderedFeatures(event.point, { layers: [layerId] }).length > 0
      ) {
        return;
      }

      onSelectOriginRef.current(event.lngLat.lat, event.lngLat.lng);
    };

    map.on("error", handleError);
    map.on("load", handleLoad);
    map.on("click", handleMapClick);

    const panel = panelRef.current;
    const handlePanelWheel = (event: WheelEvent) => {
      if (!event.ctrlKey) {
        return;
      }
      event.preventDefault();
      if (!container.contains(event.target as Node | null)) {
        map.zoomTo(map.getZoom() - event.deltaY * 0.01, { duration: 0 });
      }
    };
    panel?.addEventListener("wheel", handlePanelWheel, { passive: false });

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => map.resize())
        : null;
    resizeObserver?.observe(container);

    return () => {
      panel?.removeEventListener("wheel", handlePanelWheel);
      resizeObserver?.disconnect();
      map.off("error", handleError);
      map.off("load", handleLoad);
      map.off("click", handleMapClick);
      if (layerListenersAttached) {
        map.off("click", layerId, handleClick);
        map.off("mouseenter", layerId, handleMouseEnter);
        map.off("mouseleave", layerId, handleMouseLeave);
      }
      popupRef.current?.remove();
      popupRef.current = null;
      originMarkerRef.current?.remove();
      originMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [applyRoute, showPopup, syncOriginMarker, token]);

  return (
    <section
      ref={panelRef}
      className="map-panel map-panel-live"
      id="peta"
      aria-label="Peta DIY"
    >
      {token && <div className="map-canvas" ref={containerRef} />}
      {!token && (
        <div className="map-state-overlay" role="alert">
          <strong>Token Mapbox belum tersedia</strong>
          <span>
            Tambahkan token publik ke{" "}
            <code>NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN</code> di file{" "}
            <code>.env.local</code>, lalu mulai ulang server.
          </span>
        </div>
      )}
      {choosingOrigin && token && !mapError && (
        <div className="origin-selection-banner" role="status">
          <span>Ketuk peta untuk menentukan titik awal</span>
          {onCancelChoosingOrigin && (
            <button
              className="origin-banner-cancel"
              type="button"
              onClick={onCancelChoosingOrigin}
            >
              Batal
            </button>
          )}
        </div>
      )}
      {mapError && (
        <div className="map-state-overlay map-state-error" role="alert">
          <strong>Peta tidak dapat ditampilkan</strong>
          <span>{mapError}</span>
        </div>
      )}
      <div
        className="map-legend"
        aria-label="Warna marker berdasarkan kategori"
      >
        {FACILITY_CATEGORIES.map((category) => (
          <span key={category}>
            <i
              className="legend-dot"
              style={{
                backgroundColor: facilityCategoryPresentation[category].color,
              }}
            />
            {facilityCategoryPresentation[category].label}
          </span>
        ))}
      </div>
      <div className="map-footer">
        <span className="map-disclaimer">
          Database CSV aktif · Koordinat geospasial DIY terverifikasi
        </span>
      </div>
    </section>
  );
}
