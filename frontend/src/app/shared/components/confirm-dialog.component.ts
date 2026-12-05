import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  template: `
    @if (open) {
      <div class="atelier-modal-backdrop" (click)="onCancel()">
        <div class="atelier-modal-panel" style="max-width: 440px;" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom" style="border-color: var(--border-hairline) !important;">
            <div class="d-flex align-items-center justify-content-between">
              <h6 class="mb-0 fw-bold">{{ title }}</h6>
              <button type="button" class="btn-icon" (click)="onCancel()" aria-label="Close">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>
          <div class="p-4">
            <p class="mb-0 text-secondary" style="font-size: 0.9rem; line-height: 1.5;">
              {{ message }}
            </p>
            @if (errorMessage) {
              <div class="alert alert-danger mt-3 mb-0 py-2 px-3" style="font-size: 0.84rem;">
                <i class="bi bi-exclamation-octagon me-2"></i>{{ errorMessage }}
              </div>
            }
          </div>
          <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-rail); border-top: 1px solid var(--border-hairline);">
            <button type="button" class="btn btn-hairline" [disabled]="busy" (click)="onCancel()">
              Cancel
            </button>
            <button
              type="button"
              class="btn"
              [class.btn-danger]="danger"
              [class.btn-ink]="!danger"
              [disabled]="busy"
              (click)="confirmed.emit()"
            >
              @if (busy) {
                <span class="spinner-border spinner-border-sm me-1"></span>
              }
              {{ confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  @Input() open = false;
  @Input() title = 'Confirm Action';
  @Input() message = 'Are you sure you want to proceed?';
  @Input() confirmLabel = 'Confirm';
  @Input() danger = true;
  @Input() busy = false;
  @Input() errorMessage: string | null = null;

  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  onCancel(): void {
    if (!this.busy) {
      this.cancelled.emit();
    }
  }
}
