import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, of, tap } from 'rxjs';
import {
  CurrentWeather,
  DailyForecast,
  GeoCity,
  HourlyPoint,
  WeatherForecast,
} from '../models/weather.models';

interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  type?: string;
  class?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    hamlet?: string;
    municipality?: string;
    suburb?: string;
    county?: string;
    state_district?: string;
    state?: string;
    region?: string;
    country?: string;
    country_code?: string;
  };
}

interface WeatherApiResponse {
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    precipitation: number;
    weather_code: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    relative_humidity_2m: number[];
    precipitation: number[];
    rain: number[];
    wind_speed_10m: number[];
  };
  daily: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    weather_code: number[];
    sunrise: string[];
    sunset: string[];
    wind_speed_10m_max: number[];
  };
}

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private http = inject(HttpClient);

  // Nominatim (OpenStreetMap) — global, includes small towns/districts like Jehanabad
  private nominatim = 'https://nominatim.openstreetmap.org';
  private weatherBase = 'https://api.open-meteo.com/v1/forecast';

  /** Search for places worldwide via Nominatim (OSM). */
  searchCities(query: string, count = 10): Observable<GeoCity[]> {
    const q = query.trim();
    if (q.length < 2) return of([]);

    const params = new HttpParams()
      .set('q', q)
      .set('format', 'json')
      .set('addressdetails', 1)
      .set('limit', count)
      .set('accept-language', 'en');

    return this.http
      .get<NominatimResult[]>(`${this.nominatim}/search`, { params })
      .pipe(
        tap((raw) => {
          console.groupCollapsed(
            `%c[City API] search "${q}" — ${raw?.length ?? 0} result(s)`,
            'color:#6366f1;font-weight:bold'
          );
          console.log('Endpoint:', `${this.nominatim}/search`);
          console.log('Params:', { q, count, lang: 'en' });
          console.log('Raw response:', raw);
          console.groupEnd();
        }),
        map((res) => (res ?? []).map((r) => this.toGeoCity(r))),
        tap((mapped) => console.log('[City API] Mapped GeoCity[]:', mapped))
      );
  }

  private toGeoCity(r: NominatimResult): GeoCity {
    const a = r.address ?? {};
    const name =
      a.city ||
      a.town ||
      a.village ||
      a.municipality ||
      a.hamlet ||
      a.suburb ||
      r.name ||
      (r.display_name?.split(',')[0] ?? '').trim() ||
      'Unknown place';
    const admin1 = a.state || a.region || a.state_district || a.county || '';
    return {
      id: r.place_id,
      name,
      country: a.country ?? '',
      country_code: (a.country_code ?? '').toLowerCase(),
      admin1,
      latitude: parseFloat(r.lat),
      longitude: parseFloat(r.lon),
    };
  }

  /** Reverse geocode coordinates to a place via Nominatim. */
  reverseGeocode(lat: number, lon: number): Observable<GeoCity> {
    const params = new HttpParams()
      .set('lat', lat)
      .set('lon', lon)
      .set('format', 'json')
      .set('addressdetails', 1)
      .set('zoom', 10)
      .set('accept-language', 'en');

    return this.http
      .get<NominatimResult>(`${this.nominatim}/reverse`, { params })
      .pipe(
        tap((raw) => {
          console.groupCollapsed(
            `%c[City API] reverse-geocode (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
            'color:#6366f1;font-weight:bold'
          );
          console.log('Endpoint:', `${this.nominatim}/reverse`);
          console.log('Raw response:', raw);
          console.groupEnd();
        }),
        map((r) => this.toGeoCity({ ...r, place_id: r.place_id ?? Date.now() })),
        tap((mapped) => console.log('[City API] Mapped GeoCity:', mapped))
      );
  }

  /** Full forecast (current + hourly 48 h + daily 7 d). */
  getForecast(city: GeoCity): Observable<WeatherForecast> {
    const params = new HttpParams()
      .set('latitude', city.latitude)
      .set('longitude', city.longitude)
      .set(
        'current',
        'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,precipitation,weather_code,is_day'
      )
      .set(
        'hourly',
        'temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m'
      )
      .set(
        'daily',
        'temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code,sunrise,sunset,wind_speed_10m_max'
      )
      .set('timezone', 'auto')
      .set('forecast_days', 7);

    return this.http.get<WeatherApiResponse>(this.weatherBase, { params }).pipe(
      tap((raw) => {
        console.groupCollapsed(
          `%c[Weather API] forecast for ${city.name}, ${city.country}`,
          'color:#10b981;font-weight:bold'
        );
        console.log('Endpoint:', this.weatherBase);
        console.log('Coords:', { lat: city.latitude, lon: city.longitude });
        console.log('Current:', raw.current);
        console.log('Hourly (next 48h):', raw.hourly);
        console.log('Daily (7 days):', raw.daily);
        console.log('Raw response:', raw);
        console.groupEnd();
      }),
      map((res) => this.toForecast(city, res)),
      tap((shaped) =>
        console.log(`[Weather API] Shaped WeatherForecast for ${city.name}:`, shaped)
      )
    );
  }

  private toForecast(city: GeoCity, r: WeatherApiResponse): WeatherForecast {
    const current: CurrentWeather = {
      time: r.current.time,
      temperature: r.current.temperature_2m,
      apparent_temperature: r.current.apparent_temperature,
      humidity: r.current.relative_humidity_2m,
      wind_speed: r.current.wind_speed_10m,
      wind_direction: r.current.wind_direction_10m,
      precipitation: r.current.precipitation,
      weather_code: r.current.weather_code,
      is_day: r.current.is_day,
    };

    // Take the next 48 hours from the current time onward
    const startIdx = Math.max(0, r.hourly.time.indexOf(r.current.time));
    const slice = <T>(arr: T[]) => arr.slice(startIdx, startIdx + 48);

    const hourly: HourlyPoint[] = slice(r.hourly.time).map((t, i) => ({
      time: new Date(t),
      temperature: slice(r.hourly.temperature_2m)[i],
      humidity: slice(r.hourly.relative_humidity_2m)[i],
      precipitation: slice(r.hourly.precipitation)[i],
      rain: slice(r.hourly.rain ?? r.hourly.precipitation)[i] ?? 0,
      wind_speed: slice(r.hourly.wind_speed_10m)[i],
    }));

    const daily: DailyForecast[] = r.daily.time.map((d, i) => ({
      date: new Date(d),
      temp_max: r.daily.temperature_2m_max[i],
      temp_min: r.daily.temperature_2m_min[i],
      precipitation: r.daily.precipitation_sum[i],
      weather_code: r.daily.weather_code[i],
      sunrise: r.daily.sunrise[i],
      sunset: r.daily.sunset[i],
      wind_max: r.daily.wind_speed_10m_max[i],
    }));

    return { city, current, hourly, daily };
  }

  /** WMO weather code → human label + emoji icon */
  static describeCode(code: number): { label: string; icon: string } {
    const map: Record<number, { label: string; icon: string }> = {
      0: { label: 'Clear sky', icon: '☀️' },
      1: { label: 'Mainly clear', icon: '🌤️' },
      2: { label: 'Partly cloudy', icon: '⛅' },
      3: { label: 'Overcast', icon: '☁️' },
      45: { label: 'Fog', icon: '🌫️' },
      48: { label: 'Depositing rime fog', icon: '🌫️' },
      51: { label: 'Light drizzle', icon: '🌦️' },
      53: { label: 'Moderate drizzle', icon: '🌦️' },
      55: { label: 'Dense drizzle', icon: '🌧️' },
      61: { label: 'Slight rain', icon: '🌦️' },
      63: { label: 'Moderate rain', icon: '🌧️' },
      65: { label: 'Heavy rain', icon: '🌧️' },
      71: { label: 'Slight snow', icon: '🌨️' },
      73: { label: 'Moderate snow', icon: '❄️' },
      75: { label: 'Heavy snow', icon: '❄️' },
      77: { label: 'Snow grains', icon: '❄️' },
      80: { label: 'Rain showers', icon: '🌦️' },
      81: { label: 'Heavy rain showers', icon: '🌧️' },
      82: { label: 'Violent rain showers', icon: '⛈️' },
      85: { label: 'Snow showers', icon: '🌨️' },
      86: { label: 'Heavy snow showers', icon: '❄️' },
      95: { label: 'Thunderstorm', icon: '⛈️' },
      96: { label: 'Thunderstorm w/ hail', icon: '⛈️' },
      99: { label: 'Severe thunderstorm', icon: '⛈️' },
    };
    return map[code] ?? { label: 'Unknown', icon: '❔' };
  }

  /** Country code (ISO-2 lower) → flag image URL via flagcdn.com */
  static flagUrl(code: string, size: 'w40' | 'w80' | 'w160' = 'w80'): string {
    if (!code) return '';
    return `https://flagcdn.com/${size}/${code.toLowerCase()}.png`;
  }
}
