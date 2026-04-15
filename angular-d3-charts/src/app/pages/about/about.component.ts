import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [RouterLink],
  template: `
    <header class="page-head">
      <h2>About Weather D3</h2>
      <p class="muted">
        A weather forecasting dashboard built with Angular standalone components, D3.js, and the
        Open-Meteo public API.
      </p>
    </header>

    <section class="grid">
      <article class="card">
        <h3>📡 Data sources</h3>
        <ul>
          <li><a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> — free weather + geocoding API (no key required).</li>
          <li><a href="https://flagcdn.com" target="_blank" rel="noopener">flagcdn.com</a> — country flag PNGs.</li>
          <li><a href="https://www.bigdatacloud.com" target="_blank" rel="noopener">BigDataCloud</a> — reverse geocoding for "use my location".</li>
        </ul>
      </article>

      <article class="card">
        <h3>🛠️ Stack</h3>
        <ul>
          <li>Angular 17 (standalone components, signals, lazy routes)</li>
          <li>D3.js v7 (SVG charts: line, area, bar)</li>
          <li>SCSS with CSS custom-property theming (light / dark)</li>
          <li>RxJS for typeahead debouncing</li>
          <li>localStorage for saved cities / active city / theme</li>
        </ul>
      </article>

      <article class="card">
        <h3>✨ Features</h3>
        <ul>
          <li>City typeahead search with country flags</li>
          <li>Geolocation lookup ("📍 Use my location")</li>
          <li>Current conditions with weather icon</li>
          <li>4 D3 charts: temperature line, humidity area, precipitation bars, wind bars</li>
          <li>Daily breakdown table with sunrise / sunset</li>
          <li>Saved-cities table with <code>trackBy</code> index</li>
          <li>Dark / light theme toggle (persisted)</li>
        </ul>
      </article>

      <article class="card">
        <h3>🔗 Try it</h3>
        <ul>
          <li><a [routerLink]="['/dashboard']">Open the dashboard</a></li>
          <li><a [routerLink]="['/forecast']">View 7-day charts</a></li>
          <li><a [routerLink]="['/cities']">Manage saved cities</a></li>
        </ul>
      </article>
    </section>
  `,
  styles: [
    `
      .page-head {
        margin-bottom: 18px;

        h2 {
          margin: 0;
          color: var(--text-strong);
        }

        .muted {
          color: var(--text-muted);
          margin: 4px 0 0;
          max-width: 720px;
        }
      }

      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
        gap: 18px;
      }

      .card {
        background: var(--grad-card);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 20px;
        box-shadow: var(--shadow);

        h3 {
          margin: 0 0 10px;
          color: var(--text-strong);
        }

        ul {
          margin: 0;
          padding-left: 18px;

          li {
            margin: 6px 0;
            color: var(--text);
          }
        }

        a {
          color: var(--primary);
        }

        code {
          background: var(--bg-elev-2);
          padding: 1px 6px;
          border-radius: 4px;
          font-size: 0.85em;
        }
      }
    `,
  ],
})
export class AboutComponent {}
