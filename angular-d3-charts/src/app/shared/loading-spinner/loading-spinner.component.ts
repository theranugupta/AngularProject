import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  template: `
    <div class="loading" [class.compact]="compact" role="status" aria-live="polite">
      <div class="orbit">
        <span class="dot d1"></span>
        <span class="dot d2"></span>
        <span class="dot d3"></span>
      </div>
      <div class="message">{{ message }}</div>
      @if (sub) {
        <div class="sub">{{ sub }}</div>
      }
    </div>
  `,
  styles: [
    `
      .loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 14px;
        padding: 56px 20px;
        background: var(--grad-card);
        border: 1px dashed var(--border);
        border-radius: 14px;
        color: var(--text);
      }

      .loading.compact {
        padding: 24px 14px;
        gap: 10px;
      }

      .orbit {
        position: relative;
        width: 56px;
        height: 56px;
      }

      .dot {
        position: absolute;
        top: 0;
        left: 50%;
        width: 12px;
        height: 12px;
        margin-left: -6px;
        border-radius: 50%;
        background: var(--primary);
        transform-origin: 50% 28px;
        animation: spin 1.2s linear infinite;
      }

      .dot.d2 {
        background: var(--accent);
        animation-delay: -0.4s;
        opacity: 0.8;
      }

      .dot.d3 {
        background: var(--info);
        animation-delay: -0.8s;
        opacity: 0.6;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      .message {
        font-weight: 600;
        color: var(--text-strong);
        font-size: 1rem;
      }

      .sub {
        font-size: 0.82rem;
        color: var(--text-muted);
      }
    `,
  ],
})
export class LoadingSpinnerComponent {
  @Input() message = 'Loading weather…';
  @Input() sub: string | null = null;
  @Input() compact = false;
}
