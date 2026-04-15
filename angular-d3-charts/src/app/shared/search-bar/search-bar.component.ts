import {
  Component,
  ElementRef,
  EventEmitter,
  Output,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, switchMap } from 'rxjs';
import { GeoCity } from '../../core/models/weather.models';
import { WeatherService } from '../../core/services/weather.service';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './search-bar.component.html',
  styleUrl: './search-bar.component.scss',
})
export class SearchBarComponent {
  @Output() citySelected = new EventEmitter<GeoCity>();
  @ViewChild('inputEl', { static: true }) inputEl!: ElementRef<HTMLInputElement>;

  private weather = inject(WeatherService);
  private query$ = new Subject<string>();

  query = '';
  results = signal<GeoCity[]>([]);
  loading = signal(false);
  open = signal(false);
  noResults = signal(false);

  constructor() {
    this.query$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        switchMap((q) => {
          this.loading.set(true);
          return this.weather.searchCities(q, 8);
        })
      )
      .subscribe({
        next: (cities) => {
          this.loading.set(false);
          this.results.set(cities);
          this.noResults.set(cities.length === 0);
          this.open.set(true);
        },
        error: () => {
          this.loading.set(false);
          this.noResults.set(true);
          this.open.set(true);
        },
      });
  }

  onInput(): void {
    const q = this.query.trim();
    this.noResults.set(false);
    if (q.length < 2) {
      this.results.set([]);
      this.open.set(false);
      return;
    }
    this.query$.next(q);
  }

  pick(city: GeoCity): void {
    this.citySelected.emit(city);
    this.query = `${city.name}${city.admin1 ? ', ' + city.admin1 : ''}, ${city.country}`;
    this.open.set(false);
  }

  clear(): void {
    this.query = '';
    this.results.set([]);
    this.noResults.set(false);
    this.open.set(false);
    queueMicrotask(() => this.inputEl.nativeElement.focus());
  }

  flagUrl(code: string): string {
    return WeatherService.flagUrl(code, 'w40');
  }

  trackById = (_: number, c: GeoCity) => c.id;

  closeSoon(): void {
    setTimeout(() => this.open.set(false), 150);
  }
}
