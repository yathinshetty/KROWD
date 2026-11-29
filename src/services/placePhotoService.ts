import type {PlaceCategory} from '../types/krowd';

export interface PlacePhotoQuery {
  placeId?: string;
  name: string;
  neighborhood?: string;
  address?: string;
  category?: PlaceCategory;
}

interface CachedPhotoEntry {
  url: string | null;
  ts: number;
}

const STORAGE_KEY = 'krowd_place_photos_v1';
const FOUND_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MISS_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_CACHE_ENTRIES = 900;
const MAX_CONCURRENT_REQUESTS = 6;
const REQUEST_TIMEOUT_MS = 7500;

const BLOCKED_URL_PATTERNS = [
  /\.svg(?:$|\?)/i,
  /\.pdf(?:$|\?)/i,
  /\.tiff?(?:$|\?)/i,
  /\.gif(?:$|\?)/i,
  /\.ogv(?:$|\?)/i,
  /\.webm(?:$|\?)/i,
  /\.xcf(?:$|\?)/i,
  /(?:^|[/_-])(locator|location_map|district_map|route_map|metro_map|railway_map|map_of)(?:[._/-]|$)/i,
  /(?:^|[/_-])(flag_of|coat_of_arms|emblem|logo|icon|diagram|chart|blank|question_book|wikivoyage|page_banner|_banner)(?:[._/-]|$)/i,
  /red_pog\.png/i,
  /commons-logo/i,
];

const ALLOWED_IMAGE_EXT_RE = /\.(jpe?g|png|webp)$/i;

const memoryCache = new Map<string, CachedPhotoEntry>();
const inFlightRequests = new Map<string, Promise<string | null>>();

let storageHydrated = false;
let persistTimer: ReturnType<typeof globalThis.setTimeout> | null = null;

function hydrateFromStorage(): void {
  if (storageHydrated || typeof window === 'undefined') return;
  storageHydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, CachedPhotoEntry>;
    const now = Date.now();
    for (const [key, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry.ts !== 'number') continue;
      const ttl = entry.url ? FOUND_TTL_MS : MISS_TTL_MS;
      if (now - entry.ts < ttl) {
        memoryCache.set(key, entry);
      }
    }
  } catch {
    // Ignore malformed or restricted localStorage
  }
}

function schedulePersist(): void {
  if (typeof window === 'undefined') return;
  if (persistTimer !== null) return;
  persistTimer = globalThis.setTimeout(() => {
    persistTimer = null;
    try {
      const now = Date.now();
      const validEntries: Array<[string, CachedPhotoEntry]> = [];
      for (const [key, entry] of memoryCache.entries()) {
        const ttl = entry.url ? FOUND_TTL_MS : MISS_TTL_MS;
        if (now - entry.ts < ttl) {
          validEntries.push([key, entry]);
        }
      }
      if (validEntries.length > MAX_CACHE_ENTRIES) {
        validEntries.sort((a, b) => b[1].ts - a[1].ts);
        validEntries.length = MAX_CACHE_ENTRIES;
      }
      const payload = Object.fromEntries(validEntries);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota or private mode errors
    }
  }, 400);
}

export function buildPhotoCacheKey(query: PlacePhotoQuery): string {
  if (query.placeId && query.placeId.trim().length > 0) {
    return query.placeId.trim();
  }
  const base = `${query.name}|${query.neighborhood ?? ''}`
    .toLowerCase()
    .replace(/[^a-z0-9|]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'unknown-place';
}

export function getCachedPlacePhoto(query: PlacePhotoQuery): string | null | undefined {
  hydrateFromStorage();
  const key = buildPhotoCacheKey(query);
  const entry = memoryCache.get(key);
  if (!entry) return undefined;
  const ttl = entry.url ? FOUND_TTL_MS : MISS_TTL_MS;
  if (Date.now() - entry.ts >= ttl) {
    memoryCache.delete(key);
    return undefined;
  }
  return entry.url;
}

export function markPlacePhotoBroken(query: PlacePhotoQuery, brokenUrl: string): void {
  hydrateFromStorage();
  const key = buildPhotoCacheKey(query);
  const existing = memoryCache.get(key);
  if (existing && existing.url === brokenUrl) {
    memoryCache.set(key, {url: null, ts: Date.now()});
    schedulePersist();
  }
}

function setCachedPlacePhoto(key: string, url: string | null): void {
  memoryCache.set(key, {url, ts: Date.now()});
  schedulePersist();
}

// Simple priority-aware concurrency queue so hero details resolve ahead of scrolled cards
interface QueueTask {
  run: () => void;
}
const highPriorityQueue: QueueTask[] = [];
const normalQueue: QueueTask[] = [];
let activeCount = 0;

function pumpQueue(): void {
  while (activeCount < MAX_CONCURRENT_REQUESTS) {
    const next = highPriorityQueue.shift() ?? normalQueue.shift();
    if (!next) break;
    activeCount++;
    next.run();
  }
}

function enqueueTask<T>(fn: () => Promise<T>, priority = false): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const task: QueueTask = {
      run: () => {
        fn()
          .then(resolve, reject)
          .finally(() => {
            activeCount = Math.max(0, activeCount - 1);
            pumpQueue();
          });
      },
    };
    if (priority) {
      highPriorityQueue.push(task);
    } else {
      normalQueue.push(task);
    }
    pumpQueue();
  });
}

function isValidPhotoUrl(
  rawUrl: string | undefined,
  mime?: string,
  width?: number,
  height?: number,
  title?: string
): rawUrl is string {
  if (!rawUrl || !rawUrl.startsWith('https://')) return false;

  const combined = `${title ?? ''} ${rawUrl}`;
  for (const pattern of BLOCKED_URL_PATTERNS) {
    if (pattern.test(combined)) return false;
  }

  try {
    const parsed = new URL(rawUrl);
    if (!ALLOWED_IMAGE_EXT_RE.test(parsed.pathname)) {
      if (!mime || !/^image\/(jpeg|png|webp)$/i.test(mime)) {
        return false;
      }
    }
  } catch {
    return false;
  }

  if (typeof width === 'number' && typeof height === 'number' && width > 0 && height > 0) {
    if (width < 180 || height < 120) return false;
    const ratio = width / height;
    // Reject ultra-wide banner strips or vertical slivers
    if (ratio > 4.2 || ratio < 0.3) return false;
  }

  return true;
}

function extractCityHint(neighborhood?: string, address?: string): string {
  if (neighborhood) {
    const parts = neighborhood
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      const last = parts[parts.length - 1]
        .replace(/[–—-].*$/, '')
        .trim();
      if (last.length >= 3) return last;
    }
  }
  if (address) {
    const parts = address
      .split(',')
      .map((s) => s.replace(/\b\d{6}\b/g, '').trim())
      .filter((s) => s.length >= 3);
    if (parts.length >= 2) {
      return parts[parts.length - 2];
    }
    if (parts.length === 1) return parts[0];
  }
  return '';
}

function cleanPlaceTitle(name: string): {full: string; primary: string} {
  // Strip airport/station codes like (TRV), (BOM), (VGLJ), (TPJ / TRZ)
  const withoutCodes = name
    .replace(/\s*\([A-Z0-9\s/&-]{2,14}\)/g, '')
    .replace(/\s*\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const primary = withoutCodes
    .split(/\s*[&/–—]\s*/)[0]
    .replace(/\s+/g, ' ')
    .trim();

  return {
    full: withoutCodes || name.trim(),
    primary: primary || withoutCodes || name.trim(),
  };
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T | null> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

interface WikipediaSearchPage {
  pageid: number;
  title?: string;
  index?: number;
  thumbnail?: {
    source?: string;
    width?: number;
    height?: number;
  };
}

interface WikipediaQueryResponse {
  query?: {
    pages?: Record<string, WikipediaSearchPage>;
  };
}

async function searchWikipediaThumbnail(searchTerm: string): Promise<string | null> {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: searchTerm,
    gsrlimit: '3',
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: '800',
    format: 'json',
    origin: '*',
  });

  const data = await fetchJsonWithTimeout<WikipediaQueryResponse>(
    `https://en.wikipedia.org/w/api.php?${params.toString()}`
  );
  const pages = data?.query?.pages;
  if (!pages) return null;

  const sorted = Object.values(pages).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
  for (const page of sorted) {
    const thumb = page.thumbnail;
    if (
      thumb &&
      isValidPhotoUrl(thumb.source, undefined, thumb.width, thumb.height, page.title)
    ) {
      return thumb.source;
    }
  }
  return null;
}

interface CommonsImageInfo {
  thumburl?: string;
  url?: string;
  mime?: string;
  width?: number;
  height?: number;
  thumbwidth?: number;
  thumbheight?: number;
}

interface CommonsPage {
  pageid: number;
  title?: string;
  index?: number;
  imageinfo?: CommonsImageInfo[];
}

interface CommonsQueryResponse {
  query?: {
    pages?: Record<string, CommonsPage>;
  };
}

async function searchWikimediaCommons(searchTerm: string): Promise<string | null> {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: `filetype:bitmap ${searchTerm}`,
    gsrnamespace: '6',
    gsrlimit: '5',
    prop: 'imageinfo',
    iiprop: 'url|mime|size',
    iiurlwidth: '800',
    format: 'json',
    origin: '*',
  });

  const data = await fetchJsonWithTimeout<CommonsQueryResponse>(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`
  );
  const pages = data?.query?.pages;
  if (!pages) return null;

  const sorted = Object.values(pages).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
  for (const page of sorted) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const candidateUrl = info.thumburl || info.url;
    const w = info.thumbwidth ?? info.width;
    const h = info.thumbheight ?? info.height;
    if (isValidPhotoUrl(candidateUrl, info.mime, w, h, page.title)) {
      return candidateUrl;
    }
  }
  return null;
}

async function lookupPlacePhotoOnline(query: PlacePhotoQuery): Promise<string | null> {
  const {full, primary} = cleanPlaceTitle(query.name);
  const city = extractCityHint(query.neighborhood, query.address);

  // Stage 1: Wikipedia Page Thumbnail (landmark + city/state)
  const wikiQueries = Array.from(
    new Set(
      [
        city ? `${full} ${city}` : full,
        primary !== full ? (city ? `${primary} ${city}` : primary) : '',
        city && !full.toLowerCase().includes('india') ? `${primary} India` : '',
      ].filter((q) => q.length > 0)
    )
  );

  for (const q of wikiQueries) {
    const wikiUrl = await searchWikipediaThumbnail(q);
    if (wikiUrl) return wikiUrl;
  }

  // Stage 2: Wikimedia Commons Bitmap Photograph Search
  const commonsQueries = Array.from(
    new Set(
      [
        city ? `${full} ${city}` : full,
        primary !== full ? (city ? `${primary} ${city}` : primary) : '',
        `${primary} India`,
      ].filter((q) => q.length > 0)
    )
  );

  for (const q of commonsQueries) {
    const commonsUrl = await searchWikimediaCommons(q);
    if (commonsUrl) return commonsUrl;
  }

  // Stage 3: Caller falls back to bundled category image
  return null;
}

export function resolvePlacePhoto(
  query: PlacePhotoQuery,
  options?: {priority?: boolean}
): Promise<string | null> {
  hydrateFromStorage();
  const key = buildPhotoCacheKey(query);

  const cached = getCachedPlacePhoto(query);
  if (cached !== undefined) {
    return Promise.resolve(cached);
  }

  const existingPromise = inFlightRequests.get(key);
  if (existingPromise) {
    return existingPromise;
  }

  const requestPromise = enqueueTask(() => lookupPlacePhotoOnline(query), options?.priority)
    .then((resolvedUrl) => {
      setCachedPlacePhoto(key, resolvedUrl);
      return resolvedUrl;
    })
    .catch(() => {
      setCachedPlacePhoto(key, null);
      return null;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, requestPromise);
  return requestPromise;
}
