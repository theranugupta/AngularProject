import { Component, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { SearchBarComponent } from '../../shared/search-bar/search-bar.component';
import { SavedCitiesService } from '../../core/services/saved-cities.service';
import { ActiveCityService } from '../../core/services/active-city.service';
import { WeatherService } from '../../core/services/weather.service';
import { GeoCity, SavedCity } from '../../core/models/weather.models';

@Component({
  selector: 'app-cities',
  standalone: true,
  imports: [SearchBarComponent, RouterLink, DatePipe, DecimalPipe],
  templateUrl: './cities.component.html',
  styleUrl: './cities.component.scss',
})
export class CitiesComponent {
  private savedSvc = inject(SavedCitiesService);
  private active = inject(ActiveCityService);
  private router = inject(Router);

  cities = this.savedSvc.cities;

  // trackBy by index per spec
  trackByIndex = (index: number, _: SavedCity) => index;

  flag(code: string): string {
    return WeatherService.flagUrl(code, 'w40');
  }

  add(c: GeoCity): void {
    this.savedSvc.add(c);
  }

  remove(id: number): void {
    this.savedSvc.remove(id);
  }

  open(c: SavedCity): void {
    this.active.set(c);
    this.router.navigate(['/dashboard']);
  }

  view(c: SavedCity): void {
    this.active.set(c);
    this.router.navigate(['/forecast']);
  }

  clear(): void {
    if (confirm('Remove all saved cities?')) this.savedSvc.clear();
  }
}
