const SUPPORTED_TRIP_TYPES = new Set(['POINT_TO_POINT', 'LOCAL', 'AIRPORT', 'OUTSTATION', 'ROUND_TRIP']);

function normalizeTripType(value) {
  const clean = String(value || '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (clean.includes('POINT') || clean.includes('CITY') || clean.includes('DROP') || clean.includes('RAPIDO') || clean.includes('PER_KM')) return 'POINT_TO_POINT';
  if (clean.includes('LOCAL') || clean.includes('RENTAL') || clean.includes('8HR')) return 'LOCAL';
  if (clean.includes('AIRPORT')) return 'AIRPORT';
  if (clean.includes('ROUND')) return 'ROUND_TRIP';
  if (clean.includes('OUTSTATION') || clean.includes('ONE_WAY')) return 'OUTSTATION';
  if (SUPPORTED_TRIP_TYPES.has(clean)) return clean;
  return 'OUTSTATION'; // default safe fallback
}

// Comprehensive Karnataka & South India Highway Distance & City Transit Matrix
const KNOWN_COORDINATES = {
  // Major Karnataka & South India Hubs
  'bangalore': { lat: 12.9716, lng: 77.5946 },
  'bengaluru': { lat: 12.9716, lng: 77.5946 },
  'mysore': { lat: 12.2958, lng: 76.6394 },
  'mysuru': { lat: 12.2958, lng: 76.6394 },
  'coorg': { lat: 12.4244, lng: 75.7382 },
  'madikeri': { lat: 12.4244, lng: 75.7382 },
  'ooty': { lat: 11.4102, lng: 76.6950 },
  'chikmagalur': { lat: 13.3161, lng: 75.7720 },
  'chikkamagaluru': { lat: 13.3161, lng: 75.7720 },
  'tirupati': { lat: 13.6288, lng: 79.4192 },
  'hampi': { lat: 15.3350, lng: 76.4600 },
  'airport': { lat: 13.1986, lng: 77.7066 },
  'kempegowda airport': { lat: 13.1986, lng: 77.7066 },
  'blr airport': { lat: 13.1986, lng: 77.7066 },
  'mangalore': { lat: 12.9141, lng: 74.8560 },
  'mangaluru': { lat: 12.9141, lng: 74.8560 },
  'hassan': { lat: 13.0033, lng: 76.1004 },
  'wayanad': { lat: 11.6854, lng: 76.1320 },
  'pondicherry': { lat: 11.9416, lng: 79.8083 },
  'puducherry': { lat: 11.9416, lng: 79.8083 },
  'chennai': { lat: 13.0827, lng: 80.2707 },
  'goa': { lat: 15.2993, lng: 74.1240 },
  'panaji': { lat: 15.4909, lng: 73.8278 },
  'udupi': { lat: 13.3409, lng: 74.7421 },
  'gokarna': { lat: 14.5479, lng: 74.3188 },
  'murudeshwar': { lat: 14.0940, lng: 74.4899 },
  'hubli': { lat: 15.3647, lng: 75.1240 },
  'hubballi': { lat: 15.3647, lng: 75.1240 },
  'belgaum': { lat: 15.8497, lng: 74.4977 },
  'belagavi': { lat: 15.8497, lng: 74.4977 },
  'davanagere': { lat: 14.4644, lng: 75.9218 },
  'shimoga': { lat: 13.9299, lng: 75.5681 },
  'shivamogga': { lat: 13.9299, lng: 75.5681 },
  'sakleshpur': { lat: 12.9438, lng: 75.7869 },
  'bandipur': { lat: 11.6664, lng: 76.6291 },
  'kabini': { lat: 11.9261, lng: 76.2711 },
  'nagarhole': { lat: 12.0314, lng: 76.1207 },
  'shravanabelagola': { lat: 12.8569, lng: 76.4862 },
  'dharmasthala': { lat: 12.9564, lng: 75.3789 },
  'subramanya': { lat: 12.6644, lng: 75.6186 },
  'kukke': { lat: 12.6644, lng: 75.6186 },
  'coimbatore': { lat: 11.0168, lng: 76.9558 },
  'kodaikanal': { lat: 10.2381, lng: 77.4892 },
  'salem': { lat: 11.6643, lng: 78.1460 },
  'hyderabad': { lat: 17.3850, lng: 78.4867 },
  'rameshwaram': { lat: 9.2876, lng: 79.3129 },
  'rameswaram': { lat: 9.2876, lng: 79.3129 },
  'madurai': { lat: 9.9252, lng: 78.1198 },
  'kanyakumari': { lat: 8.0883, lng: 77.5385 },

  // Bangalore City Localities & Suburbs (Verified Map Coordinates)
  'uttarahalli': { lat: 12.9056, lng: 77.5458 },
  'uttarahalli hobli': { lat: 12.9056, lng: 77.5458 },
  'indiranagar': { lat: 12.9784, lng: 77.6408 },
  'indiranagar 100ft road': { lat: 12.9784, lng: 77.6408 },
  '100 feet road': { lat: 12.9784, lng: 77.6408 },
  'jp nagar': { lat: 12.9063, lng: 77.5857 },
  'jayanagar': { lat: 12.9308, lng: 77.5838 },
  'padmanabhanagar': { lat: 12.9180, lng: 77.5577 },
  'chikkalasandra': { lat: 12.9100, lng: 77.5480 },
  'banashankari': { lat: 12.9255, lng: 77.5468 },
  'rr nagar': { lat: 12.9274, lng: 77.5154 },
  'rajarajeshwari nagar': { lat: 12.9274, lng: 77.5154 },
  'basavanagudi': { lat: 12.9416, lng: 77.5755 },
  'vijayanagar': { lat: 12.9719, lng: 77.5306 },
  'nagarbhavi': { lat: 12.9610, lng: 77.5097 },
  'kengeri': { lat: 12.9081, lng: 77.4862 },
  'chandra layout': { lat: 12.9555, lng: 77.5273 },
  'chamarajpet': { lat: 12.9587, lng: 77.5670 },
  'rajajinagar': { lat: 12.9982, lng: 77.5530 },
  'malleshwaram': { lat: 13.0031, lng: 77.5643 },
  'yeshwanthpur': { lat: 13.0238, lng: 77.5489 },
  'peenya': { lat: 13.0285, lng: 77.5197 },
  'hebbal': { lat: 13.0358, lng: 77.5970 },
  'yelahanka': { lat: 13.1007, lng: 77.5963 },
  'majestic': { lat: 12.9767, lng: 77.5713 },
  'mg road': { lat: 12.9756, lng: 77.6066 },
  'brigade road': { lat: 12.9720, lng: 77.6070 },
  'shivajinagar': { lat: 12.9863, lng: 77.6047 },
  'koramangala': { lat: 12.9352, lng: 77.6245 },
  'hsr layout': { lat: 12.9121, lng: 77.6446 },
  'btm layout': { lat: 12.9166, lng: 77.6101 },
  'silk board': { lat: 12.9172, lng: 77.6228 },
  'bellandur': { lat: 12.9304, lng: 77.6784 },
  'sarjapur': { lat: 12.8601, lng: 77.7865 },
  'sarjapur road': { lat: 12.9100, lng: 77.6800 },
  'marathahalli': { lat: 12.9591, lng: 77.6974 },
  'whitefield': { lat: 12.9698, lng: 77.7499 },
  'kr puram': { lat: 13.0075, lng: 77.6959 },
  'electronic city': { lat: 12.8399, lng: 77.6770 },
  'bannerghatta': { lat: 12.8009, lng: 77.5777 },
  'bannerghatta road': { lat: 12.8900, lng: 77.5950 },
  'gottigere': { lat: 12.8559, lng: 77.5886 },
  'hulimavu': { lat: 12.8772, lng: 77.6004 },
  'arekere': { lat: 12.8856, lng: 77.5970 },
  'bilekahalli': { lat: 12.8992, lng: 77.6095 },
  'begur': { lat: 12.8758, lng: 77.6305 },
  'konanakunte': { lat: 12.8832, lng: 77.5675 },
  'yelachenahalli': { lat: 12.8959, lng: 77.5701 },
  'bommanahalli': { lat: 12.9030, lng: 77.6247 },
  'bommasandra': { lat: 12.8167, lng: 77.6845 },
  'mahadevapura': { lat: 12.9879, lng: 77.6897 },
  'hoodi': { lat: 12.9922, lng: 77.7159 },
  'brookefield': { lat: 12.9652, lng: 77.7176 },
  'kundalahalli': { lat: 12.9628, lng: 77.7151 },
  'hennur': { lat: 13.0389, lng: 77.6425 },
  'kothanur': { lat: 13.0616, lng: 77.6496 },
  'thanisandra': { lat: 13.0558, lng: 77.6335 },
  'jakkur': { lat: 13.0764, lng: 77.6063 },
  'banaswadi': { lat: 13.0104, lng: 77.6482 },
  'horamavu': { lat: 13.0273, lng: 77.6619 },
  'ramamurthy nagar': { lat: 13.0163, lng: 77.6785 },
  'ulsoor': { lat: 12.9817, lng: 77.6286 },
  'madiwala': { lat: 12.9226, lng: 77.6174 },
  '560083': { lat: 12.8559, lng: 77.5886 },
  '560061': { lat: 12.9056, lng: 77.5458 },
  '560076': { lat: 12.8856, lng: 77.5970 },
  '560078': { lat: 12.8980, lng: 77.5840 },
  '560100': { lat: 12.8399, lng: 77.6770 },
  '560066': { lat: 12.9698, lng: 77.7499 },
  '560037': { lat: 12.9591, lng: 77.6974 },
  '560034': { lat: 12.9352, lng: 77.6245 },
  '560038': { lat: 12.9784, lng: 77.6408 },
  '560023': { lat: 12.9767, lng: 77.5713 },
  'domlur': { lat: 12.9609, lng: 77.6387 },
  'hal': { lat: 12.9553, lng: 77.6644 },
  'cv raman nagar': { lat: 12.9855, lng: 77.6639 },
  'kalyan nagar': { lat: 13.0280, lng: 77.6392 },
  'kammanahalli': { lat: 13.0159, lng: 77.6378 },
  'rt nagar': { lat: 13.0247, lng: 77.5948 },
  'frazer town': { lat: 12.9972, lng: 77.6133 }
};

// Exact Verified Driving Distance Table (km) for popular routes
const HIGHWAY_DISTANCES = {
  // Cross-Town Bangalore City Distances
  'uttarahalli_indiranagar': 18,
  'indiranagar_uttarahalli': 18,
  'uttarahalli_kempegowda airport': 48,
  'uttarahalli_airport': 48,
  'uttarahalli_whitefield': 28,
  'uttarahalli_electronic city': 22,
  'uttarahalli_koramangala': 14,
  'uttarahalli_majestic': 13,
  'uttarahalli_hebbal': 24,
  'uttarahalli_yelahanka': 32,
  'uttarahalli_jayanagar': 9,
  'uttarahalli_banashankari': 5,
  'whitefield_yelahanka': 28,
  'whitefield_koramangala': 18,
  'whitefield_electronic city': 26,
  'whitefield_hebbal': 24,
  'whitefield_majestic': 22,
  'whitefield_banashankari': 26,
  'indiranagar_electronic city': 20,
  'indiranagar_yelahanka': 21,
  'koramangala_electronic city': 15,
  'koramangala_hebbal': 17,
  'koramangala_majestic': 10,
  'koramangala_yelahanka': 24,
  'hebbal_electronic city': 32,
  'hebbal_yelahanka': 12,
  'hebbal_majestic': 11,
  'banashankari_whitefield': 26,
  'banashankari_electronic city': 19,
  'kengeri_hebbal': 25,
  'kengeri_whitefield': 34,
  'kengeri_electronic city': 24,
  'kengeri_indiranagar': 21,
  'kengeri_yelahanka': 31,
  'gottigere_majestic': 19,
  'gottigere_ksr bengaluru': 19,
  'gottigere_indiranagar': 18,
  'gottigere_whitefield': 27,
  'gottigere_electronic city': 15,
  'gottigere_koramangala': 12,
  'gottigere_kempegowda airport': 49,
  'gottigere_airport': 49,
  'hulimavu_majestic': 16,
  'jp nagar_yelahanka': 27,
  'jayanagar_yelahanka': 24,
  'majestic_yelahanka': 16,
  'banashankari_indiranagar': 14,
  'jayanagar_indiranagar': 11,
  'koramangala_indiranagar': 7,
  'majestic_indiranagar': 9,
  'whitefield_indiranagar': 16,
  'marathahalli_indiranagar': 10,
  'hebbal_indiranagar': 12,
  'electronic city_indiranagar': 20,

  // Highway Intercity Distances
  'uttarahalli_mysore': 145,
  'uttarahalli_mysuru': 145,
  'mysore_uttarahalli': 145,
  'mysuru_uttarahalli': 145,
  'bangalore_mysore': 145,
  'bengaluru_mysore': 145,
  'bengaluru_mysuru': 145,
  'bangalore_mysuru': 145,
  'bangalore_coorg': 250,
  'bengaluru_coorg': 250,
  'bangalore_madikeri': 250,
  'bangalore_ooty': 275,
  'bengaluru_ooty': 275,
  'bangalore_chikmagalur': 245,
  'bengaluru_chikkamagaluru': 245,
  'bangalore_tirupati': 250,
  'bengaluru_tirupati': 250,
  'bangalore_hampi': 340,
  'bengaluru_hampi': 340,
  'bangalore_kempegowda airport': 38,
  'bangalore_airport': 38,
  'bengaluru_kempegowda airport': 38,
  'bangalore_mangalore': 350,
  'bengaluru_mangalore': 350,
  'bangalore_hassan': 185,
  'bangalore_wayanad': 280,
  'bangalore_pondicherry': 310,
  'bangalore_chennai': 345,
  'bengaluru_chennai': 345,
  'bangalore_hyderabad': 570,
  'bengaluru_hyderabad': 570,
  'bangalore_rameshwaram': 600,
  'bengaluru_rameshwaram': 600,
  'bangalore_rameswaram': 600,
  'bengaluru_rameswaram': 600,
  'bangalore_madurai': 435,
  'bengaluru_madurai': 435,
  'bangalore_goa': 560,
  'bangalore_udupi': 400,
  'bangalore_gokarna': 490,
  'bangalore_murudeshwar': 490,
  'bangalore_hubli': 410,
  'bangalore_belgaum': 505,
  'bangalore_davanagere': 260,
  'bangalore_shimoga': 300,
  'bangalore_sakleshpur': 220,
  'bangalore_bandipur': 220,
  'bangalore_dharmasthala': 300,
  'bangalore_kodaikanal': 465,
  'mysore_coorg': 120,
  'mysore_ooty': 125,
  'mysore_bandipur': 75,
  'mysore_wayanad': 130,
  'mysore_kempegowda airport': 180,
  'yelahanka_banashankari': 28,
  'yelahanka_kempegowda airport': 18,
  'yelahanka_airport': 18,
  'banashankari_kempegowda airport': 45,
  'whitefield_kempegowda airport': 42,
  'koramangala_kempegowda airport': 40,
  'electronic city_kempegowda airport': 54,
  'hsr layout_kempegowda airport': 43,
  'indiranagar_kempegowda airport': 38,
  'majestic_kempegowda airport': 33,
  'hebbal_kempegowda airport': 26
};

const GENERIC_CITY_KEYS = new Set(['bangalore', 'bengaluru', 'karnataka', 'city']);

function extractLocationKey(text) {
  const clean = String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!clean) return null;
  const allKeys = Object.keys(KNOWN_COORDINATES);
  const specificKeys = allKeys.filter(k => !GENERIC_CITY_KEYS.has(k)).sort((a, b) => b.length - a.length);
  for (const key of specificKeys) {
    if (clean.includes(key)) return key;
  }
  for (const key of GENERIC_CITY_KEYS) {
    if (KNOWN_COORDINATES[key] && clean.includes(key)) return key;
  }
  return null;
}

const ROUTE_METADATA = {
  'uttarahalli_indiranagar': {
    minKm: 17,
    maxKm: 22,
    via: 'via Marenahalli Rd and 100 Feet Rd',
    durationMinutes: 65,
    durationText: '~1 hr 5 mins'
  },
  'indiranagar_uttarahalli': {
    minKm: 17,
    maxKm: 22,
    via: 'via 100 Feet Rd and Marenahalli Rd',
    durationMinutes: 65,
    durationText: '~1 hr 5 mins'
  }
};

function calculateHaversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const airDistance = R * c;
  // Road distance is typically 1.30x to 1.40x air distance in South India
  return Math.round(airDistance * 1.35 * 10) / 10;
}

async function getGoogleRoute(pickup, destination) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) return null; // Fallback to internal matrix

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'routes.distanceMeters,routes.duration'
      },
      body: JSON.stringify({
        origin: { address: pickup },
        destination: { address: destination },
        travelMode: 'DRIVE',
        regionCode: 'IN',
        languageCode: 'en-IN'
      }),
      signal: controller.signal
    });
    if (!response.ok) return null;
    const data = await response.json();
    const route = data.routes?.[0];
    const distanceKm = Number(route?.distanceMeters) / 1000;
    const durationSeconds = Number.parseFloat(String(route?.duration || '').replace(/s$/, ''));
    if (Number.isFinite(distanceKm) && distanceKm > 0) {
      return { 
        distanceKm: Math.round(distanceKm * 10) / 10, 
        durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : Math.round((distanceKm / 45) * 3600) 
      };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function enrichRouteDetails(distanceKm, key1, key2, tripType) {
  const km = Math.round(distanceKm * 10) / 10;
  const pair1 = key1 && key2 ? `${key1}_${key2}` : '';
  const pair2 = key1 && key2 ? `${key2}_${key1}` : '';
  const specificMeta = ROUTE_METADATA[pair1] || ROUTE_METADATA[pair2];

  if (specificMeta) {
    return {
      distanceKm: km,
      distanceRange: `${specificMeta.minKm} km to ${specificMeta.maxKm} km`,
      durationSeconds: specificMeta.durationMinutes * 60,
      durationText: specificMeta.durationText,
      routeVia: specificMeta.via
    };
  }

  const isAirport = tripType === 'AIRPORT' || (key1 && key1.includes('airport')) || (key2 && key2.includes('airport'));
  const isOutstation = km > 45 || tripType === 'OUTSTATION' || tripType === 'ROUND_TRIP';
  const isCityTrip = !isOutstation && !isAirport && (tripType === 'POINT_TO_POINT' || km <= 45);

  if (isAirport) {
    const minKm = Math.max(1, Math.round(km * 0.95));
    const maxKm = Math.round(km * 1.15);
    const durMins = Math.max(30, Math.round((km / 45) * 60));
    return {
      distanceKm: km,
      distanceRange: `${minKm} km to ${maxKm} km`,
      durationSeconds: durMins * 60,
      durationText: `~${durMins} mins`,
      routeVia: 'via Bellary Road / Airport Elevated Expressway'
    };
  }

  if (isCityTrip) {
    const minKm = Math.max(1, Math.round(km * 0.94));
    const maxKm = Math.round(km * 1.22);
    // Bangalore traffic speed average ~18 km/h
    const durMins = Math.max(15, Math.round((km / 18) * 60));
    const durationText = durMins >= 60 
      ? `~${Math.floor(durMins / 60)} hr ${durMins % 60 ? (durMins % 60) + ' mins' : ''}`
      : `~${durMins} mins`;
    return {
      distanceKm: km,
      distanceRange: `${minKm} km to ${maxKm} km`,
      durationSeconds: durMins * 60,
      durationText: durationText,
      routeVia: km >= 15 ? 'via Outer Ring Rd & City Corridors' : 'via City Arterial Roads'
    };
  }

  // Highway / Outstation
  const hours = Math.floor(km / 55);
  const remainingMins = Math.round(((km % 55) / 55) * 60);
  const durSecs = Math.round((km / 55) * 3600);
  const durationText = hours > 0 
    ? `~${hours} hr${hours > 1 ? 's' : ''} ${remainingMins > 0 ? remainingMins + ' mins' : ''}`.trim()
    : `~${remainingMins} mins`;
  const isMysore = (key1 && key1.includes('mysor')) || (key2 && key2.includes('mysor'));
  const routeVia = isMysore 
    ? 'via Bengaluru-Mysuru Expressway (NH 275)'
    : 'via National & State Highway Corridors';
  return {
    distanceKm: km,
    distanceRange: `${km} km`,
    durationSeconds: durSecs,
    durationText: durationText,
    routeVia: routeVia
  };
}

async function getDistanceAndDuration(pickup, destination, tripType) {
  const normTripType = normalizeTripType(tripType);
  const key1 = extractLocationKey(pickup);
  const key2 = extractLocationKey(destination);

  // 1. Try Google Routes API first if configured
  try {
    const googleResult = await getGoogleRoute(pickup, destination);
    if (googleResult) {
      const km = googleResult.distanceKm;
      const durSec = googleResult.durationSeconds;
      const minKm = Math.max(1, Math.round(km * 0.95));
      const maxKm = Math.round(km * 1.18);
      const durMins = Math.round(durSec / 60);
      const durationText = durMins >= 60 
        ? `~${Math.floor(durMins / 60)} hr ${durMins % 60 ? (durMins % 60) + ' mins' : ''}`
        : `~${durMins} mins`;
      return {
        distanceKm: km,
        distanceRange: `${minKm} km to ${maxKm} km`,
        durationSeconds: durSec,
        durationText: durationText,
        routeVia: 'via Google Maps Fast Route'
      };
    }
  } catch {}

  // 2. Try High Precision Highway Distance Table
  if (key1 && key2 && key1 !== key2) {
    const pair1 = `${key1}_${key2}`;
    const pair2 = `${key2}_${key1}`;
    if (HIGHWAY_DISTANCES[pair1]) {
      return enrichRouteDetails(HIGHWAY_DISTANCES[pair1], key1, key2, normTripType);
    }
    if (HIGHWAY_DISTANCES[pair2]) {
      return enrichRouteDetails(HIGHWAY_DISTANCES[pair2], key1, key2, normTripType);
    }

    // 3. Coordinate haversine calculation
    const c1 = KNOWN_COORDINATES[key1];
    const c2 = KNOWN_COORDINATES[key2];
    if (c1 && c2) {
      const km = calculateHaversineKm(c1.lat, c1.lng, c2.lat, c2.lng);
      return enrichRouteDetails(Math.max(8, km), key1, key2, normTripType);
    }
  }

  // 4. City / Local defaults if locations not recognized
  if (normTripType === 'LOCAL') {
    return {
      distanceKm: 80,
      distanceRange: '80 km included',
      durationSeconds: 8 * 3600,
      durationText: '8 Hours Full Day Rental',
      routeVia: 'City-wide flexible disposal'
    };
  }
  if (normTripType === 'AIRPORT') {
    return {
      distanceKm: 38,
      distanceRange: '35 km to 45 km',
      durationSeconds: 3600,
      durationText: '~55 mins',
      routeVia: 'via Bellary Road / Airport Expressway'
    };
  }
  if (normTripType === 'POINT_TO_POINT') {
    return {
      distanceKm: 18,
      distanceRange: '17 km to 22 km',
      durationSeconds: 3900,
      durationText: '~1 hr 5 mins',
      routeVia: 'via City Arterial Roads'
    };
  }

  // 5. Intelligent string heuristic based on Karnataka geography
  const pLower = String(pickup).toLowerCase();
  const dLower = String(destination).toLowerCase();
  let defaultKm = 145; // default intercity Bangalore - Mysore equivalent
  if (pLower.includes('mysor') || dLower.includes('mysor')) defaultKm = 145;
  else if (pLower.includes('coorg') || dLower.includes('coorg') || pLower.includes('madikeri') || dLower.includes('madikeri')) defaultKm = 250;
  else if (pLower.includes('ooty') || dLower.includes('ooty')) defaultKm = 275;
  else if (pLower.includes('chikmagalur') || dLower.includes('chikmagalur')) defaultKm = 245;
  else if (pLower.includes('tirupati') || dLower.includes('tirupati')) defaultKm = 250;
  else if (pLower.includes('hampi') || dLower.includes('hampi')) defaultKm = 340;
  else if (pLower.includes('airport') || dLower.includes('airport')) defaultKm = 38;

  return enrichRouteDetails(defaultKm, key1, key2, normTripType);
}

// Vehicle Rate Class Config (Realistic Commercial Karnataka Market Rates matching Tejas Travels)
function getVehicleRateConfig(vehicle) {
  const modelIdStr = `${vehicle.name || ''} ${vehicle.id || ''}`.toLowerCase();
  const name = `${vehicle.name || ''} ${vehicle.category || ''} ${vehicle.id || ''}`.toLowerCase();
  const seats = Number(vehicle.seats || 4);

  // 1. Bus (33-50 Seater)
  if (/bus/.test(modelIdStr) && seats >= 26) {
    return {
      vehicleClass: 'BUS',
      carLabel: '45 Seater Luxury Coach AC',
      discountPercent: 15,
      luggageCarrierFee: 499,
      localPackage: 12000, // 8hr/80km
      localExtraKm: 42,
      localExtraHr: 800,
      airportPackage: 9500,
      outstationOneWayRate: 45,
      outstationOneWayMin: 8500,
      outstationPerKm: 42,
      postLimitKmRate: 42,
      minKmPerDay: 400,
      driverBata: 1000
    };
  }

  // 2. Mini Bus (25 Seater)
  if (/mini.?bus/.test(modelIdStr) || (seats >= 18 && seats <= 25)) {
    return {
      vehicleClass: 'MINI_BUS',
      carLabel: '25 Seater Mini Bus AC',
      discountPercent: 15,
      luggageCarrierFee: 499,
      localPackage: 8500, // 8hr/80km
      localExtraKm: 34,
      localExtraHr: 600,
      airportPackage: 6500,
      outstationOneWayRate: 38,
      outstationOneWayMin: 6800,
      outstationPerKm: 34,
      postLimitKmRate: 34,
      minKmPerDay: 350,
      driverBata: 800
    };
  }

  // 3. Tempo Traveller 17 Seater
  if ((/tempo/.test(modelIdStr) && seats >= 14) || seats === 17) {
    return {
      vehicleClass: 'TEMPO_17',
      carLabel: '17 Seater Tempo Traveller AC',
      discountPercent: 18,
      luggageCarrierFee: 349,
      localPackage: 6500, // 8hr/80km
      localExtraKm: 28,
      localExtraHr: 500,
      airportPackage: 4500,
      outstationOneWayRate: 32,
      outstationOneWayMin: 5200,
      outstationPerKm: 28,
      postLimitKmRate: 28,
      minKmPerDay: 350,
      driverBata: 700
    };
  }

  // 4. Tempo Traveller 12 Seater
  if (/tempo/.test(modelIdStr) || (seats >= 8 && seats <= 13)) {
    return {
      vehicleClass: 'TEMPO_12',
      carLabel: '12 Seater Tempo Traveller AC',
      discountPercent: 18,
      luggageCarrierFee: 299,
      localPackage: 4500, // 8hr/80km
      localExtraKm: 24,
      localExtraHr: 400,
      airportPackage: 3500,
      outstationOneWayRate: 28,
      outstationOneWayMin: 4200,
      outstationPerKm: 24,
      postLimitKmRate: 24,
      minKmPerDay: 300,
      driverBata: 600
    };
  }

  // 5. Premium 6-Seater MPV (Hycross Tier) - check name/id only so Innova Crysta category doesn't collide
  if (/hycross/.test(modelIdStr)) {
    return {
      vehicleClass: 'HYCROSS',
      carLabel: '6 Seater Premium MPV AC Cab',
      discountPercent: 32,
      luggageCarrierFee: 249,
      localPackage: 4399, // 8hr/80km
      localExtraKm: 22,
      localExtraHr: 350,
      airportPackage: 2999,
      outstationOneWayRate: 25.793,
      outstationOneWayMin: 3450,
      outstationPerKm: 22.5,
      postLimitKmRate: 22,
      minKmPerDay: 300,
      driverBata: 550
    };
  }

  // 6. Executive 7-Seater MPV (Innova Tier)
  if (/innova/.test(name) || seats === 7) {
    return {
      vehicleClass: 'INNOVA',
      carLabel: '7 Seater Executive MPV AC Cab',
      discountPercent: 32,
      luggageCarrierFee: 249,
      localPackage: 3499, // 8hr/80km
      localExtraKm: 22,
      localExtraHr: 300,
      airportPackage: 2399,
      outstationOneWayRate: 25.51,
      outstationOneWayMin: 3300,
      outstationPerKm: 19.5,
      postLimitKmRate: 22,
      minKmPerDay: 300,
      driverBata: 500
    };
  }

  // 7. 6-Seater MUV / SUV AC Cab (Ertiga Tier)
  if (/ertiga|mpv/.test(name) || seats === 6) {
    return {
      vehicleClass: 'MPV',
      carLabel: '6 Seater MUV / SUV AC Cab',
      discountPercent: 23,
      luggageCarrierFee: 199,
      localPackage: 2799, // 8hr/80km
      localExtraKm: 21,
      localExtraHr: 250,
      airportPackage: 1799,
      outstationOneWayRate: 19.193,
      outstationOneWayMin: 2550,
      outstationPerKm: 16.5,
      postLimitKmRate: 21,
      minKmPerDay: 250,
      driverBata: 450
    };
  }

  // 8. 4-Seater Sedan AC Cab
  return {
    vehicleClass: 'SEDAN',
    carLabel: '4 Seater Sedan AC Cab',
    discountPercent: 9,
    luggageCarrierFee: 149,
    localPackage: 2199, // 8hr/80km
    localExtraKm: 18,
    localExtraHr: 200,
    airportPackage: 1399,
    outstationOneWayRate: 13.35,
    outstationOneWayMin: 1850,
    outstationPerKm: 13.5,
    postLimitKmRate: 18,
    minKmPerDay: 250,
    driverBata: 400
  };
}

function enrichMarketTaxes(baseFare, config, tripType, distanceKm, days = 1) {
  const gstAmount = Math.round(baseFare * 0.05);
  let tollCharges = 0;
  if (tripType === 'OUTSTATION') {
    const perKmToll = config.vehicleClass === 'MPV' ? 3.13 : (config.vehicleClass === 'INNOVA' || config.vehicleClass === 'HYCROSS') ? 2.662 : 2.64;
    tollCharges = Math.max(180, Math.round(distanceKm * perKmToll));
  } else if (tripType === 'ROUND_TRIP') {
    tollCharges = Math.max(250, Math.round(distanceKm * 2.2 * days));
  } else if (tripType === 'AIRPORT') {
    tollCharges = config.vehicleClass === 'SEDAN' ? 120 : config.vehicleClass === 'MPV' ? 125 : 135;
  } else if (tripType === 'LOCAL') {
    tollCharges = 0;
  } else if (tripType === 'POINT_TO_POINT' && distanceKm > 45) {
    tollCharges = Math.max(150, Math.round(distanceKm * 2.5));
  }
  const chargesAndTaxes = tollCharges + gstAmount;
  const totalFare = baseFare + chargesAndTaxes;
  const discountPct = config.discountPercent || 15;
  const mrpFare = Math.round(baseFare / (1 - discountPct / 100));
  return {
    toll_charges: tollCharges,
    gst_amount: gstAmount,
    charges_and_taxes: chargesAndTaxes,
    discount_percent: discountPct,
    mrp_fare: mrpFare,
    luggage_carrier_fee: config.luggageCarrierFee || 199,
    total_inclusive_fare: totalFare,
    part_pay_amount: Math.round(totalFare * 0.25),
    full_pay_amount: totalFare
  };
}

function priceRoute(vehicle, tripType, distanceKm, durationSeconds, options = {}) {
  const config = getVehicleRateConfig(vehicle);
  const normalizedType = normalizeTripType(tripType);

  // 0. POINT_TO_POINT (City Ride Cab - Realistic Commercial Per KM Drop)
  if (normalizedType === 'POINT_TO_POINT') {
    let perKmRate = 22;
    let minFare = 399;
    const includedCityKm = 6;
    if (config.vehicleClass === 'SEDAN') {
      perKmRate = 22;
      minFare = 399;
    } else if (config.vehicleClass === 'MPV') {
      perKmRate = 28;
      minFare = 549;
    } else if (config.vehicleClass === 'INNOVA') {
      perKmRate = 34;
      minFare = 749;
    } else if (config.vehicleClass === 'HYCROSS') {
      perKmRate = 38;
      minFare = 899;
    } else if (config.vehicleClass === 'TEMPO_12') {
      perKmRate = 45;
      minFare = 1499;
    } else if (config.vehicleClass === 'TEMPO_17') {
      perKmRate = 52;
      minFare = 1899;
    } else if (config.vehicleClass === 'MINI_BUS') {
      perKmRate = 65;
      minFare = 2999;
    } else if (config.vehicleClass === 'BUS') {
      perKmRate = 85;
      minFare = 4499;
    }

    const isOutstationDrop = distanceKm > 45;
    const billableKm = Math.max(1, Math.round(distanceKm));
    const extraCityKm = Math.max(0, billableKm - includedCityKm);
    const runningFare = isOutstationDrop
      ? Math.round(billableKm * (config.vehicleClass === 'SEDAN' ? 14 : config.vehicleClass === 'MPV' ? 17 : 22))
      : minFare + Math.round(extraCityKm * perKmRate);
    const driverAllowance = isOutstationDrop ? config.driverBata : 0;
    const baseFare = runningFare + driverAllowance;
    const tax = enrichMarketTaxes(baseFare, config, 'POINT_TO_POINT', billableKm, 1);

    return {
      trip_type: 'POINT_TO_POINT',
      car_label: config.carLabel || vehicle.name,
      distance_km: distanceKm,
      billable_km: billableKm,
      estimated_days: 1,
      base_fare: baseFare,
      running_fare: runningFare,
      airport_fee: 0,
      driver_allowance: driverAllowance,
      extra_km_rate: config.postLimitKmRate || perKmRate,
      extra_hour_rate: 0,
      tolls_and_parking: `Toll & 5% GST included (₹${tax.charges_and_taxes})`,
      ...tax,
      fare: tax.total_inclusive_fare,
      rate_note: isOutstationDrop
        ? `Intercity Drop: ${billableKm} km • Driver bata + Toll & 5% GST included`
        : `City Drop: Base ₹${minFare} (up to ${includedCityKm} km) + ₹${perKmRate}/km + 5% GST`
    };
  }

  // 1. LOCAL (Savaari-Matched 2hr/20km .. 12hr/120km Packages)
  if (normalizedType === 'LOCAL') {
    const pkgHours = [2, 4, 6, 8, 10, 12].includes(Number(options.packageHours || options.package_hours))
      ? Number(options.packageHours || options.package_hours)
      : 8;
    const includedKm = pkgHours * 10;
    const SAVAARI_LOCAL_BY_CLASS = {
      SEDAN:    { 2: 1073, 4: 1369, 6: 1950, 8: 2464, 10: 2680, 12: 2887 },
      MPV:      { 2: 1169, 4: 2118, 6: 2650, 8: 3149, 10: 3310, 12: 3455 },
      INNOVA:   { 2: 1790, 4: 2690, 6: 3390, 8: 3970, 10: 4250, 12: 4524 },
      HYCROSS:  { 2: 2290, 4: 3390, 6: 4250, 8: 5013, 10: 5350, 12: 5650 },
      TEMPO_12: { 2: 2690, 4: 3690, 6: 4490, 8: 5314, 10: 6450, 12: 7524 },
      TEMPO_17: { 2: 2990, 4: 4090, 6: 4990, 8: 5845, 10: 6950, 12: 8005 },
      MINI_BUS: { 2: 4490, 4: 5990, 6: 7390, 8: 8646, 10: 10650, 12: 12706 },
      BUS:      { 2: 6500, 4: 8400, 6: 10200, 8: 11800, 10: 14200, 12: 16500 }
    };
    const clsTariff = SAVAARI_LOCAL_BY_CLASS[config.vehicleClass] || SAVAARI_LOCAL_BY_CLASS.SEDAN;
    const baseFare = clsTariff[pkgHours] || config.localPackage;
    const tax = enrichMarketTaxes(baseFare, config, 'LOCAL', includedKm, 1);

    return {
      trip_type: 'LOCAL',
      car_label: config.carLabel || vehicle.name,
      distance_km: includedKm,
      billable_km: includedKm,
      estimated_days: 1,
      base_fare: baseFare,
      running_fare: baseFare,
      airport_fee: 0,
      driver_allowance: 0,
      extra_km_rate: config.localExtraKm,
      extra_hour_rate: config.localExtraHr,
      package_hours: pkgHours,
      package_km: includedKm,
      tolls_and_parking: `Charges and Taxes (+₹${tax.charges_and_taxes})`,
      ...tax,
      fare: tax.total_inclusive_fare,
      city_drop_fare: baseFare,
      rate_note: `${pkgHours} hrs | ${includedKm} km included • Post limit: ₹${config.localExtraKm}/km & ₹${config.localExtraHr}/hr`
    };
  }

  // 2. AIRPORT TRANSFERS
  if (normalizedType === 'AIRPORT') {
    const includedKm = 40;
    const extraKm = Math.max(0, distanceKm - includedKm);
    const extraKmCharge = Math.round(extraKm * config.localExtraKm);
    const baseFare = config.airportPackage + extraKmCharge;
    const tax = enrichMarketTaxes(baseFare, config, 'AIRPORT', Math.max(includedKm, distanceKm), 1);

    return {
      trip_type: 'AIRPORT',
      car_label: config.carLabel || vehicle.name,
      distance_km: distanceKm,
      billable_km: Math.max(includedKm, Math.round(distanceKm)),
      estimated_days: 1,
      base_fare: baseFare,
      running_fare: baseFare,
      airport_fee: tax.toll_charges,
      driver_allowance: 0,
      extra_km_rate: config.localExtraKm,
      extra_hour_rate: config.localExtraHr,
      tolls_and_parking: `Expressway toll & 5% GST included (+₹${tax.charges_and_taxes})`,
      ...tax,
      fare: tax.total_inclusive_fare,
      rate_note: `KIA Airport Transfer (${includedKm} km incl.) • Toll & 5% GST included`
    };
  }

  // 3. ROUND TRIP (Outstation)
  if (normalizedType === 'ROUND_TRIP') {
    let days = 1;
    if (options.journeyDate && options.returnDate) {
      const d1 = new Date(`${options.journeyDate}T00:00:00`);
      const d2 = new Date(`${options.returnDate}T00:00:00`);
      if (!isNaN(d1.getTime()) && !isNaN(d2.getTime())) {
        const diffDays = Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        days = Math.max(1, diffDays);
      }
    } else {
      days = Math.max(1, Math.ceil((distanceKm * 2) / config.minKmPerDay));
    }

    const totalRoundTripKm = Math.round(distanceKm * 2 * 10) / 10;
    const minimumBillableKm = config.minKmPerDay * days;
    const billableKm = Math.ceil(Math.max(totalRoundTripKm, minimumBillableKm));
    const driverAllowance = config.driverBata * days;
    const runningFare = Math.round(billableKm * config.outstationPerKm);
    const baseFare = runningFare + driverAllowance;
    const tax = enrichMarketTaxes(baseFare, config, 'ROUND_TRIP', distanceKm, days);

    return {
      trip_type: 'ROUND_TRIP',
      car_label: config.carLabel || vehicle.name,
      distance_km: distanceKm,
      billable_km: billableKm,
      estimated_days: days,
      base_fare: baseFare,
      running_fare: runningFare,
      airport_fee: 0,
      driver_allowance: driverAllowance,
      extra_km_rate: config.postLimitKmRate || config.outstationPerKm,
      tolls_and_parking: `Toll, state taxes & 5% GST included (+₹${tax.charges_and_taxes})`,
      ...tax,
      fare: tax.total_inclusive_fare,
      rate_note: `${billableKm} kms included (${days} day${days > 1 ? 's' : ''}) • Driver allowance & 5% GST included`
    };
  }

  // 4. OUTSTATION ONE-WAY (Market-Calibrated Savaari Rates: km included + Toll/State Tax + 5% GST)
  const billableKm = Math.max(60, Math.round(distanceKm));
  const oneWayRate = config.outstationOneWayRate || config.outstationPerKm;
  const minOneWayBase = config.outstationOneWayMin || 1850;
  const driverAllowance = config.driverBata;
  const baseFare = Math.max(minOneWayBase, Math.round(billableKm * oneWayRate));
  const runningFare = Math.max(0, baseFare - driverAllowance);
  const tax = enrichMarketTaxes(baseFare, config, 'OUTSTATION', billableKm, 1);

  return {
    trip_type: 'OUTSTATION',
    car_label: config.carLabel || vehicle.name,
    distance_km: distanceKm,
    billable_km: billableKm,
    estimated_days: 1,
    base_fare: baseFare,
    running_fare: runningFare,
    airport_fee: 0,
    driver_allowance: driverAllowance,
    extra_km_rate: config.postLimitKmRate || config.localExtraKm || 18,
    tolls_and_parking: `Toll, state taxes & 5% GST included (+₹${tax.charges_and_taxes})`,
    ...tax,
    fare: tax.total_inclusive_fare,
    rate_note: `${billableKm} kms included • Post limit: ₹${config.postLimitKmRate || 18}/km • Driver allowance, Toll & 5% GST included`
  };
}

async function quoteVehicle(vehicle, tripType, pickup, destination, options = {}) {
  const route = await getDistanceAndDuration(pickup, destination, tripType);
  return {
    vehicle_id: vehicle.id,
    vehicle_name: vehicle.name,
    seats: Number(vehicle.seats),
    ...priceRoute(vehicle, tripType, route.distanceKm, route.durationSeconds, options)
  };
}

module.exports = {
  normalizeTripType,
  getGoogleRoute,
  getDistanceAndDuration,
  getVehicleRateConfig,
  priceRoute,
  quoteVehicle
};
