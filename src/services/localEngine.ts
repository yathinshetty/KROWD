import {INDIA_PLACES, type PlaceSeed} from '../data/indiaPlaces';
import type {
  BestTimeRecommendation,
  CityInsightsPayload,
  CrowdLevel,
  CrowdObservation,
  CrowdZoneActivity,
  DailyCrowdForecast,
  HourlyCrowdPrediction,
  PlaceCategory,
  PlaceIntelligence,
  PlaceSummary,
  TomorrowForecast,
  TrafficCondition,
  TrafficLevel,
  UserCrowdReport,
  WeatherCurrent,
  WeatherPayload,
} from '../types/krowd';
import {resolveCityContextSync} from './cityResolver';
import {
  getCachedCityWeather,
  getCachedTrafficForPlace,
  getIstClock,
  getLocalCrowdReportsForPlace,
  saveLocalCrowdReport,
  scoreToCrowdLevel,
} from './liveIntelligence';

export interface PlacesListResponse {
  city: string;
  generatedAt: string;
  cityWeather: WeatherCurrent;
  places: PlaceSummary[];
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

function crowdLevelToScore(level: CrowdLevel): number {
  switch (level) {
    case 'Low':
      return 22;
    case 'Moderate':
      return 48;
    case 'High':
      return 70;
    case 'Very High':
      return 88;
  }
}

function formatHour12(hour24: number): string {
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const h = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h} ${suffix}`;
}

function buildNeutralWeatherPayload(cachedCurrent?: WeatherCurrent | null): WeatherPayload {
  if (cachedCurrent && cachedCurrent.available) {
    return {
      current: cachedCurrent,
      hourly: [],
      daily: [],
    };
  }
  return {
    current: {
      available: false,
      temperatureC: null,
      feelsLikeC: null,
      humidityPercent: null,
      rainProbabilityPercent: null,
      windSpeedKmh: null,
      visibilityKm: null,
      uvIndex: null,
      condition: 'Fetching live weather…',
      weatherCode: null,
      isDay: true,
      outdoorComfort: 'Unavailable',
      source: 'ESTIMATED',
      provider: 'Open-Meteo',
      observedAt: new Date().toISOString(),
    },
    hourly: [],
    daily: [],
  };
}

function buildBaselineTraffic(
  place: PlaceSeed,
  istHour: number,
  isWeekend: boolean
): TrafficCondition {
  const cached = getCachedTrafficForPlace(place.id);
  if (cached) {
    return {
      congestionLevel: cached.congestionLevel,
      intensityPercent: cached.intensityPercent,
      estimatedDelayMinutes: cached.estimatedDelayMinutes,
      roadCondition: cached.roadCondition,
      trend: cached.trend,
      corridorName: place.corridorName,
      source: cached.isLive ? 'LIVE DATA' : 'ESTIMATED',
      isDemoData: false,
      providerNote: cached.isLive
        ? 'TomTom Traffic Flow · Live road speed telemetry'
        : 'IST corridor traffic model (live sensor fallback active)',
      observedAt: cached.observedAt,
    };
  }

  const morningPeak = istHour >= 8 && istHour <= 11 ? 30 : 0;
  const eveningPeak = istHour >= 17 && istHour <= 21 ? 38 : 0;
  const middayFlow = istHour >= 12 && istHour <= 16 ? 18 : 0;
  const weekendShoppingLift =
    isWeekend && (place.category === 'Malls' || place.category === 'Markets') && istHour >= 13
      ? 22
      : 0;

  const placeBase = Math.round((place.weekdayCurve[istHour] ?? 35) * 0.45);
  const intensityPercent = Math.min(
    95,
    Math.max(12, 16 + placeBase + morningPeak + eveningPeak + middayFlow + weekendShoppingLift)
  );

  let congestionLevel: TrafficLevel = 'Smooth';
  let estimatedDelayMinutes = 2;
  let roadCondition = 'Steady traffic flow along surrounding approach roads';

  if (intensityPercent >= 78) {
    congestionLevel = 'Severe';
    estimatedDelayMinutes = 22;
    roadCondition = 'Heavy bottlenecks near junction approaches; expect slow crawl';
  } else if (intensityPercent >= 60) {
    congestionLevel = 'Heavy';
    estimatedDelayMinutes = 14;
    roadCondition = 'Slow-moving traffic on primary access corridor';
  } else if (intensityPercent >= 38) {
    congestionLevel = 'Moderate';
    estimatedDelayMinutes = 6;
    roadCondition = 'Moderate vehicle volume with brief signal waits';
  }

  const nextHour = (istHour + 1) % 24;
  const nextDelta = (place.weekdayCurve[nextHour] ?? 35) - (place.weekdayCurve[istHour] ?? 35);
  const trend: TrafficCondition['trend'] =
    nextDelta > 6 ? 'Building' : nextDelta < -6 ? 'Easing' : 'Steady';

  return {
    congestionLevel,
    intensityPercent,
    estimatedDelayMinutes,
    roadCondition,
    trend,
    corridorName: place.corridorName,
    source: 'ESTIMATED',
    isDemoData: true,
    providerNote: 'IST corridor rhythm model (enriches with TomTom live speed telemetry)',
    observedAt: new Date().toISOString(),
  };
}

function computeHourlyScore(
  place: PlaceSeed,
  hour24: number,
  isWeekend: boolean,
  rainProbabilityPercent: number | null
): number {
  const base = place.weekdayCurve[hour24] ?? 30;
  let adjusted = isWeekend ? base * place.weekendMultiplier : base;

  if (rainProbabilityPercent !== null && rainProbabilityPercent >= 55) {
    if (place.isOutdoor) {
      adjusted *= 0.82;
    } else if (place.category === 'Malls') {
      adjusted *= 1.1;
    }
  }

  return Math.max(4, Math.min(96, Math.round(adjusted)));
}

function buildWaitTimeRange(
  place: PlaceSeed,
  level: CrowdLevel,
  recentReports: UserCrowdReport[]
): string | null {
  if (!place.supportsWaitTime) return null;
  const reportedWait = recentReports.find((r) => typeof r.waitMinutes === 'number')?.waitMinutes;
  if (typeof reportedWait === 'number') {
    const lo = Math.max(0, reportedWait - 3);
    const hi = reportedWait + 4;
    return `${lo}–${hi} mins`;
  }
  switch (level) {
    case 'Low':
      return 'Under 5 mins';
    case 'Moderate':
      return '10–20 mins';
    case 'High':
      return '25–40 mins';
    case 'Very High':
      return '45+ mins';
  }
}

function buildCrowdObservation(
  place: PlaceSeed,
  weather: WeatherPayload,
  clock = getIstClock()
): {observation: CrowdObservation; recentReports: UserCrowdReport[]} {
  const recentReports = getLocalCrowdReportsForPlace(place.id);
  const rainProb = weather.current.available ? weather.current.rainProbabilityPercent : null;

  const baselineScore = computeHourlyScore(place, clock.hour24, clock.isWeekend, rainProb);
  const nextHourScore = computeHourlyScore(
    place,
    (clock.hour24 + 1) % 24,
    clock.isWeekend,
    rainProb
  );

  let finalScore = baselineScore;
  let source: CrowdObservation['source'] = 'HISTORICAL BASELINE';
  let isDemoData = true;
  let confidence: CrowdObservation['confidence'] = 'Medium';
  let sourceNote =
    'Historical regional hourly pattern (live traffic & weather telemetry overlays automatically)';

  if (recentReports.length > 0) {
    const avgReportScore =
      recentReports.reduce((acc, r) => acc + crowdLevelToScore(r.crowdLevel), 0) /
      recentReports.length;
    finalScore = Math.round(avgReportScore * 0.7 + baselineScore * 0.3);
    source = 'USER REPORTED';
    isDemoData = false;
    confidence = recentReports.length >= 2 ? 'High' : 'Medium';
    sourceNote = `Informed by ${recentReports.length} recent visitor ${
      recentReports.length === 1 ? 'report' : 'reports'
    } blended with historical pattern`;
  }

  const crowdLevel = scoreToCrowdLevel(finalScore);
  const delta = nextHourScore - baselineScore;

  let trend: CrowdObservation['trend'] = 'Steady';
  if (delta >= 14) trend = 'Increasing';
  else if (delta >= 5) trend = 'Increasing gradually';
  else if (delta <= -14) trend = 'Decreasing';
  else if (delta <= -5) trend = 'Decreasing gradually';

  const densityLabelMap: Record<CrowdLevel, string> = {
    Low: 'Light visitor presence with open space',
    Moderate: 'Moderate visitor activity',
    High: 'Busy conditions across primary areas',
    'Very High': 'Peak capacity crowding',
  };

  const weekdayBaseline = place.weekdayCurve[clock.hour24] ?? 30;
  const diffFromWeekday = finalScore - weekdayBaseline;
  let comparisonToTypical = 'In line with a typical weekday at this hour.';
  if (diffFromWeekday >= 15) {
    comparisonToTypical = clock.isWeekend
      ? 'Noticeably busier than a typical weekday due to weekend turnout.'
      : 'Busier than usual for this hour.';
  } else if (diffFromWeekday >= 6) {
    comparisonToTypical = 'Slightly busier than a typical weekday at this time.';
  } else if (diffFromWeekday <= -10) {
    comparisonToTypical = 'Quieter than typical conditions for this time of day.';
  }

  let statusHeadline = 'Conditions are calm and easy to navigate right now.';
  if (crowdLevel === 'Moderate') {
    statusHeadline = trend.startsWith('Increasing')
      ? 'Conditions are currently manageable, though visitor activity is rising.'
      : 'Steady, manageable activity with comfortable movement.';
  } else if (crowdLevel === 'High') {
    statusHeadline = trend.startsWith('Decreasing')
      ? 'Currently busy, though activity is expected to ease over the next hour.'
      : 'Busy period underway; arriving slightly later or earlier can reduce wait times.';
  } else if (crowdLevel === 'Very High') {
    statusHeadline = 'Peak crowd period; expect dense queues and congested approach roads.';
  }

  return {
    observation: {
      crowdLevel,
      densityPercent: finalScore,
      densityLabel: densityLabelMap[crowdLevel],
      trend,
      trendDelta: delta,
      waitTimeRange: buildWaitTimeRange(place, crowdLevel, recentReports),
      comparisonToTypical,
      statusHeadline,
      source,
      sourceNote,
      isDemoData,
      confidence,
      observedAt: recentReports[0]?.createdAt ?? new Date().toISOString(),
      recentReportCount: recentReports.length,
    },
    recentReports,
  };
}

function buildZones(place: PlaceSeed, baseScore: number): CrowdZoneActivity[] | null {
  if (!place.zoneTemplates || place.zoneTemplates.length === 0) {
    return null;
  }
  return place.zoneTemplates.map((tpl) => {
    const zoneScore = Math.max(5, Math.min(95, baseScore + tpl.offset));
    const level = scoreToCrowdLevel(zoneScore);
    const activitySummary =
      level === 'Low' ? tpl.lowDesc : level === 'Moderate' ? tpl.modDesc : tpl.highDesc;
    return {
      zoneName: tpl.zoneName,
      crowdLevel: level,
      activitySummary,
    };
  });
}

function buildSituationSummary(
  crowd: CrowdObservation,
  traffic: TrafficCondition,
  weather: WeatherPayload
): string {
  const crowdSentence = `Visitor activity is currently ${crowd.crowdLevel.toLowerCase()} (${crowd.trend.toLowerCase()}).`;
  const trafficSentence = `Surrounding roads along ${traffic.corridorName} show ${traffic.congestionLevel.toLowerCase()} traffic conditions.`;

  let weatherSentence = 'Live weather readings are updating for this coordinate.';
  if (weather.current.available) {
    const rainText =
      (weather.current.rainProbabilityPercent ?? 0) >= 50
        ? `a high ${weather.current.rainProbabilityPercent}% chance of rain`
        : `a relatively low ${weather.current.rainProbabilityPercent ?? 10}% chance of rain`;
    weatherSentence = `${weather.current.condition} (${weather.current.temperatureC}°C) is observed with ${rainText}.`;
  }

  return `${crowdSentence} ${trafficSentence} ${weatherSentence}`;
}

export function buildPlaceSummary(
  place: PlaceSeed,
  weather: WeatherPayload,
  traffic: TrafficCondition,
  clock = getIstClock()
): PlaceSummary {
  const {observation} = buildCrowdObservation(place, weather, clock);
  return {
    id: place.id,
    name: place.name,
    type: place.type,
    category: place.category,
    neighborhood: place.neighborhood,
    description: place.description,
    address: place.address,
    latitude: place.latitude,
    longitude: place.longitude,
    imageKey: place.imageKey,
    imageUrl: place.imageUrl,
    openingHours: place.openingHours,
    isVerified: place.isVerified,
    popularityScore: place.popularityScore,
    isOutdoor: place.isOutdoor,
    supportsWaitTime: place.supportsWaitTime,
    tags: place.tags,
    crowd: observation,
    weatherSummary: {
      available: weather.current.available,
      temperatureC: weather.current.temperatureC,
      condition: weather.current.condition,
      rainProbabilityPercent: weather.current.rainProbabilityPercent,
      source: weather.current.source,
    },
    trafficLevel: traffic.congestionLevel,
  };
}

export function queryLocalPlaces(params?: {
  lat?: number | null;
  lon?: number | null;
  category?: string;
  q?: string;
}): PlacesListResponse {
  const q = typeof params?.q === 'string' ? params.q.trim().toLowerCase() : '';
  const category = typeof params?.category === 'string' ? params.category.trim() : 'All';
  const userLat =
    typeof params?.lat === 'number' && Number.isFinite(params.lat) ? params.lat : null;
  const userLon =
    typeof params?.lon === 'number' && Number.isFinite(params.lon) ? params.lon : null;

  const resolved = resolveCityContextSync(userLat, userLon);
  const clock = getIstClock();
  const cachedCurrent =
    typeof window !== 'undefined'
      ? getCachedCityWeather(resolved.lat, resolved.lon) ?? getCachedCityWeather()
      : null;
  const weatherPayload = buildNeutralWeatherPayload(cachedCurrent);

  const filtered = INDIA_PLACES.filter((p) => {
    const catMatch = category === 'All' || p.category === category;
    if (!catMatch) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.neighborhood.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.address.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  const summaries: PlaceSummary[] = filtered.map((place) => {
    const traffic = buildBaselineTraffic(place, clock.hour24, clock.isWeekend);
    const summary = buildPlaceSummary(place, weatherPayload, traffic, clock);
    if (userLat !== null && userLon !== null) {
      summary.distanceKm = haversineKm(userLat, userLon, place.latitude, place.longitude);
    }
    return summary;
  });

  return {
    city: resolved.isDetected ? resolved.cityName : 'Pan-India',
    generatedAt: new Date().toISOString(),
    cityWeather: weatherPayload.current,
    places: summaries,
  };
}

export function getLocalPlaceIntelligence(placeId: string): PlaceIntelligence {
  const place = INDIA_PLACES.find((p) => p.id === placeId);
  if (!place) {
    throw new Error('Unable to load detailed conditions for this place.');
  }

  const clock = getIstClock();
  const cachedCurrent =
    typeof window !== 'undefined' ? getCachedCityWeather(place.latitude, place.longitude) : null;
  const weather = buildNeutralWeatherPayload(cachedCurrent);
  const traffic = buildBaselineTraffic(place, clock.hour24, clock.isWeekend);
  const {observation, recentReports} = buildCrowdObservation(place, weather, clock);
  const zones = buildZones(place, observation.densityPercent);

  const displayHours = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];
  const hourlyPredictions: HourlyCrowdPrediction[] = displayHours.map((h) => {
    const rainProb = weather.current.rainProbabilityPercent;
    const score = computeHourlyScore(place, h, clock.isWeekend, rainProb);
    const level = scoreToCrowdLevel(score);
    return {
      hour24: h,
      hourLabel: formatHour12(h),
      crowdLevel: level,
      intensityScore: score,
      weatherTempC: weather.current.temperatureC,
      rainProbabilityPercent: rainProb,
      summary: `${level} activity expected around ${formatHour12(h)} (${score}% typical load).`,
      isCurrentHour: h === clock.hour24,
    };
  });

  const tomorrowIsWeekend = (clock.dayOfWeek + 1) % 7 === 0 || (clock.dayOfWeek + 1) % 7 === 6;
  const tomorrowHours = displayHours.map((h) => ({
    hour24: h,
    score: computeHourlyScore(place, h, tomorrowIsWeekend, null),
  }));
  const peakTomorrow = [...tomorrowHours].sort((a, b) => b.score - a.score);
  const quietTomorrow = [...tomorrowHours]
    .filter((x) => x.hour24 >= 7 && x.hour24 <= 20)
    .sort((a, b) => a.score - b.score);

  const bestHour = quietTomorrow[0]?.hour24 ?? 8;
  const bestEndHour = Math.min(21, bestHour + 2);
  const peakHour = peakTomorrow[0]?.hour24 ?? 18;
  const peakEndHour = Math.min(22, peakHour + 2);
  const avgTomorrowScore = Math.round(
    tomorrowHours.reduce((s, x) => s + x.score, 0) / tomorrowHours.length
  );

  const tomorrowForecast: TomorrowForecast = {
    dateIso: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    expectedCrowd: scoreToCrowdLevel(avgTomorrowScore),
    busyHours: `${formatHour12(peakHour)} – ${formatHour12(peakEndHour)}`,
    quietHours: `${formatHour12(bestHour)} – ${formatHour12(bestEndHour)}`,
    recommendedWindow:
      place.bestTimeToVisit ?? `Tomorrow, ${formatHour12(bestHour)} – ${formatHour12(bestEndHour)}`,
    weatherSummary: 'Live 7-day forecast enriches automatically',
    confidence: 'Medium',
  };

  const sevenDayForecast: DailyCrowdForecast[] = Array.from({length: 7}, (_, idx) => {
    const targetDay = (clock.dayOfWeek + idx) % 7;
    const isWknd = targetDay === 0 || targetDay === 6;
    const dayScores = displayHours.map((h) => ({
      h,
      score: computeHourlyScore(place, h, isWknd, null),
    }));
    const peak = [...dayScores].sort((a, b) => b.score - a.score)[0];
    const quiet = [...dayScores]
      .filter((x) => x.h >= 7 && x.h <= 20)
      .sort((a, b) => a.score - b.score)[0];

    const dateObj = new Date(Date.now() + idx * 86400000);
    const dayLabel =
      idx === 0
        ? 'Today'
        : idx === 1
        ? 'Tomorrow'
        : new Intl.DateTimeFormat('en-IN', {
            weekday: 'long',
            timeZone: 'Asia/Kolkata',
          }).format(dateObj);
    const shortDay = new Intl.DateTimeFormat('en-IN', {
      weekday: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(dateObj);

    return {
      dateIso: dateObj.toISOString().slice(0, 10),
      dayLabel,
      shortDay,
      expectedCrowd: scoreToCrowdLevel(peak?.score ?? 50),
      peakIntensity: peak?.score ?? 50,
      busyPeriods: `${formatHour12(peak?.h ?? 18)} – ${formatHour12(Math.min(22, (peak?.h ?? 18) + 2))}`,
      recommendedHours: `${formatHour12(quiet?.h ?? 8)} – ${formatHour12(Math.min(20, (quiet?.h ?? 8) + 2))}`,
      weatherCondition: 'Updating',
      tempMaxC: null,
      tempMinC: null,
      rainProbabilityPercent: null,
    };
  });

  const bestTimeToVisit: BestTimeRecommendation = {
    windowLabel: tomorrowForecast.recommendedWindow,
    expectedCrowd: `${scoreToCrowdLevel(quietTomorrow[0]?.score ?? 25)} to Moderate`,
    reason:
      place.tips ??
      'Historical visitor patterns and day-of-week baselines indicate significantly lower footfall during these hours.',
    confidence: 'Medium',
    modelLabel: 'PREDICTED',
  };

  return {
    place: {
      id: place.id,
      name: place.name,
      type: place.type,
      category: place.category,
      neighborhood: place.neighborhood,
      description: place.description,
      address: place.address,
      latitude: place.latitude,
      longitude: place.longitude,
      imageKey: place.imageKey,
      imageUrl: place.imageUrl,
      openingHours: place.openingHours,
      isVerified: place.isVerified,
      popularityScore: place.popularityScore,
      isOutdoor: place.isOutdoor,
      supportsWaitTime: place.supportsWaitTime,
      tags: place.tags,
    },
    crowd: observation,
    zones,
    weather,
    traffic,
    situationSummary: buildSituationSummary(observation, traffic, weather),
    hourlyPredictions,
    tomorrowForecast,
    sevenDayForecast,
    bestTimeToVisit,
    predictionMeta: {
      source: 'PREDICTED',
      modelVersion: 'Baseline-Temporal-v1 (Pan-India Live Overlay)',
      confidence: 'Medium',
      note: 'Combines regional day-of-week curves with live Open-Meteo weather and TomTom Traffic Flow telemetry.',
    },
    recentUserReports: recentReports.slice(0, 6),
  };
}

export function getLocalCityInsights(params?: {
  lat?: number | null;
  lon?: number | null;
  cityName?: string | null;
}): CityInsightsPayload {
  const queryLat =
    typeof params?.lat === 'number' && Number.isFinite(params.lat) ? params.lat : null;
  const queryLon =
    typeof params?.lon === 'number' && Number.isFinite(params.lon) ? params.lon : null;

  const resolved = resolveCityContextSync(queryLat, queryLon);
  const displayCityName =
    params?.cityName && params.cityName.trim().length > 0
      ? params.cityName.trim()
      : resolved.cityName;

  const clock = getIstClock();
  const cachedWeather =
    typeof window !== 'undefined' ? getCachedCityWeather(resolved.lat, resolved.lon) : null;
  const weatherPayload = buildNeutralWeatherPayload(cachedWeather);

  const allSummaries = INDIA_PLACES.map((place) => {
    const traffic = buildBaselineTraffic(place, clock.hour24, clock.isWeekend);
    const summary = buildPlaceSummary(place, weatherPayload, traffic, clock);
    summary.distanceKm = haversineKm(resolved.lat, resolved.lon, place.latitude, place.longitude);
    return summary;
  });

  const sortedByProximity = [...allSummaries].sort(
    (a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999)
  );

  // Filter strictly to surrounding places (55 km first, smoothly expanding to 100 / 150 km for smaller towns)
  const RADII_KM = [55, 100, 150];
  let regionalSummaries: PlaceSummary[] = [];
  for (const radius of RADII_KM) {
    const inRadius = sortedByProximity.filter((p) => (p.distanceKm ?? 9999) <= radius);
    if (inRadius.length >= 6) {
      regionalSummaries = inRadius;
      break;
    }
    if (inRadius.length > regionalSummaries.length) {
      regionalSummaries = inRadius;
    }
  }
  if (regionalSummaries.length < 5) {
    regionalSummaries = sortedByProximity.slice(0, 12);
  }

  let regionalVisits = regionalSummaries.filter((p) => p.type === 'visit');
  if (regionalVisits.length < 5) {
    for (const radius of RADII_KM) {
      const visitsInRadius = sortedByProximity.filter(
        (p) => p.type === 'visit' && (p.distanceKm ?? 9999) <= radius
      );
      if (visitsInRadius.length >= 5) {
        regionalVisits = visitsInRadius;
        break;
      }
      if (visitsInRadius.length > regionalVisits.length) {
        regionalVisits = visitsInRadius;
      }
    }
  }
  if (regionalVisits.length < 5) {
    regionalVisits = sortedByProximity.filter((p) => p.type === 'visit').slice(0, 10);
  }

  const busyLocations = [...regionalVisits]
    .sort((a, b) => b.crowd.densityPercent - a.crowd.densityPercent)
    .slice(0, 5);

  const quietLocations = [...regionalVisits]
    .sort((a, b) => a.crowd.densityPercent - b.crowd.densityPercent)
    .slice(0, 5);

  const popularLocations = [...regionalVisits]
    .sort((a, b) => b.popularityScore - a.popularityScore)
    .slice(0, 5);

  const categories: PlaceCategory[] = [
    'Temples',
    'Malls',
    'Parks',
    'Tourist Places',
    'Restaurants',
    'Transport',
    'Markets',
    'Events',
  ];

  const categoryBreakdown = categories.map((cat) => {
    const group = regionalSummaries.filter((p) => p.category === cat);
    const avg = group.length
      ? Math.round(group.reduce((s, p) => s + p.crowd.densityPercent, 0) / group.length)
      : 0;
    return {
      category: cat,
      averageIntensity: avg,
      placeCount: group.length,
      dominantLevel: scoreToCrowdLevel(avg),
    };
  });

  const regionalPlaceIds = new Set(regionalSummaries.map((p) => p.id));
  const regionalPlaceDefs = INDIA_PLACES.filter((p) => regionalPlaceIds.has(p.id));
  const rhythmPool = regionalPlaceDefs.length > 0 ? regionalPlaceDefs : INDIA_PLACES;

  const displayHours = [6, 8, 10, 12, 14, 16, 18, 20, 22];
  const hourlyCityRhythm = displayHours.map((h) => {
    const avg = Math.round(
      rhythmPool.reduce((acc, p) => {
        const val = clock.isWeekend
          ? p.weekdayCurve[h] * p.weekendMultiplier
          : p.weekdayCurve[h];
        return acc + Math.min(95, val);
      }, 0) / rhythmPool.length
    );
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return {
      hourLabel: `${h12} ${suffix}`,
      intensity: avg,
      label: scoreToCrowdLevel(avg),
    };
  });

  const trafficPool = regionalSummaries.length > 0 ? regionalSummaries : allSummaries;
  const avgTrafficIntensity = Math.round(
    trafficPool.reduce((acc, p) => {
      const w =
        p.trafficLevel === 'Severe'
          ? 85
          : p.trafficLevel === 'Heavy'
          ? 68
          : p.trafficLevel === 'Moderate'
          ? 45
          : 20;
      return acc + w;
    }, 0) / trafficPool.length
  );

  const overallTrafficLevel: TrafficLevel =
    avgTrafficIntensity >= 75
      ? 'Severe'
      : avgTrafficIntensity >= 55
      ? 'Heavy'
      : avgTrafficIntensity >= 35
      ? 'Moderate'
      : 'Smooth';

  const unusualActivity = regionalSummaries
    .filter((p) => p.crowd.recentReportCount > 0 || p.crowd.densityPercent >= 74)
    .slice(0, 4)
    .map((p) => ({
      placeId: p.id,
      placeName: p.name,
      category: p.category,
      reason:
        p.crowd.recentReportCount > 0
          ? `Updated by ${p.crowd.recentReportCount} visitor ${
              p.crowd.recentReportCount === 1 ? 'report' : 'reports'
            } in the last 90 minutes`
          : p.crowd.comparisonToTypical,
      crowdLevel: p.crowd.crowdLevel,
      source: p.crowd.source,
    }));

  return {
    cityName: displayCityName,
    generatedAt: new Date().toISOString(),
    weather: weatherPayload.current,
    overallTraffic: {
      level: overallTrafficLevel,
      summary:
        overallTrafficLevel === 'Heavy' || overallTrafficLevel === 'Severe'
          ? `Peak arterial corridor pressure across ${displayCityName} junctions.`
          : overallTrafficLevel === 'Moderate'
          ? `Manageable flow across primary ${displayCityName} corridors with localized junction queues.`
          : `Smooth traffic movement across major ${displayCityName} avenues.`,
      source: 'ESTIMATED',
      isDemoData: true,
    },
    busyLocations,
    quietLocations,
    popularLocations,
    categoryBreakdown,
    hourlyCityRhythm,
    unusualActivity,
    transparencyNote: `Weather readings are fetched live from Open-Meteo for ${displayCityName}, and surrounding arterial corridors use TomTom Traffic Flow telemetry. Crowd indices combine anonymous visitor reports with historical baseline patterns across tracked ${displayCityName} locations.`,
  };
}

export function submitLocalCrowdReport(params: {
  placeId: string;
  crowdLevel: CrowdLevel;
  waitMinutes?: number;
  note?: string;
}): {report: UserCrowdReport} {
  const validLevels: CrowdLevel[] = ['Low', 'Moderate', 'High', 'Very High'];
  if (!INDIA_PLACES.some((p) => p.id === params.placeId)) {
    throw new Error('Location not found.');
  }
  if (!validLevels.includes(params.crowdLevel)) {
    throw new Error('Invalid crowd level.');
  }
  const report = saveLocalCrowdReport({
    placeId: params.placeId,
    crowdLevel: params.crowdLevel,
    waitMinutes: params.waitMinutes,
    note: params.note,
  });
  return {report};
}
