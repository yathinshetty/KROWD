import {useEffect, useState} from 'react';
import {INDIA_PLACES} from '../data/indiaPlaces';
import type {UserCoordinates} from '../hooks/useGeolocation';
import {BENGALURU_DEFAULT_COORDS, INDIA_HUBS} from '../utils/cityHubs';

const REVGEO_STORAGE_KEY = 'krowd_revgeo_v1';
const REVGEO_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const HUB_EXACT_MATCH_KM = 35;
const PLACE_MATCH_KM = 55;
const INDIA_PROXIMITY_LIMIT_KM = 250;

export interface ResolvedLocationCity {
  cityName: string;
  lat: number;
  lon: number;
  isDetected: boolean;
  hubDistanceKm: number;
  nearestPlaceDistanceKm: number;
}

interface RevGeoCacheEntry {
  cityName: string;
  ts: number;
}

const memoryRevGeoCache = new Map<string, RevGeoCacheEntry>();
const inFlightRevGeo = new Map<string, Promise<string | null>>();

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getCoordGridKey(lat: number, lon: number): string {
  return `${lat.toFixed(2)},${lon.toFixed(2)}`;
}

function readRevGeoCache(key: string): string | null {
  const now = Date.now();
  const mem = memoryRevGeoCache.get(key);
  if (mem && now - mem.ts < REVGEO_TTL_MS) {
    return mem.cityName;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(REVGEO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, RevGeoCacheEntry>;
    const entry = parsed[key];
    if (entry && typeof entry.cityName === 'string' && now - entry.ts < REVGEO_TTL_MS) {
      memoryRevGeoCache.set(key, entry);
      return entry.cityName;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeRevGeoCache(key: string, cityName: string): void {
  const entry: RevGeoCacheEntry = {cityName, ts: Date.now()};
  memoryRevGeoCache.set(key, entry);
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(REVGEO_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, RevGeoCacheEntry>) : {};
    const now = Date.now();
    const cleaned: Record<string, RevGeoCacheEntry> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v.cityName === 'string' && now - v.ts < REVGEO_TTL_MS) {
        cleaned[k] = v;
      }
    }
    cleaned[key] = entry;
    window.localStorage.setItem(REVGEO_STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    // Ignore storage quota errors
  }
}

function extractCityFromPlaceText(neighborhood: string, address: string): string | null {
  if (neighborhood) {
    const parts = neighborhood
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      const candidate = parts[parts.length - 1].replace(/[–—].*$/, '').trim();
      if (candidate.length >= 3) return candidate;
    }
  }
  if (address) {
    const parts = address
      .split(',')
      .map((s) => s.replace(/\b\d{6}\b/g, '').trim())
      .filter((s) => s.length >= 3);
    if (parts.length >= 3) {
      return parts[parts.length - 2];
    }
  }
  return null;
}

function normalizeDisplayCityName(raw: string): string {
  return raw
    .replace(/\s+(Municipal\s+Corporation|Metropolitan\s+Area|District|Tehsil|Taluk|Sub-District)$/i, '')
    .trim();
}

export function resolveCityContextSync(
  lat?: number | null,
  lon?: number | null
): ResolvedLocationCity {
  if (
    typeof lat !== 'number' ||
    typeof lon !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon)
  ) {
    return {
      cityName: 'Bengaluru',
      lat: BENGALURU_DEFAULT_COORDS.lat,
      lon: BENGALURU_DEFAULT_COORDS.lon,
      isDetected: false,
      hubDistanceKm: 0,
      nearestPlaceDistanceKm: 0,
    };
  }

  let nearestHub = INDIA_HUBS[0];
  let bestHubDist = Infinity;
  for (const hub of INDIA_HUBS) {
    const d = haversineKm(lat, lon, hub.lat, hub.lon);
    if (d < bestHubDist) {
      bestHubDist = d;
      nearestHub = hub;
    }
  }

  let nearestPlace = INDIA_PLACES[0];
  let bestPlaceDist = Infinity;
  for (const place of INDIA_PLACES) {
    const d = haversineKm(lat, lon, place.latitude, place.longitude);
    if (d < bestPlaceDist) {
      bestPlaceDist = d;
      nearestPlace = place;
    }
  }

  // If coordinates are far outside India (> 250 km from any tracked place), keep Bengaluru default
  if (bestPlaceDist > INDIA_PROXIMITY_LIMIT_KM && bestHubDist > INDIA_PROXIMITY_LIMIT_KM) {
    return {
      cityName: 'Bengaluru',
      lat: BENGALURU_DEFAULT_COORDS.lat,
      lon: BENGALURU_DEFAULT_COORDS.lon,
      isDetected: false,
      hubDistanceKm: bestHubDist,
      nearestPlaceDistanceKm: bestPlaceDist,
    };
  }

  const gridKey = getCoordGridKey(lat, lon);
  const cachedRevGeo = readRevGeoCache(gridKey);
  if (cachedRevGeo) {
    return {
      cityName: cachedRevGeo,
      lat,
      lon,
      isDetected: true,
      hubDistanceKm: bestHubDist,
      nearestPlaceDistanceKm: bestPlaceDist,
    };
  }

  if (bestHubDist <= HUB_EXACT_MATCH_KM) {
    return {
      cityName: nearestHub.name,
      lat,
      lon,
      isDetected: true,
      hubDistanceKm: bestHubDist,
      nearestPlaceDistanceKm: bestPlaceDist,
    };
  }

  if (bestPlaceDist <= PLACE_MATCH_KM) {
    const extracted = extractCityFromPlaceText(nearestPlace.neighborhood, nearestPlace.address);
    if (extracted) {
      return {
        cityName: extracted,
        lat,
        lon,
        isDetected: true,
        hubDistanceKm: bestHubDist,
        nearestPlaceDistanceKm: bestPlaceDist,
      };
    }
  }

  return {
    cityName: nearestHub.name,
    lat,
    lon,
    isDetected: true,
    hubDistanceKm: bestHubDist,
    nearestPlaceDistanceKm: bestPlaceDist,
  };
}

export async function resolveCityNameWithNominatim(
  lat: number,
  lon: number
): Promise<string | null> {
  const sync = resolveCityContextSync(lat, lon);
  if (!sync.isDetected) return null;

  // Major metro hubs within 35 km already resolve cleanly without an external lookup
  if (sync.hubDistanceKm <= HUB_EXACT_MATCH_KM) {
    return sync.cityName;
  }

  const gridKey = getCoordGridKey(lat, lon);
  const cached = readRevGeoCache(gridKey);
  if (cached) return cached;

  const existing = inFlightRevGeo.get(gridKey);
  if (existing) return existing;

  const promise = (async (): Promise<string | null> => {
    const controller = new AbortController();
    const timer = globalThis.setTimeout(() => controller.abort(), 5000);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat.toFixed(
        4
      )}&lon=${lon.toFixed(4)}&zoom=10&addressdetails=1`;
      const res = await fetch(url, {
        method: 'GET',
        headers: {'Accept-Language': 'en'},
        signal: controller.signal,
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        address?: {
          city?: string;
          town?: string;
          village?: string;
          municipality?: string;
          state_district?: string;
          county?: string;
          state?: string;
        };
      };
      const addr = json.address;
      if (!addr) return null;
      const rawCity =
        addr.city ||
        addr.town ||
        addr.municipality ||
        addr.village ||
        addr.state_district ||
        addr.county ||
        addr.state;
      if (!rawCity || rawCity.trim().length < 2) return null;
      const clean = normalizeDisplayCityName(rawCity);
      if (clean.length >= 2) {
        writeRevGeoCache(gridKey, clean);
        return clean;
      }
      return null;
    } catch {
      return null;
    } finally {
      globalThis.clearTimeout(timer);
      inFlightRevGeo.delete(gridKey);
    }
  })();

  inFlightRevGeo.set(gridKey, promise);
  return promise;
}

export function useResolvedCity(userCoords: UserCoordinates | null): ResolvedLocationCity {
  const lat = userCoords?.latitude ?? null;
  const lon = userCoords?.longitude ?? null;

  const [resolved, setResolved] = useState<ResolvedLocationCity>(() =>
    resolveCityContextSync(lat, lon)
  );

  useEffect(() => {
    const sync = resolveCityContextSync(lat, lon);
    setResolved(sync);

    if (!sync.isDetected || lat === null || lon === null) return;

    let cancelled = false;
    resolveCityNameWithNominatim(lat, lon).then((nominatimCity) => {
      if (cancelled || !nominatimCity || nominatimCity === sync.cityName) return;
      setResolved((prev) =>
        prev.lat === lat && prev.lon === lon
          ? {...prev, cityName: nominatimCity}
          : prev
      );
    });

    return () => {
      cancelled = true;
    };
  }, [lat, lon]);

  return resolved;
}
