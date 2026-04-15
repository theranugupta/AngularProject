import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    title: 'Dashboard | Weather D3',
    loadComponent: () =>
      import('./pages/dashboard/dashboard.component').then(
        (m) => m.DashboardComponent
      ),
  },
  {
    path: 'forecast',
    title: 'Forecast | Weather D3',
    loadComponent: () =>
      import('./pages/forecast/forecast.component').then(
        (m) => m.ForecastComponent
      ),
  },
  {
    path: 'cities',
    title: 'Saved Cities | Weather D3',
    loadComponent: () =>
      import('./pages/cities/cities.component').then((m) => m.CitiesComponent),
  },
  {
    path: 'about',
    title: 'About | Weather D3',
    loadComponent: () =>
      import('./pages/about/about.component').then((m) => m.AboutComponent),
  },
  { path: '**', redirectTo: 'dashboard' },
];
