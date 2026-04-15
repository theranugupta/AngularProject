# Weather D3 — Angular + D3 Forecast Dashboard

A weather forecasting dashboard built with **Angular 17 standalone components** and **D3.js v7**, powered by the free **Open-Meteo** API.

Search any city in the world, see the live conditions with its country flag, plot the 48-hour and 7-day forecast as interactive D3 charts, save your favorite cities into a table, and toggle between dark / light themes.

---

## ✨ Features

- **City search** — typeahead (debounced 350 ms) over **Nominatim / OpenStreetMap** — the most comprehensive free place index. Finds districts, towns and small cities (e.g. *Jehanabad, Bihar*) that thinner gazetteers miss. The input has a clear (×) button.
- **Geolocation** — *📍 Use my location* button uses `navigator.geolocation` + Nominatim reverse-geocoding to set your current city.
- **Country flags** — every city / search result / saved row shows its flag (via [flagcdn.com](https://flagcdn.com)).
- **Current conditions** — temperature, "feels like", humidity, wind, precipitation, weather code → emoji.
- **Loading state** — animated tri-dot orbit spinner with "Loading weather…" message instead of a blank delay.
- **D3 charts** (6 of them, all responsive + animated):
  - **Combined metrics chart** — 4 normalized series (temp / humidity / precip / wind) on one chart with a hover-guide that shows the real values for all four metrics at once
  - **🌧️ Rainfall hourly chart** — bar chart of mm of rain over the next 48 hours, with total + peak summary
  - Temperature line chart (next 48 h, with hover tooltip)
  - Humidity area chart (next 48 h)
  - Precipitation bar chart (7-day)
  - Max wind speed bar chart (7-day)
- **7-day daily breakdown table** with sunrise / sunset, max wind, and weather icons.
- **Saved cities table** — add/remove cities, opens in dashboard or forecast. Uses **`trackBy` index**.
- **Theme system** — light / dark theme via CSS custom properties on `[data-theme]`, persisted to `localStorage`, respects `prefers-color-scheme` on first load.
- **SCSS** — global tokens + per-component `.scss` files.
- **Routing** — lazy-loaded routes for every page (`loadComponent`).
- **Standalone components** — no `NgModule`s.
- **Persistence** — active city, saved cities, and theme survive page reload.

---

## 🧱 Tech Stack

| Layer       | Choice                                                        |
| ----------- | ------------------------------------------------------------- |
| Framework   | Angular 17 (standalone, signals, new control-flow `@if/@for`) |
| Charts      | D3.js v7 (`d3-scale`, `d3-shape`, `d3-axis`, `d3-time-format`) |
| Styling     | SCSS + CSS custom properties (themeable)                      |
| HTTP        | `provideHttpClient()`                                         |
| Routing     | `provideRouter()` + lazy `loadComponent`                      |
| Forms       | `FormsModule` (search bar `[(ngModel)]`)                      |
| State       | Angular **signals** + small services (`ThemeService`, `ActiveCityService`, `SavedCitiesService`) |
| Persistence | `localStorage`                                                |

### External APIs (no key required)

| Purpose            | Endpoint                                                                      |
| ------------------ | ----------------------------------------------------------------------------- |
| City search        | `https://nominatim.openstreetmap.org/search` (OpenStreetMap, comprehensive)   |
| Reverse geocoding  | `https://nominatim.openstreetmap.org/reverse`                                 |
| Forecast           | `https://api.open-meteo.com/v1/forecast` (current + hourly + daily, incl. rain) |
| Country flags      | `https://flagcdn.com/<size>/<iso2>.png`                                       |

> **Note on Nominatim**: free, no key required, but the public service has a 1 req/sec usage policy. The search bar already debounces 350 ms which keeps you well under that. For heavy production use, host your own Nominatim instance.

---

## 🚀 Getting started

```bash
# from this directory
npm install
npm start          # ng serve → http://localhost:4200
```

Build for production:

```bash
npm run build      # outputs to dist/angular-d3-charts
```

> **Node.js**: tested with Node 18.17+. Angular 17 requires Node ≥ 18.13.

---

## 🗺️ Routes

| Path         | Page                | Description                                          |
| ------------ | ------------------- | ---------------------------------------------------- |
| `/dashboard` | `DashboardComponent`| Current weather + 7-day overview + flag              |
| `/forecast`  | `ForecastComponent` | Four D3 charts + daily breakdown table               |
| `/cities`    | `CitiesComponent`   | Saved cities table (`trackBy` index) with row actions|
| `/about`     | `AboutComponent`    | About / data sources / stack                         |
| `/`          | →                   | Redirects to `/dashboard`                            |
| `**`         | →                   | Wildcard fallback to `/dashboard`                    |

All routes are **lazy-loaded** with `loadComponent`.

---

## 📁 Project structure

```
src/app/
├── app.component.{ts,html,scss}      # shell: header, nav, theme toggle, <router-outlet>
├── app.config.ts                     # provideRouter + provideHttpClient
├── app.routes.ts                     # lazy routes
│
├── core/
│   ├── models/weather.models.ts      # GeoCity, WeatherForecast, HourlyPoint, DailyForecast …
│   └── services/
│       ├── weather.service.ts        # Open-Meteo HTTP + WMO code → emoji + flag URL helper
│       ├── theme.service.ts          # signal<'dark'|'light'> + localStorage
│       ├── active-city.service.ts    # current selected city (persisted)
│       └── saved-cities.service.ts   # favorites list (persisted)
│
├── shared/
│   ├── search-bar/                   # debounced typeahead with country flags
│   ├── theme-toggle/                 # dark/light moon/sun button
│   └── charts/
│       ├── chart.shared.scss         # shared card / legend / host styles
│       ├── temperature-line-chart.component.ts
│       ├── humidity-area-chart.component.ts
│       ├── precipitation-bar-chart.component.ts
│       └── wind-bar-chart.component.ts
│
└── pages/
    ├── dashboard/{ts,html,scss}      # current weather + flag + 7-day cards
    ├── forecast/{ts,html,scss}       # 4 D3 charts + daily table
    ├── cities/{ts,html,scss}         # saved cities table (trackBy index)
    └── about/about.component.ts      # inline-template summary page
```

---

## 🎨 Theming

All colors live as CSS variables in [`src/styles.scss`](src/styles.scss):

```scss
:root              { --bg: #0f172a; --primary: #6366f1; … }   /* dark */
[data-theme=light] { --bg: #f1f5f9; --primary: #4f46e5; … }   /* light */
```

`ThemeService` writes `data-theme="dark|light"` on `<html>` via an `effect()` reacting to its signal, so toggling is one line and the entire UI reflows instantly. Charts use `currentColor` and CSS variables for axis text/lines so they pick up the theme automatically.

---

## 📊 Charts

Each chart is a standalone component that:

- Accepts data through `@Input()` and re-renders on `ngOnChanges`.
- Re-renders on `window:resize` (via `@HostListener`).
- Animates entry (path-length stroke draw, bar grow-from-baseline, etc.).
- The temperature chart has a **hover tooltip** that follows the cursor and shows the nearest data point.

---

## 🧭 Geolocation

Click *📍 Use my location* on the dashboard. The app:

1. Calls `navigator.geolocation.getCurrentPosition`.
2. Sends `(lat, lon)` to BigDataCloud reverse-geocoder.
3. Builds a `GeoCity` and triggers a forecast load.

The browser will prompt for permission. Falls back to a friendly error if denied or unsupported.

---

## 🧩 `trackBy` example

The saved-cities table uses **`trackBy` index** as requested:

```ts
trackByIndex = (index: number, _: SavedCity) => index;
```

```html
@for (c of cities(); track trackByIndex($index, c); let i = $index) { … }
```

---

## 📜 License

MIT — do whatever, no warranty.

Weather data © [Open-Meteo](https://open-meteo.com) (CC BY 4.0). Flags © [flagcdn.com](https://flagcdn.com).
