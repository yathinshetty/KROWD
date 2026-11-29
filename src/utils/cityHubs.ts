export interface KarnatakaHub {
  name: string;
  lat: number;
  lon: number;
  aliases?: string[];
}

export type CityHub = KarnatakaHub;

export const BENGALURU_DEFAULT_COORDS = {
  lat: 12.9716,
  lon: 77.5946,
} as const;

export const INDIA_DEFAULT_OVERVIEW = {
  lat: 21.5937,
  lon: 78.9629,
} as const;

export const KARNATAKA_HUBS: KarnatakaHub[] = [
  {name: 'Bengaluru', lat: 12.9716, lon: 77.5946, aliases: ['bangalore', 'blr']},
  {name: 'Mysuru', lat: 12.2958, lon: 76.6394, aliases: ['mysore']},
  {name: 'Mangaluru', lat: 12.9141, lon: 74.856, aliases: ['mangalore']},
  {name: 'Udupi', lat: 13.3409, lon: 74.7421},
  {name: 'Coorg', lat: 12.4244, lon: 75.7382, aliases: ['madikeri', 'kodagu']},
  {name: 'Chikkamagaluru', lat: 13.3161, lon: 75.772, aliases: ['chikmagalur']},
  {name: 'Hassan', lat: 13.0072, lon: 76.0962},
  {name: 'Mandya', lat: 12.5218, lon: 76.8951},
  {name: 'Tumakuru', lat: 13.3392, lon: 77.114, aliases: ['tumkur']},
  {name: 'Shivamogga', lat: 13.9299, lon: 75.5681, aliases: ['shimoga']},
  {name: 'Chitradurga', lat: 14.2251, lon: 76.398},
  {name: 'Davangere', lat: 14.4644, lon: 75.9218},
  {name: 'Hubballi', lat: 15.3647, lon: 75.124, aliases: ['hubli']},
  {name: 'Dharwad', lat: 15.4589, lon: 75.0078},
  {name: 'Belagavi', lat: 15.8497, lon: 74.4977, aliases: ['belgaum']},
  {name: 'Hampi', lat: 15.335, lon: 76.46, aliases: ['hosapete', 'hospet']},
  {name: 'Karwar', lat: 14.8136, lon: 74.1297},
  {name: 'Gokarna', lat: 14.5479, lon: 74.3188},
  {name: 'Vijayapura', lat: 16.8302, lon: 75.71, aliases: ['bijapur']},
  {name: 'Kalaburagi', lat: 17.3297, lon: 76.8343, aliases: ['gulbarga']},
  {name: 'Bidar', lat: 17.9104, lon: 77.5199},
];

export const INDIA_HUBS: CityHub[] = [
  ...KARNATAKA_HUBS,
  // North India
  {name: 'New Delhi', lat: 28.6139, lon: 77.209, aliases: ['delhi', 'delhi ncr']},
  {name: 'Gurugram', lat: 28.4595, lon: 77.0266, aliases: ['gurgaon']},
  {name: 'Noida', lat: 28.5355, lon: 77.391},
  {name: 'Agra', lat: 27.1767, lon: 78.0081},
  {name: 'Mathura', lat: 27.4924, lon: 77.6737, aliases: ['vrindavan']},
  {name: 'Varanasi', lat: 25.3176, lon: 82.9739, aliases: ['banaras', 'kashi']},
  {name: 'Ayodhya', lat: 26.7922, lon: 82.1998},
  {name: 'Prayagraj', lat: 25.4358, lon: 81.8463, aliases: ['allahabad']},
  {name: 'Lucknow', lat: 26.8467, lon: 80.9462},
  {name: 'Kanpur', lat: 26.4499, lon: 80.3319},
  {name: 'Jaipur', lat: 26.9124, lon: 75.7873},
  {name: 'Udaipur', lat: 24.5854, lon: 73.7125},
  {name: 'Jodhpur', lat: 26.2389, lon: 73.0243},
  {name: 'Jaisalmer', lat: 26.9157, lon: 70.9083},
  {name: 'Pushkar', lat: 26.4899, lon: 74.5511, aliases: ['ajmer']},
  {name: 'Bikaner', lat: 28.0229, lon: 73.3119},
  {name: 'Mount Abu', lat: 24.5926, lon: 72.7156},
  {name: 'Haridwar', lat: 29.9457, lon: 78.1642},
  {name: 'Rishikesh', lat: 30.0869, lon: 78.2676},
  {name: 'Dehradun', lat: 30.3165, lon: 78.0322, aliases: ['mussoorie']},
  {name: 'Nainital', lat: 29.3919, lon: 79.4542},
  {name: 'Shimla', lat: 31.1048, lon: 77.1734},
  {name: 'Manali', lat: 32.2432, lon: 77.1892, aliases: ['kasol', 'kullu']},
  {name: 'Dharamshala', lat: 32.219, lon: 76.3234, aliases: ['mcleod ganj']},
  {name: 'Spiti', lat: 32.2461, lon: 78.0349, aliases: ['kaza']},
  {name: 'Amritsar', lat: 31.634, lon: 74.8723},
  {name: 'Chandigarh', lat: 30.7333, lon: 76.7794},
  {name: 'Jammu', lat: 32.7266, lon: 74.857, aliases: ['katra', 'vaishno devi']},
  {name: 'Srinagar', lat: 34.0837, lon: 74.7973, aliases: ['gulmarg', 'pahalgam', 'kashmir']},
  {name: 'Leh', lat: 34.1526, lon: 77.5771, aliases: ['ladakh']},
  // West India
  {name: 'Mumbai', lat: 19.076, lon: 72.8777, aliases: ['bombay']},
  {name: 'Pune', lat: 18.5204, lon: 73.8567},
  {name: 'Lonavala', lat: 18.7557, lon: 73.4091},
  {name: 'Mahabaleshwar', lat: 17.9237, lon: 73.6586},
  {name: 'Aurangabad', lat: 19.8762, lon: 75.3433, aliases: ['ajanta', 'ellora']},
  {name: 'Nashik', lat: 19.9975, lon: 73.7898},
  {name: 'Shirdi', lat: 19.7645, lon: 74.4762},
  {name: 'Kolhapur', lat: 16.705, lon: 74.2433},
  {name: 'Nagpur', lat: 21.1458, lon: 79.0882},
  {name: 'Goa', lat: 15.4909, lon: 73.8278, aliases: ['panaji', 'panjim', 'madgaon', 'margao']},
  {name: 'Ahmedabad', lat: 23.0225, lon: 72.5714, aliases: ['gandhinagar']},
  {name: 'Vadodara', lat: 22.3072, lon: 73.1812, aliases: ['baroda']},
  {name: 'Surat', lat: 21.1702, lon: 72.8311},
  {name: 'Kevadia', lat: 21.838, lon: 73.7191, aliases: ['statue of unity']},
  {name: 'Somnath', lat: 20.888, lon: 70.4012},
  {name: 'Dwarka', lat: 22.2442, lon: 68.9685},
  {name: 'Kutch', lat: 23.7337, lon: 69.8597, aliases: ['bhuj', 'rann of kutch']},
  // South India (non-Karnataka)
  {name: 'Hyderabad', lat: 17.385, lon: 78.4867, aliases: ['secunderabad']},
  {name: 'Warangal', lat: 17.9689, lon: 79.5941},
  {name: 'Visakhapatnam', lat: 17.6868, lon: 83.2185, aliases: ['vizag', 'araku']},
  {name: 'Vijayawada', lat: 16.5062, lon: 80.648},
  {name: 'Tirupati', lat: 13.6288, lon: 79.4192, aliases: ['tirumala']},
  {name: 'Chennai', lat: 13.0827, lon: 80.2707, aliases: ['madras']},
  {name: 'Madurai', lat: 9.9252, lon: 78.1198},
  {name: 'Mahabalipuram', lat: 12.6269, lon: 80.1927},
  {name: 'Thanjavur', lat: 10.787, lon: 79.1378},
  {name: 'Rameswaram', lat: 9.2876, lon: 79.3129},
  {name: 'Kanyakumari', lat: 8.0883, lon: 77.5385},
  {name: 'Ooty', lat: 11.4102, lon: 76.695, aliases: ['coonoor', 'nilgiris']},
  {name: 'Kodaikanal', lat: 10.2381, lon: 77.4892},
  {name: 'Coimbatore', lat: 11.0168, lon: 76.9558},
  {name: 'Pondicherry', lat: 11.9416, lon: 79.8083, aliases: ['puducherry', 'auroville']},
  {name: 'Kochi', lat: 9.9312, lon: 76.2673, aliases: ['cochin', 'ernakulam', 'fort kochi']},
  {name: 'Munnar', lat: 10.0889, lon: 77.0595},
  {name: 'Alleppey', lat: 9.4981, lon: 76.3388, aliases: ['alappuzha', 'kumarakom']},
  {name: 'Varkala', lat: 8.7379, lon: 76.7163},
  {name: 'Wayanad', lat: 11.6854, lon: 76.132},
  {name: 'Kozhikode', lat: 11.2588, lon: 75.7804, aliases: ['calicut']},
  {name: 'Thiruvananthapuram', lat: 8.5241, lon: 76.9366, aliases: ['trivandrum', 'kovalam']},
  {name: 'Port Blair', lat: 11.6234, lon: 92.7265, aliases: ['andaman', 'havelock']},
  // East & Northeast India
  {name: 'Kolkata', lat: 22.5726, lon: 88.3639, aliases: ['calcutta', 'howrah']},
  {name: 'Darjeeling', lat: 27.041, lon: 88.2663, aliases: ['kalimpong', 'siliguri']},
  {name: 'Puri', lat: 19.8135, lon: 85.8312, aliases: ['konark']},
  {name: 'Bhubaneswar', lat: 20.2961, lon: 85.8245},
  {name: 'Bodh Gaya', lat: 24.6961, lon: 84.9869, aliases: ['gaya']},
  {name: 'Patna', lat: 25.5941, lon: 85.1376, aliases: ['nalanda']},
  {name: 'Ranchi', lat: 23.3441, lon: 85.3096},
  {name: 'Jamshedpur', lat: 22.8046, lon: 86.2029},
  {name: 'Guwahati', lat: 26.1445, lon: 91.7362},
  {name: 'Kaziranga', lat: 26.5775, lon: 93.1711},
  {name: 'Shillong', lat: 25.5788, lon: 91.8933},
  {name: 'Cherrapunji', lat: 25.2702, lon: 91.7323, aliases: ['sohra', 'dawki']},
  {name: 'Gangtok', lat: 27.3314, lon: 88.6138, aliases: ['sikkim', 'pelling']},
  {name: 'Tawang', lat: 27.5861, lon: 91.8594, aliases: ['ziro']},
  {name: 'Imphal', lat: 24.817, lon: 93.9368},
  {name: 'Kohima', lat: 25.6751, lon: 94.1086, aliases: ['dimapur']},
  {name: 'Agartala', lat: 23.8315, lon: 91.2868},
  {name: 'Aizawl', lat: 23.7271, lon: 92.7176},
  // Central India
  {name: 'Bhopal', lat: 23.2599, lon: 77.4126, aliases: ['sanchi']},
  {name: 'Indore', lat: 22.7196, lon: 75.8577},
  {name: 'Ujjain', lat: 23.1765, lon: 75.7885},
  {name: 'Khajuraho', lat: 24.8318, lon: 79.9199, aliases: ['orchha']},
  {name: 'Gwalior', lat: 26.2183, lon: 78.1828},
  {name: 'Jabalpur', lat: 23.1815, lon: 79.9864, aliases: ['kanha', 'bandhavgarh', 'pachmarhi']},
  {name: 'Raipur', lat: 21.2514, lon: 81.6296},
  {name: 'Jagdalpur', lat: 19.0785, lon: 82.0215, aliases: ['bastar', 'chitrakote']},
];

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface ResolvedCityContext {
  cityName: string;
  lat: number;
  lon: number;
  isDetected: boolean;
}

export function resolveNearestCity(
  lat?: number | null,
  lon?: number | null
): ResolvedCityContext {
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
    };
  }

  let nearest = INDIA_HUBS[0];
  let bestDist = Infinity;

  for (const hub of INDIA_HUBS) {
    const d = distanceKm(lat, lon, hub.lat, hub.lon);
    if (d < bestDist) {
      bestDist = d;
      nearest = hub;
    }
  }

  return {
    cityName: nearest.name,
    lat,
    lon,
    isDetected: true,
  };
}

export function findCityHubInQuery(query: string): CityHub | null {
  const q = query.trim().toLowerCase();
  if (q.length < 3) return null;

  // 1. Exact match on hub name or alias
  for (const hub of INDIA_HUBS) {
    const terms = [hub.name.toLowerCase(), ...(hub.aliases ?? [])];
    if (terms.some((t) => t === q)) {
      return hub;
    }
  }

  // 2. Prefix match on hub name or alias
  for (const hub of INDIA_HUBS) {
    const terms = [hub.name.toLowerCase(), ...(hub.aliases ?? [])];
    if (terms.some((t) => t.startsWith(q))) {
      return hub;
    }
  }

  // 3. Whole-word match inside longer search phrases
  for (const hub of INDIA_HUBS) {
    const terms = [hub.name.toLowerCase(), ...(hub.aliases ?? [])];
    if (
      terms.some((t) => {
        const escaped = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(q);
      })
    ) {
      return hub;
    }
  }

  return null;
}

