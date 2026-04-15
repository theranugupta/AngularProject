import { Injectable, signal } from '@angular/core';
import { GeoCity } from '../models/weather.models';

const STORAGE_KEY = 'weather-d3-active-city';

const DEFAULT_CITY: GeoCity = {
  id: 2643743,
  name: 'London',
  country: 'United Kingdom',
  country_code: 'gb',
  admin1: 'England',
  latitude: 51.5074,
  longitude: -0.1278,
  timezone: 'Europe/London',
};

@Injectable({ providedIn: 'root' })
export class ActiveCityService {
  readonly city = signal<GeoCity>(this.load());

  set(city: GeoCity): void {
    this.city.set(city);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(city));
    } catch {}
  }

  private load(): GeoCity {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as GeoCity;
    } catch {}
    return DEFAULT_CITY;
  }
}
