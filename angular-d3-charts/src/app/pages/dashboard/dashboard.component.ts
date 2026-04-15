import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SearchBarComponent } from '../../shared/search-bar/search-bar.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner/loading-spinner.component';
import { ActiveCityService } from '../../core/services/active-city.service';
import { SavedCitiesService } from '../../core/services/saved-cities.service';
import { WeatherService } from '../../core/services/weather.service';
import { GeoCity, WeatherForecast } from '../../core/models/weather.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [SearchBarComponent, LoadingSpinnerComponent, RouterLink, DatePipe, DecimalPipe],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent {
  private weather = inject(WeatherService);
  private active = inject(ActiveCityService);
  private saved = inject(SavedCitiesService);

  city = this.active.city;
  forecast = signal<WeatherForecast | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);
  geoLoading = signal(false);

  isSaved = computed(() => this.saved.has(this.city().id));

  weatherDesc = computed(() => {
    const f = this.forecast();
    return f ? WeatherService.describeCode(f.current.weather_code) : null;
  });

  flagBigUrl = computed(() => WeatherService.flagUrl(this.city().country_code, 'w160'));

  constructor() {
    this.load(this.city());
  }

  onCity(city: GeoCity): void {
    this.active.set(city);
    this.load(city);
  }

  load(city: GeoCity): void {
    this.loading.set(true);
    this.error.set(null);
    this.weather.getForecast(city).subscribe({
      next: (f) => {
        this.forecast.set(f);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load weather. Try again.');
        this.loading.set(false);
      },
    });
  }

  useMyLocation(): void {
    if (!navigator.geolocation) {
      this.error.set('Geolocation is not supported by this browser.');
      return;
    }
    this.geoLoading.set(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.weather
          .reverseGeocode(pos.coords.latitude, pos.coords.longitude)
          .subscribe({
            next: (c) => {
              this.geoLoading.set(false);
              this.onCity(c);
            },
            error: () => {
              this.geoLoading.set(false);
              this.error.set('Failed to resolve your location.');
            },
          });
      },
      (err) => {
        this.geoLoading.set(false);
        this.error.set(err.message || 'Permission denied for location.');
      },
      { timeout: 10000, enableHighAccuracy: false }
    );
  }

  toggleSave(): void {
    const c = this.city();
    if (this.saved.has(c.id)) this.saved.remove(c.id);
    else this.saved.add(c);
  }

  describe = (code: number) => WeatherService.describeCode(code);
}
