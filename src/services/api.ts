import type {
  CityInsightsPayload,
  CrowdLevel,
  PlaceIntelligence,
  UserCrowdReport,
} from '../types/krowd';
import {
  getLocalCityInsights,
  getLocalPlaceIntelligence,
  queryLocalPlaces,
  submitLocalCrowdReport,
  type PlacesListResponse,
} from './localEngine';

export type {PlacesListResponse};

export async function fetchPlaces(params?: {
  lat?: number | null;
  lon?: number | null;
  category?: string;
  q?: string;
}): Promise<PlacesListResponse> {
  return queryLocalPlaces(params);
}

export async function fetchPlaceIntelligence(placeId: string): Promise<PlaceIntelligence> {
  return getLocalPlaceIntelligence(placeId);
}

export async function fetchCityInsights(params?: {
  lat?: number | null;
  lon?: number | null;
  cityName?: string | null;
}): Promise<CityInsightsPayload> {
  return getLocalCityInsights(params);
}

export async function submitCrowdReport(params: {
  placeId: string;
  crowdLevel: CrowdLevel;
  waitMinutes?: number;
  note?: string;
}): Promise<{report: UserCrowdReport}> {
  return submitLocalCrowdReport(params);
}
