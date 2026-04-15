import { Component, inject } from '@angular/core';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  template: `
    <button
      class="theme-toggle"
      type="button"
      (click)="theme.toggle()"
      [attr.aria-label]="'Switch to ' + (theme.theme() === 'dark' ? 'light' : 'dark') + ' mode'"
      [title]="'Switch to ' + (theme.theme() === 'dark' ? 'light' : 'dark') + ' mode'"
    >
      {{ theme.theme() === 'dark' ? '🌙' : '☀️' }}
    </button>
  `,
  styles: [
    `
      .theme-toggle {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        border: 1px solid var(--border);
        background: var(--bg-elev);
        color: var(--text);
        font-size: 18px;
        cursor: pointer;
        display: grid;
        place-items: center;
        transition: transform 0.15s ease, background 0.15s ease;

        &:hover {
          transform: scale(1.05);
          background: var(--bg-elev-2);
        }
      }
    `,
  ],
})
export class ThemeToggleComponent {
  theme = inject(ThemeService);
}
