import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ActiveCityService } from '../../core/services/active-city.service';
import { WeatherService } from '../../core/services/weather.service';
import { WeatherForecast } from '../../core/models/weather.models';
import { TemperatureLineChartComponent } from '../../shared/charts/temperature-line-chart.component';
import { PrecipitationBarChartComponent } from '../../shared/charts/precipitation-bar-chart.component';
import { HumidityAreaChartComponent } from '../../shared/charts/humidity-area-chart.component';
import { WindBarChartComponent } from '../../shared/charts/wind-bar-chart.component';
import { CombinedMetricsChartComponent } from '../../shared/charts/combined-metrics-chart.component';
import { RainHourlyChartComponent } from '../../shared/charts/rain-hourly-chart.component';
import { LoadingSpinnerComponent } from '../../shared/loading-spinner/loading-spinner.component';

@Component({
  selector: 'app-forecast',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    TemperatureLineChartComponent,
    PrecipitationBarChartComponent,
    HumidityAreaChartComponent,
    WindBarChartComponent,
    CombinedMetricsChartComponent,
    RainHourlyChartComponent,
    LoadingSpinnerComponent,
  ],
  templateUrl: './forecast.component.html',
  styleUrl: './forecast.component.scss',
})
export class ForecastComponent {
  private weather = inject(WeatherService);
  private active = inject(ActiveCityService);

  city = this.active.city;
  forecast = signal<WeatherForecast | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);

  flagUrl = computed(() => WeatherService.flagUrl(this.city().country_code, 'w160'));

  tempData = computed(() =>
    (this.forecast()?.hourly ?? []).map((h) => ({ time: h.time, value: h.temperature }))
  );
  humidityData = computed(() =>
    (this.forecast()?.hourly ?? []).map((h) => ({ time: h.time, value: h.humidity }))
  );
  precipData = computed(() =>
    (this.forecast()?.daily ?? []).map((d) => ({ date: d.date, value: d.precipitation }))
  );
  windData = computed(() =>
    (this.forecast()?.daily ?? []).map((d) => ({ date: d.date, value: d.wind_max }))
  );
  combinedData = computed(() =>
    (this.forecast()?.hourly ?? []).map((h) => ({
      time: h.time,
      temperature: h.temperature,
      humidity: h.humidity,
      precipitation: h.precipitation,
      wind_speed: h.wind_speed,
    }))
  );
  rainData = computed(() =>
    (this.forecast()?.hourly ?? []).map((h) => ({ time: h.time, value: h.rain }))
  );

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.weather.getForecast(this.city()).subscribe({
      next: (f) => {
        this.forecast.set(f);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load forecast.');
        this.loading.set(false);
      },
    });
  }

  describe = (code: number) => WeatherService.describeCode(code);
}
