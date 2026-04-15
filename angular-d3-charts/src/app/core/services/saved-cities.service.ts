import { Injectable, signal } from '@angular/core';
import { GeoCity, SavedCity } from '../models/weather.models';

const STORAGE_KEY = 'weather-d3-cities';

@Injectable({ providedIn: 'root' })
export class SavedCitiesService {
  readonly cities = signal<SavedCity[]>(this.load());

  add(city: GeoCity): void {
    const list = this.cities();
    if (list.some((c) => c.id === city.id)) return;
    const next = [{ ...city, savedAt: Date.now() }, ...list];
    this.persist(next);
  }

  remove(id: number): void {
    this.persist(this.cities().filter((c) => c.id !== id));
  }

  has(id: number): boolean {
    return this.cities().some((c) => c.id === id);
  }

  clear(): void {
    this.persist([]);
  }

  private persist(list: SavedCity[]): void {
    this.cities.set(list);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {}
  }

  private load(): SavedCity[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw) as SavedCity[];
    } catch {
      return [];
    }
  }
}
