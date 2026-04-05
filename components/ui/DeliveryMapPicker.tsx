"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  MapPin, Navigation, AlertCircle, CheckCircle,
  X, Loader2,
} from "lucide-react";

// ─── Restaurant anchor ────────────────────────────────────────────────────────
const RESTAURANT_LAT = 22.5271;
const RESTAURANT_LNG = 88.3416;
const MAX_RADIUS_M   = 1000;

function distanceMetres(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R  = 6371000;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;
  const a  = Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface DeliveryLocation {
  lat:       number;
  lng:       number;
  address:   string;
  mapsLink:  string;
  distanceM: number;
}

interface MapPickerProps {
  value:    DeliveryLocation | null;
  onChange: (loc: DeliveryLocation | null) => void;
  error?:   string;
}

// ─── Loader singleton (avoid duplicate script) ────────────────────────────────
// v2.x removed the Loader class — use the functional API: setOptions() + importLibrary()

type GoogleMapsLibs = {
  maps:   typeof google.maps;
  marker: typeof google.maps.marker;
};

let loaderPromise: Promise<GoogleMapsLibs> | null = null;

async function loadGoogleMaps(apiKey: string): Promise<GoogleMapsLibs> {
  if (!loaderPromise) {
    loaderPromise = (async () => {
      const { setOptions, importLibrary } = await import("@googlemaps/js-api-loader");
      setOptions({ apiKey, version: "weekly" });
      const mapsLib   = await importLibrary("maps");
      const markerLib = await importLibrary("marker");
      return { maps: mapsLib as unknown as typeof google.maps, marker: markerLib as unknown as typeof google.maps.marker };
    })();
  }
  return loaderPromise;
}

// ─── Build pin HTML element ───────────────────────────────────────────────────
// AdvancedMarkerElement accepts a DOM element as `content` — no more deprecated
// google.maps.Marker with SVG icon path.

function makeUserPin(): HTMLElement {
  const el = document.createElement("div");
  el.style.cssText = [
    "width:20px",
    "height:20px",
    "border-radius:50%",
    "background:#ffffff",
    "border:3px solid #39ff14",
    "box-shadow:0 0 10px rgba(57,255,20,0.6)",
    "cursor:grab",
    "transition:transform 0.15s",
  ].join(";");
  return el;
}

function makeRestaurantPin(): HTMLElement {
  const el = document.createElement("div");
  el.style.cssText = [
    "width:22px",
    "height:22px",
    "border-radius:50%",
    "background:#39ff14",
    "border:3px solid #000000",
    "box-shadow:0 0 14px rgba(57,255,20,0.8)",
  ].join(";");
  return el;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function DeliveryMapPicker({ value, onChange, error }: MapPickerProps) {
  const mapDiv    = useRef<HTMLDivElement>(null);
  const mapObj    = useRef<google.maps.Map | null>(null);
  const userPin   = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const geocoder  = useRef<google.maps.Geocoder | null>(null);
  const lastPos   = useRef<{ lat: number; lng: number } | null>(null);

  const [open,     setOpen]     = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [apiReady, setApiReady] = useState(false);
  const [pinError, setPinError] = useState("");
  const [tempLoc,  setTempLoc]  = useState<DeliveryLocation | null>(value);

  const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";

  // ── Place / move the user's draggable pin ──────────────────────────────────

  const placeUserPin = useCallback(
    (lat: number, lng: number, map: google.maps.Map) => {
      lastPos.current = { lat, lng };

      if (userPin.current) {
        userPin.current.position = { lat, lng };
      } else {
        userPin.current = new google.maps.marker.AdvancedMarkerElement({
          map,
          position:      { lat, lng },
          content:       makeUserPin(),
          gmpDraggable:  true,
          title:         "Your delivery location",
        });

        // Drag end — snap back if outside radius
        userPin.current.addListener("gmp-dragend", () => {
          const pos  = userPin.current!.position as google.maps.LatLngLiteral;
          const dist = distanceMetres(RESTAURANT_LAT, RESTAURANT_LNG, pos.lat, pos.lng);
          if (dist > MAX_RADIUS_M) {
            userPin.current!.position = lastPos.current!;
            setPinError("📍 Keep the pin inside the green circle (1 km delivery zone).");
          } else {
            setPinError("");
            lastPos.current = { lat: pos.lat, lng: pos.lng };
            reverseGeocode(pos.lat, pos.lng, dist);
          }
        });
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // ── Reverse geocode ────────────────────────────────────────────────────────

  const reverseGeocode = useCallback(
    (lat: number, lng: number, dist: number) => {
      if (!geocoder.current) return;
      setGeocoding(true);
      geocoder.current.geocode(
        { location: { lat, lng } },
        (results, status) => {
          setGeocoding(false);
          const address =
            status === "OK" && results?.[0]
              ? results[0].formatted_address
              : `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
          setTempLoc({
            lat,
            lng,
            address,
            mapsLink:  `https://www.google.com/maps?q=${lat},${lng}`,
            distanceM: Math.round(dist),
          });
        }
      );
    },
    []
  );

  // ── Initialise map ─────────────────────────────────────────────────────────

  const initMap = useCallback(async () => {
    if (!mapDiv.current || mapObj.current) return;

    const center = { lat: RESTAURANT_LAT, lng: RESTAURANT_LNG };

    // ──────────────────────────────────────────────────────────────────────────
    // mapId is REQUIRED for AdvancedMarkerElement.
    // Add NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID to .env.local
    // (create a Map ID in Google Cloud Console → Google Maps Platform → Map Management)
    // If you don't have one yet, use "DEMO_MAP_ID" for local testing only.
    // ──────────────────────────────────────────────────────────────────────────
    const mapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID ?? "DEMO_MAP_ID";

    const map = new google.maps.Map(mapDiv.current, {
      center,
      zoom:              15,
      minZoom:           13,
      maxZoom:           18,
      mapId,                       // required for AdvancedMarkerElement
      mapTypeControl:    false,
      streetViewControl: false,
      fullscreenControl: false,
      zoomControlOptions: {
        position: google.maps.ControlPosition.RIGHT_CENTER,
      },
      // NOTE: No `styles` array here — styles must be set in Cloud Console
      //       when using a mapId. Without mapId, styles work but
      //       AdvancedMarkerElement is unavailable.
    });

    mapObj.current  = map;
    geocoder.current = new google.maps.Geocoder();

    // ── Delivery boundary circle ──────────────────────────────────────────────
    // CRITICAL FIX: clickable: false — without this the circle intercepts all
    // click events and the map's own click listener never fires, so pins
    // can never be dropped by tapping.
    new google.maps.Circle({
      map,
      center,
      radius:       MAX_RADIUS_M,
      strokeColor:  "#39ff14",
      strokeWeight: 2.5,
      strokeOpacity: 0.85,
      fillColor:    "#39ff14",
      fillOpacity:  0.06,
      clickable:    false,          // ← THE KEY FIX
    });

    // ── Restaurant pin (AdvancedMarkerElement, not clickable) ─────────────────
    new google.maps.marker.AdvancedMarkerElement({
      map,
      position: center,
      content:  makeRestaurantPin(),
      title:    "Swaad Garma Garam (Restaurant)",
    });

    // ── Restore previous selection ────────────────────────────────────────────
    if (value) {
      placeUserPin(value.lat, value.lng, map);
    }

    // ── Map click → drop user pin ─────────────────────────────────────────────
    map.addListener("click", (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;
      const lat  = e.latLng.lat();
      const lng  = e.latLng.lng();
      const dist = distanceMetres(RESTAURANT_LAT, RESTAURANT_LNG, lat, lng);

      if (dist > MAX_RADIUS_M) {
        setPinError("📍 That spot is outside our 1 km delivery zone. Please tap closer.");
        return;
      }

      setPinError("");
      placeUserPin(lat, lng, map);
      reverseGeocode(lat, lng, dist);
    });
  }, [value, placeUserPin, reverseGeocode]);

  // ── Load API when modal opens ──────────────────────────────────────────────

  useEffect(() => {
    if (!open) return;
    if (!API_KEY) {
      console.error("NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is missing from .env.local");
      return;
    }
    loadGoogleMaps(API_KEY)
      .then(() => setApiReady(true))
      .catch((err) => console.error("Google Maps load error:", err));
  }, [open, API_KEY]);

  // ── Init map once API ready + modal DOM visible ────────────────────────────

  useEffect(() => {
    if (!open || !apiReady) return;
    // Delay slightly so the modal finishes its CSS transition before Maps reads dimensions
    const t = setTimeout(() => initMap(), 200);
    return () => clearTimeout(t);
  }, [open, apiReady, initMap]);

  // ── Cleanup on close ───────────────────────────────────────────────────────

  const handleClose = () => {
    setOpen(false);
    mapObj.current  = null;
    userPin.current = null;
    lastPos.current = null;
    setPinError("");
  };

  const handleConfirm = () => {
    if (!tempLoc) return;
    onChange(tempLoc);
    handleClose();
  };

  const handleClear = () => {
    onChange(null);
    setTempLoc(null);
    if (userPin.current) {
      userPin.current.map = null;
      userPin.current     = null;
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Trigger ── */}
      <div>
        <label style={{ display: "block", fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "0.5rem" }}>
          Delivery Location <span style={{ color: "#f87171" }}>*</span>
        </label>

        {value ? (
          <div style={{ background: "rgba(57,255,20,0.05)", border: `1px solid ${error ? "#f87171" : "rgba(57,255,20,0.3)"}`, borderRadius: "0.875rem", padding: "0.875rem 1rem" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.625rem" }}>
              <CheckCircle size={16} style={{ color: "#39ff14", flexShrink: 0, marginTop: "2px" }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: "0.82rem", color: "var(--text-primary)", fontWeight: 600, lineHeight: 1.4 }}>{value.address}</p>
                <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "3px" }}>📏 {value.distanceM}m from restaurant</p>
              </div>
              <div style={{ display: "flex", gap: "0.375rem", flexShrink: 0 }}>
                <button type="button" onClick={() => setOpen(true)}
                  style={{ fontSize: "0.72rem", color: "#39ff14", background: "rgba(57,255,20,0.1)", border: "1px solid rgba(57,255,20,0.25)", borderRadius: "9999px", padding: "3px 10px", cursor: "pointer", fontWeight: 600 }}>
                  Change
                </button>
                <button type="button" onClick={handleClear}
                  style={{ width: "24px", height: "24px", borderRadius: "50%", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#f87171" }}>
                  <X size={11} />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setOpen(true)}
            style={{ width: "100%", display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.875rem 1rem", background: "var(--bg-surface)", border: `1px solid ${error ? "#f87171" : "var(--border)"}`, borderRadius: "0.875rem", cursor: "pointer", transition: "all 0.2s", textAlign: "left" }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#39ff14"; (e.currentTarget as HTMLElement).style.background = "rgba(57,255,20,0.04)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = error ? "#f87171" : "var(--border)"; (e.currentTarget as HTMLElement).style.background = "var(--bg-surface)"; }}
          >
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: error ? "rgba(239,68,68,0.1)" : "rgba(57,255,20,0.08)", border: `1px solid ${error ? "rgba(239,68,68,0.25)" : "rgba(57,255,20,0.2)"}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <MapPin size={16} style={{ color: error ? "#f87171" : "#39ff14" }} />
            </div>
            <div>
              <p style={{ fontSize: "0.875rem", fontWeight: 600, color: error ? "#f87171" : "var(--text-primary)" }}>
                {error ? "Delivery location required" : "Select your delivery location"}
              </p>
              <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px" }}>
                Tap to open map · We deliver within 1 km of the restaurant
              </p>
            </div>
            <Navigation size={14} style={{ color: "var(--text-muted)", marginLeft: "auto", flexShrink: 0 }} />
          </button>
        )}

        {error && !value && (
          <p style={{ fontSize: "0.75rem", color: "#f87171", marginTop: "5px", display: "flex", alignItems: "center", gap: "4px" }}>
            <AlertCircle size={11} /> {error}
          </p>
        )}
      </div>

      {/* ── Map modal ── */}
      {open && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(6px)" }}>
          <div style={{ width: "100%", maxWidth: "700px", background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "1.5rem", overflow: "hidden", display: "flex", flexDirection: "column", maxHeight: "92vh" }}>

            {/* Header */}
            <div style={{ padding: "1.25rem 1.5rem", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
              <div>
                <h3 style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: "1.2rem", color: "var(--text-primary)" }}>
                  📍 Select Delivery Location
                </h3>
                <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>
                  Tap anywhere inside the green circle to place your pin
                </p>
              </div>
              <button onClick={handleClose}
                style={{ width: "32px", height: "32px", borderRadius: "50%", background: "var(--bg-card-hover)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--text-secondary)", flexShrink: 0 }}>
                <X size={15} />
              </button>
            </div>

            {/* Legend */}
            <div style={{ padding: "0.625rem 1.5rem", background: "rgba(57,255,20,0.05)", borderBottom: "1px solid rgba(57,255,20,0.1)", display: "flex", alignItems: "center", gap: "1.5rem", flexShrink: 0, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ width: "14px", height: "14px", borderRadius: "50%", background: "#39ff14", border: "2px solid #000", flexShrink: 0 }} />
                <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>Restaurant</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ width: "14px", height: "14px", borderRadius: "50%", background: "#fff", border: "2.5px solid #39ff14", flexShrink: 0 }} />
                <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>Your pin (tap map to place)</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ width: "14px", height: "8px", borderRadius: "9999px", border: "2px solid #39ff14", background: "rgba(57,255,20,0.1)", flexShrink: 0 }} />
                <span style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>1 km delivery zone</span>
              </div>
            </div>

            {/* Map container */}
            <div style={{ position: "relative", flex: 1, minHeight: "380px" }}>
              <div ref={mapDiv} style={{ width: "100%", height: "100%", minHeight: "380px" }} />

              {/* Spinner overlay */}
              {!apiReady && (
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "var(--bg-card)", gap: "0.875rem" }}>
                  <Loader2 size={28} style={{ color: "#39ff14", animation: "spin 1s linear infinite" }} />
                  <span style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>Loading map…</span>
                </div>
              )}
            </div>

            {/* Pin error */}
            {pinError && (
              <div style={{ padding: "0.625rem 1.5rem", background: "rgba(239,68,68,0.07)", borderTop: "1px solid rgba(239,68,68,0.15)", display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
                <AlertCircle size={14} style={{ color: "#f87171", flexShrink: 0 }} />
                <p style={{ fontSize: "0.78rem", color: "#f87171" }}>{pinError}</p>
              </div>
            )}

            {/* Selected address preview */}
            {tempLoc && (
              <div style={{ padding: "0.75rem 1.5rem", background: "rgba(57,255,20,0.04)", borderTop: "1px solid rgba(57,255,20,0.1)", flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <MapPin size={14} style={{ color: "#39ff14", flexShrink: 0 }} />
                  <p style={{ fontSize: "0.8rem", color: "var(--text-secondary)", lineHeight: 1.4, flex: 1, minWidth: 0 }}>
                    {geocoding ? "Getting address…" : tempLoc.address}
                  </p>
                  <span style={{ fontSize: "0.72rem", color: "#39ff14", fontWeight: 700, flexShrink: 0 }}>
                    {tempLoc.distanceM}m away
                  </span>
                </div>
              </div>
            )}

            {/* Footer actions */}
            <div style={{ padding: "1rem 1.5rem", borderTop: "1px solid var(--border)", display: "flex", gap: "0.75rem", justifyContent: "flex-end", flexShrink: 0 }}>
              <button onClick={handleClose}
                style={{ padding: "0.6rem 1.25rem", borderRadius: "9999px", background: "transparent", border: "1px solid var(--border)", color: "var(--text-secondary)", fontSize: "0.875rem", fontFamily: "var(--font-display)", fontWeight: 700, cursor: "pointer", transition: "all 0.15s" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border-strong)"; (e.currentTarget as HTMLElement).style.color = "var(--text-primary)"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--border)"; (e.currentTarget as HTMLElement).style.color = "var(--text-secondary)"; }}
              >
                Cancel
              </button>
              <button onClick={handleConfirm} disabled={!tempLoc || geocoding}
                style={{ padding: "0.6rem 1.5rem", borderRadius: "9999px", background: !tempLoc || geocoding ? "rgba(57,255,20,0.35)" : "#39ff14", color: "#000", fontSize: "0.875rem", fontFamily: "var(--font-display)", fontWeight: 900, letterSpacing: "0.05em", textTransform: "uppercase", cursor: !tempLoc || geocoding ? "not-allowed" : "pointer", border: "none", display: "inline-flex", alignItems: "center", gap: "0.375rem", boxShadow: tempLoc && !geocoding ? "0 0 14px rgba(57,255,20,0.3)" : "none", transition: "all 0.2s" }}
              >
                {geocoding
                  ? <><Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Getting address…</>
                  : <><CheckCircle size={14} /> Confirm Location</>
                }
              </button>
            </div>
          </div>

          <style>{`
            @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          `}</style>
        </div>
      )}
    </>
  );
}
