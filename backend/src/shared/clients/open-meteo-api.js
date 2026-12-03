const env = require('../config/env-config');

const FORECAST_CACHE_TTL_MS = 10 * 60 * 1000; // 10 min para datos en vivo
const FALLBACK_CACHE_TTL_MS = 60 * 1000; // 1 min si Open-Meteo está lento/caído
const OPEN_METEO_TIMEOUT_MS = 2500;

class OpenMeteoApiClient {
  constructor() {
    this.cache = new Map();
  }

  async getForecast(lat = 9.9333, lng = -84.0833) {
    const numLat = Number(lat) || 9.9333;
    const numLng = Number(lng) || -84.0833;
    const fallback = {
      latitude: numLat,
      longitude: numLng,
      elevation: 1150,
      current: {
        temperature_2m: 23.5,
        relative_humidity_2m: 65,
        precipitation: 0.0,
        rain: 0.0,
        wind_speed_10m: 12.0,
        uv_index: 5.5,
        soil_moisture_0_to_1cm: 0.22, // Barro bajo
      },
      hourly: {
        time: ['12:00', '13:00', '14:00', '15:00', '16:00'],
        temperature_2m: [24, 25, 23, 21, 20],
        precipitation_probability: [10, 20, 45, 60, 30],
        uv_index: [8, 9, 7, 4, 1]
      },
      daily: {
        asphalt_temperature_est: 34.0,
        mud_risk_level: 'low',
        parasite_alert_level: 'moderate',
        solar_shade_needed: true
      },
      source: 'offline_heuristic_fallback'
    };

    if (env.isTest) {
      return fallback;
    }

    const cacheKey = `${numLat.toFixed(2)},${numLng.toFixed(2)}`;
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const url = `${env.integrations.openMeteoUrl}/forecast?latitude=${numLat}&longitude=${numLng}&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m,uv_index,soil_moisture_0_to_1cm&hourly=temperature_2m,precipitation_probability,uv_index&timezone=America%2FCosta_Rica`;

    try {
      const res = await fetch(url, {
        method: 'GET',
        signal: AbortSignal.timeout(OPEN_METEO_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      const data = await res.json();
      if (!data || !data.current) throw new Error('EMPTY_FORECAST');
      data.source = 'open_meteo_live';
      this.cache.set(cacheKey, { data, expiresAt: Date.now() + FORECAST_CACHE_TTL_MS });
      return data;
    } catch {
      this.cache.set(cacheKey, { data: fallback, expiresAt: Date.now() + FALLBACK_CACHE_TTL_MS });
      return fallback;
    }
  }
}

module.exports = new OpenMeteoApiClient();

