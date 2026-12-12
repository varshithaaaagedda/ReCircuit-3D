"use client";

import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useState,
} from "react";
import {
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Recycle,
  Search,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { PlacesLookupResponse } from "@/types/salvage";

export interface PlacesLocatorHandle {
  searchCity: (cityName: string) => void;
}

interface PlacesLocatorPanelProps {
  apiKey: string;
  boardSummary?: string;
}

const PlacesLocatorPanel = forwardRef<
  PlacesLocatorHandle,
  PlacesLocatorPanelProps
>(function PlacesLocatorPanel({ apiKey, boardSummary }, ref) {
  const [city, setCity] = useState("San Francisco, CA");
  const [loading, setLoading] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [result, setResult] = useState<PlacesLookupResponse | null>(null);

  const runSearch = useCallback(
    async (payload: {
      city?: string;
      latitude?: number;
      longitude?: number;
    }) => {
      setLoading(true);
      setGeoStatus(null);
      try {
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (apiKey) {
          headers["x-gemini-api-key"] = apiKey;
        }

        const res = await fetch("/api/places", {
          method: "POST",
          headers,
          body: JSON.stringify({
            ...payload,
            boardSummary,
          }),
        });
        const data = (await res.json()) as PlacesLookupResponse;
        setResult(data);
      } catch {
        setGeoStatus("Network error while looking up drop-off locations.");
      } finally {
        setLoading(false);
      }
    },
    [apiKey, boardSummary]
  );

  useImperativeHandle(
    ref,
    () => ({
      searchCity: (cityName: string) => {
        setCity(cityName);
        void runSearch({ city: cityName });
      },
    }),
    [runSearch]
  );

  const handleCitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!city.trim()) return;
    void runSearch({ city: city.trim() });
  };

  const handleUseGeolocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoStatus(
        "Geolocation unsupported in this browser; searching by city instead."
      );
      void runSearch({ city: city.trim() || "San Francisco, CA" });
      return;
    }

    setLoading(true);
    setGeoStatus("Requesting browser coordinates...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoStatus(null);
        void runSearch({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      () => {
        setGeoStatus(
          "Location permission declined; falling back to city search."
        );
        void runSearch({ city: city.trim() || "San Francisco, CA" });
      },
      { timeout: 6000 }
    );
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200">
          <MapPin className="h-4 w-4 text-cyan-400" />
          <span>Repair &amp; E-Waste Drop-Off Locator</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
          Powered by{" "}
          <span className="font-mono text-cyan-300">gemini-3.8-flash</span> +
          Google Maps Grounding with city &amp; geolocation fallback.
        </p>

        <form onSubmit={handleCitySubmit} className="mt-2.5 flex gap-1.5">
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City or Postal Code..."
            className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950/90 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-cyan-400 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="h-3.5 w-3.5" />
            )}
            <span>Find</span>
          </button>
        </form>

        <button
          type="button"
          disabled={loading}
          onClick={handleUseGeolocation}
          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-cyan-400/50 hover:text-cyan-200 disabled:opacity-50"
        >
          <Navigation className="h-3 w-3 text-cyan-400" />
          <span>Use My Current Location (GPS Fallback)</span>
        </button>

        {geoStatus && (
          <p className="mt-2 text-[10px] text-amber-300">{geoStatus}</p>
        )}
      </div>

      {result && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="truncate font-mono text-[10px] text-slate-400">
              Near: {result.queryLocation}
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                result.sourceMode === "google-maps-grounding"
                  ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-300"
              }`}
            >
              <Sparkles className="h-2.5 w-2.5" />
              {result.sourceMode === "google-maps-grounding"
                ? "Google Maps Live"
                : "Maps Fallback"}
            </span>
          </div>

          {result.fallbackReason && (
            <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-200">
              {result.fallbackReason}
            </p>
          )}

          <p className="px-1 text-[11px] leading-relaxed text-slate-300">
            {result.summary}
          </p>

          <div className="space-y-2">
            {result.places.map((place, idx) => {
              const isEwaste = place.kind === "ewaste_dropoff";
              return (
                <a
                  key={`${place.title}-${idx}`}
                  href={place.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-slate-800 bg-slate-900/70 p-3 transition hover:border-cyan-500/50 hover:bg-slate-900"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {isEwaste ? (
                        <Recycle className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Wrench className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      )}
                      <span className="text-xs font-semibold text-slate-100">
                        {place.title}
                      </span>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase ${
                        isEwaste
                          ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                          : "border-amber-500/35 bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {isEwaste ? "E-Waste Drop-Off" : "Repair Shop"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
                    {place.addressOrNote}
                  </p>
                </a>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
});

export default PlacesLocatorPanel;
