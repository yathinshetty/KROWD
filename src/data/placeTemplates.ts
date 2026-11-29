import type {CrowdLevel, Place, PlaceCategory, PlaceType} from '../types/krowd.js';

export interface PlaceSeed extends Place {
  corridorName: string;
  /** 24 hourly baseline weights (0-100) for a typical weekday */
  weekdayCurve: number[];
  /** Weekend multiplier (e.g., 1.25 for malls, 0.85 for metro commuter peak) */
  weekendMultiplier: number;
  defaultCrowd?: CrowdLevel;
  peakHours?: string;
  bestTimeToVisit?: string;
  tips?: string;
  zoneTemplates?: Array<{
    zoneName: string;
    offset: number;
    lowDesc: string;
    modDesc: string;
    highDesc: string;
  }>;
}

export const TEMPLE_CURVE = [
  5, 5, 5, 6, 12, 24, 42, 60, 68, 62, 54, 48, 35, 22, 20, 28, 44, 64, 74, 68, 42, 18, 8, 5,
];
export const PARK_CURVE = [
  4, 4, 4, 5, 14, 48, 66, 62, 46, 36, 30, 28, 25, 24, 28, 38, 58, 68, 52, 28, 12, 6, 4, 4,
];
export const MALL_CURVE = [
  4, 4, 4, 4, 4, 4, 5, 8, 12, 20, 34, 48, 58, 62, 60, 62, 68, 76, 84, 86, 78, 54, 22, 8,
];
export const TOURIST_CURVE = [
  4, 4, 4, 4, 5, 8, 14, 24, 38, 54, 68, 74, 70, 62, 64, 66, 58, 42, 24, 14, 8, 5, 4, 4,
];
export const TRANSPORT_CURVE = [
  24, 18, 14, 16, 26, 42, 58, 76, 88, 86, 74, 64, 60, 62, 64, 70, 80, 90, 92, 84, 68, 52, 38, 28,
];
export const MARKET_CURVE = [
  12, 14, 18, 28, 48, 68, 80, 82, 76, 72, 68, 64, 58, 56, 60, 68, 76, 80, 74, 58, 38, 22, 14, 12,
];
export const DINING_CURVE = [
  10, 6, 4, 4, 4, 5, 10, 28, 46, 42, 32, 44, 68, 74, 54, 36, 38, 54, 72, 86, 88, 76, 52, 24,
];
export const EVENT_CURVE = [
  4, 4, 4, 4, 4, 5, 8, 16, 28, 46, 62, 70, 68, 62, 64, 68, 72, 74, 68, 52, 32, 16, 8, 5,
];

export interface RegionalPlaceInput {
  id: string;
  name: string;
  category: PlaceCategory;
  type?: PlaceType;
  neighborhood: string;
  address: string;
  latitude: number;
  longitude: number;
  tags: string[];
  defaultCrowd: CrowdLevel;
  description: string;
  peakHours: string;
  bestTimeToVisit: string;
  tips: string;
  openingHours?: string;
  popularityScore?: number;
  isOutdoor?: boolean;
  supportsWaitTime?: boolean;
  corridorName?: string;
  imageKey?: string;
  imageUrl?: string;
  crowdScale?: number;
  weekendMultiplier?: number;
}

const DEFAULT_IMAGE_KEY: Record<PlaceCategory, string> = {
  Temples: 'iskcon',
  Malls: 'orion',
  Parks: 'lalbagh',
  'Tourist Places': 'palace',
  Restaurants: 'dining',
  Transport: 'metro',
  Markets: 'market',
  Events: 'vidhana',
};

const DEFAULT_HOURS: Record<PlaceCategory, string> = {
  Temples: '05:30 AM – 09:00 PM',
  Malls: '10:30 AM – 10:00 PM',
  Parks: '06:00 AM – 07:00 PM',
  'Tourist Places': '08:00 AM – 06:00 PM',
  Restaurants: '08:00 AM – 11:00 PM',
  Transport: 'Open 24 Hours',
  Markets: '09:30 AM – 09:30 PM',
  Events: '09:00 AM – 09:00 PM',
};

const BASE_CURVES: Record<PlaceCategory, number[]> = {
  Temples: TEMPLE_CURVE,
  Malls: MALL_CURVE,
  Parks: PARK_CURVE,
  'Tourist Places': TOURIST_CURVE,
  Restaurants: DINING_CURVE,
  Transport: TRANSPORT_CURVE,
  Markets: MARKET_CURVE,
  Events: EVENT_CURVE,
};

function defaultScaleFromCrowd(crowd: CrowdLevel): number {
  switch (crowd) {
    case 'Low':
      return 0.72;
    case 'Moderate':
      return 0.9;
    case 'High':
      return 1.04;
    case 'Very High':
      return 1.15;
  }
}

function defaultPopularityFromCrowd(crowd: CrowdLevel, type: PlaceType): number {
  if (type === 'transport') return crowd === 'Very High' ? 95 : 88;
  switch (crowd) {
    case 'Low':
      return 84;
    case 'Moderate':
      return 89;
    case 'High':
      return 93;
    case 'Very High':
      return 97;
  }
}

export function buildRegionalPlaces(items: RegionalPlaceInput[]): PlaceSeed[] {
  return items.map((item) => {
    const resolvedType: PlaceType =
      item.type ?? (item.category === 'Transport' ? 'transport' : 'visit');
    const scale = item.crowdScale ?? defaultScaleFromCrowd(item.defaultCrowd);
    const curve = BASE_CURVES[item.category].map((v) =>
      Math.max(4, Math.min(95, Math.round(v * scale)))
    );
    const isOutdoor =
      item.isOutdoor ??
      (item.category === 'Parks' ||
        item.category === 'Tourist Places' ||
        item.category === 'Markets');
    const supportsWaitTime =
      item.supportsWaitTime ??
      (item.category === 'Temples' ||
        item.category === 'Restaurants' ||
        item.category === 'Tourist Places' ||
        item.category === 'Transport');

    return {
      id: item.id,
      name: item.name,
      type: resolvedType,
      category: item.category,
      neighborhood: item.neighborhood,
      description: item.description,
      address: item.address,
      latitude: item.latitude,
      longitude: item.longitude,
      imageKey: item.imageKey ?? DEFAULT_IMAGE_KEY[item.category],
      imageUrl: item.imageUrl ?? '',
      openingHours: item.openingHours ?? DEFAULT_HOURS[item.category],
      isVerified: true,
      popularityScore: item.popularityScore ?? defaultPopularityFromCrowd(item.defaultCrowd, resolvedType),
      isOutdoor,
      supportsWaitTime,
      tags: item.tags,
      corridorName: item.corridorName ?? item.neighborhood,
      weekdayCurve: curve,
      weekendMultiplier:
        item.weekendMultiplier ??
        (resolvedType === 'transport' ? 0.88 : item.category === 'Malls' ? 1.28 : 1.24),
      defaultCrowd: item.defaultCrowd,
      peakHours: item.peakHours,
      bestTimeToVisit: item.bestTimeToVisit,
      tips: item.tips,
    };
  });
}
