import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { COMPANY_STATUSES, Company, CompanyStatus } from '../../core/models/crm.models';
import { parseApiError } from '../../core/services/api-error.util';
import { CompanyService } from '../../core/services/company.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { controlErrorText, controlInvalid } from '../../shared/utils/format.util';

@Component({
  selector: 'app-companies',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    AlertBannerComponent,
  ],
  template: `
    <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
      <div>
        <h2 class="mb-1 fw-bold">Companies</h2>
        <p class="mb-0 text-secondary" style="font-size: 0.88rem;">
          Customer organizations, industry details, and account status.
        </p>
      </div>
      <button type="button" class="btn btn-ink" (click)="openCreate()">
        <i class="bi bi-plus-lg me-1"></i>Add Company
      </button>
    </div>

    <app-alert-banner
      [error]="error()"
      [success]="success()"
      (dismissed)="error.set(null); success.set(null)"
    ></app-alert-banner>

    <!-- Search & Filter Bar -->
    <div class="atelier-card p-3 mb-3">
      <div class="row g-2 align-items-center">
        <div class="col-12 col-md-6">
          <div class="input-group">
            <span class="input-group-text bg-white border-end-0" style="border-color: var(--border-hairline);">
              <i class="bi bi-search text-muted"></i>
            </span>
            <input
              type="text"
              class="form-control border-start-0"
              placeholder="Search by company name, industry, or city..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event); loadCompanies()"
            />
          </div>
        </div>
        <div class="col-6 col-md-3">
          <select
            class="form-select"
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event); loadCompanies()"
          >
            <option value="">All Statuses</option>
            @for (st of statuses; track st) {
              <option [value]="st">{{ st }}</option>
            }
          </select>
        </div>
        <div class="col-6 col-md-3 text-md-end">
          <span class="text-secondary" style="font-size: 0.84rem;">
            Showing <span class="mono-num fw-semibold text-dark">{{ companies().length }}</span> record(s)
          </span>
        </div>
      </div>
    </div>

    <!-- Companies Table -->
    <div class="atelier-card overflow-hidden">
      @if (loading()) {
        <div class="p-4 text-center text-secondary">
          <div class="spinner-border spinner-border-sm me-2"></div>Loading companies...
        </div>
      } @else if (companies().length === 0) {
        <div class="p-5 text-center text-secondary">No companies match your search criteria.</div>
      } @else {
        <div class="table-responsive">
          <table class="table atelier-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Company</th>
                <th>Industry</th>
                <th>City</th>
                <th>Phone</th>
                <th>Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (c of companies(); track c.companyId) {
                <tr>
                  <td class="mono-num text-secondary">#{{ c.companyId }}</td>
                  <td>
                    <a [routerLink]="['/companies', c.companyId]" class="fw-semibold text-dark text-decoration-none">
                      {{ c.companyName }}
                    </a>
                    @if (c.website) {
                      <div style="font-size: 0.75rem;" class="text-muted text-truncate">{{ c.website }}</div>
                    }
                  </td>
                  <td>{{ c.industry }}</td>
                  <td>{{ c.city }}</td>
                  <td class="mono-num" style="font-size: 0.82rem;">{{ c.phone }}</td>
                  <td><app-status-badge [value]="c.status"></app-status-badge></td>
                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      <a [routerLink]="['/companies', c.companyId]" class="btn-icon" title="View details">
                        <i class="bi bi-eye"></i>
                      </a>
                      <button type="button" class="btn-icon" title="Edit company" (click)="openEdit(c)">
                        <i class="bi bi-pencil"></i>
                      </button>
                      <button
                        type="button"
                        class="btn-icon"
                        [title]="c.status === 'ACTIVE' ? 'Deactivate' : 'Activate'"
                        (click)="toggleStatus(c)"
                      >
                        <i class="bi" [class.bi-pause-circle]="c.status === 'ACTIVE'" [class.bi-play-circle]="c.status === 'INACTIVE'"></i>
                      </button>
                      <button type="button" class="btn-icon btn-icon-danger" title="Delete company" (click)="askDelete(c)">
                        <i class="bi bi-trash3"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>

    <!-- Create / Edit Modal -->
    @if (formOpen()) {
      <div class="atelier-modal-backdrop" (click)="closeForm()">
        <div class="atelier-modal-panel" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
            <div>
              <div class="atelier-section-label">{{ editingId() ? 'Update Record' : 'New Record' }}</div>
              <h5 class="mb-0 fw-bold">{{ editingId() ? 'Edit Company' : 'Register Company' }}</h5>
            </div>
            <button type="button" class="btn-icon" (click)="closeForm()"><i class="bi bi-x-lg"></i></button>
          </div>

          <form [formGroup]="form" (ngSubmit)="submitForm()">
            <div class="p-4 row g-3">
              @if (formError()) {
                <div class="col-12">
                  <div class="alert alert-danger py-2 px-3 mb-0" style="font-size: 0.85rem;">
                    {{ formError() }}
                  </div>
                </div>
              }

              <div class="col-12">
                <label class="form-label">Company Name *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('companyName')" formControlName="companyName" />
                @if (errMsg('companyName', 'Company name'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Industry *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('industry')" formControlName="industry" />
                @if (errMsg('industry', 'Industry'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">City *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('city')" formControlName="city" />
                @if (errMsg('city', 'City'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Phone *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('phone')" formControlName="phone" placeholder="e.g. 080-41122334" />
                @if (errMsg('phone', 'Phone'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Status</label>
                <select class="form-select" formControlName="status">
                  @for (st of statuses; track st) {
                    <option [value]="st">{{ st }}</option>
                  }
                </select>
              </div>

              <div class="col-12">
                <label class="form-label">Website (Optional)</label>
                <input type="url" class="form-control" [class.is-invalid]="isInvalid('website')" formControlName="website" placeholder="https://example.com" />
                @if (errMsg('website', 'Website'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
            </div>

            <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-rail); border-top: 1px solid var(--border-hairline);">
              <button type="button" class="btn btn-hairline" [disabled]="saving()" (click)="closeForm()">Cancel</button>
              <button type="submit" class="btn btn-ink" [disabled]="saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                {{ editingId() ? 'Save Changes' : 'Create Company' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Company"
      [message]="'Delete ' + (deleteTarget()?.companyName || '') + '? Companies linked to contacts or leads cannot be deleted and should be deactivated instead.'"
      confirmLabel="Delete Company"
      [busy]="deleting()"
      [errorMessage]="deleteError()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null); deleteError.set(null)"
    ></app-confirm-dialog>
  `,
})
export class CompaniesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly companyService = inject(CompanyService);

  readonly companies = signal<Company[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly searchQuery = signal('');
  readonly statusFilter = signal<CompanyStatus | ''>('');
  readonly statuses = COMPANY_STATUSES;

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly deleteTarget = signal<Company | null>(null);
  readonly deleteError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    companyName: ['', [Validators.required, Validators.maxLength(150)]],
    industry: ['', [Validators.required, Validators.maxLength(100)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s()]{7,20}$/)]],
    website: ['', [Validators.maxLength(200), Validators.pattern(/^$|^https?:\/\/.+/)]],
    status: ['ACTIVE' as CompanyStatus, [Validators.required]],
  });

  ngOnInit(): void {
    this.loadCompanies();
  }

  loadCompanies(): void {
    this.loading.set(true);
    this.companyService.getAll(this.searchQuery(), this.statusFilter()).subscribe({
      next: (rows) => {
        this.companies.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err).message);
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.formError.set(null);
    this.serverFieldErrors.set({});
    this.form.reset({
      companyName: '',
      industry: '',
      city: '',
      phone: '',
      website: '',
      status: 'ACTIVE',
    });
    this.formOpen.set(true);
  }

  openEdit(company: Company): void {
    this.editingId.set(company.companyId);
    this.formError.set(null);
    this.serverFieldErrors.set({});
    this.form.reset({
      companyName: company.companyName,
      industry: company.industry,
      city: company.city,
      phone: company.phone,
      website: company.website ?? '',
      status: company.status,
    });
    this.formOpen.set(true);
  }

  closeForm(): void {
    if (!this.saving()) {
      this.formOpen.set(false);
    }
  }

  submitForm(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.serverFieldErrors.set({});

    const raw = this.form.getRawValue();
    const payload = {
      ...raw,
      website: raw.website.trim() || null,
    };

    const id = this.editingId();
    const req$ = id ? this.companyService.update(id, payload) : this.companyService.create(payload);

    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.success.set(id ? `Updated "${saved.companyName}".` : `Created "${saved.companyName}".`);
        this.loadCompanies();
      },
      error: (err) => {
        const parsed = parseApiError(err);
        this.formError.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      },
    });
  }

  toggleStatus(company: Company): void {
    const next: CompanyStatus = company.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.companyService.updateStatus(company.companyId, next).subscribe({
      next: (updated) => {
        this.success.set(`"${updated.companyName}" is now ${updated.status}.`);
        this.loadCompanies();
      },
      error: (err) => this.error.set(parseApiError(err).message),
    });
  }

  askDelete(company: Company): void {
    this.deleteError.set(null);
    this.deleteTarget.set(company);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.deleteError.set(null);
    this.companyService.delete(target.companyId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.success.set(`Deleted "${target.companyName}".`);
        this.loadCompanies();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteError.set(parseApiError(err).message);
      },
    });
  }

  isInvalid(name: string): boolean {
    return controlInvalid(this.form.get(name)) || !!this.serverFieldErrors()[name];
  }

  errMsg(name: string, label: string): string | null {
    return controlErrorText(this.form.get(name), label, this.serverFieldErrors()[name]);
  }
}
