import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  template: `
    @if (error || success) {
      <div
        class="d-flex align-items-start justify-content-between gap-3 px-3 py-2 rounded-3 mb-3 border"
        [style.background]="error ? 'var(--chroma-crimson-bg)' : 'var(--chroma-emerald-bg)'"
        [style.border-color]="error ? 'var(--chroma-crimson-bd)' : 'var(--chroma-emerald-bd)'"
        [style.color]="error ? 'var(--chroma-crimson)' : 'var(--chroma-emerald)'"
        style="font-size: 0.86rem;"
      >
        <div class="d-flex align-items-start gap-2">
          <i class="bi mt-1" [class.bi-exclamation-circle-fill]="!!error" [class.bi-check-circle-fill]="!!success"></i>
          <div>
            <div class="fw-medium">{{ error || success }}</div>
          </div>
        </div>
        <button
          type="button"
          class="btn btn-sm p-0 border-0 bg-transparent"
          [style.color]="error ? 'var(--chroma-crimson)' : 'var(--chroma-emerald)'"
          (click)="dismissed.emit()"
          aria-label="Dismiss"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>
    }
  `,
})
export class AlertBannerComponent {
  @Input() error: string | null = null;
  @Input() success: string | null = null;
  @Output() dismissed = new EventEmitter<void>();
}
