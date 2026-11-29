import {CENTRAL_INDIA_PLACES} from './centralIndiaPlaces.js';
import {EAST_NORTHEAST_PLACES} from './eastNortheastPlaces.js';
import {KARNATAKA_PLACES} from './karnatakaPlaces.js';
import {NORTH_INDIA_PLACES} from './northIndiaPlaces.js';
import type {PlaceSeed} from './placeTemplates.js';
import {SOUTH_INDIA_PLACES} from './southIndiaPlaces.js';
import {WEST_INDIA_PLACES} from './westIndiaPlaces.js';

const COMBINED_RAW: PlaceSeed[] = [
  ...KARNATAKA_PLACES,
  ...NORTH_INDIA_PLACES,
  ...WEST_INDIA_PLACES,
  ...SOUTH_INDIA_PLACES,
  ...EAST_NORTHEAST_PLACES,
  ...CENTRAL_INDIA_PLACES,
];

const seenIds = new Set<string>();
export const INDIA_PLACES: PlaceSeed[] = COMBINED_RAW.filter((place) => {
  if (seenIds.has(place.id)) return false;
  seenIds.add(place.id);
  return true;
});

export {KARNATAKA_PLACES};
export const BENGALURU_PLACES = KARNATAKA_PLACES;
export type {PlaceSeed};
