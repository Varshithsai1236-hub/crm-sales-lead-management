import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { switchMap } from 'rxjs';
import { Company, Contact } from '../../core/models/crm.models';
import { parseApiError } from '../../core/services/api-error.util';
import { CompanyService } from '../../core/services/company.service';
import { ContactService } from '../../core/services/contact.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { controlErrorText, controlInvalid } from '../../shared/utils/format.util';

@Component({
  selector: 'app-contacts',
  standalone: true,
  imports: [FormsModule, ReactiveFormsModule, ConfirmDialogComponent, AlertBannerComponent],
  template: `
    <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
      <div>
        <h2 class="mb-1 fw-bold">Contacts</h2>
        <p class="mb-0 text-secondary" style="font-size: 0.88rem;">
          People and decision makers associated with your customer companies.
        </p>
      </div>
      <button type="button" class="btn btn-ink" (click)="openCreate()">
        <i class="bi bi-plus-lg me-1"></i>Add Contact
      </button>
    </div>

    <app-alert-banner
      [error]="error()"
      [success]="success()"
      (dismissed)="error.set(null); success.set(null)"
    ></app-alert-banner>

    <div class="atelier-card p-3 mb-3">
      <div class="row g-2 align-items-center">
        <div class="col-12 col-md-6">
          <div class="input-group">
            <span class="input-group-text bg-white border-end-0" style="border-color: var(--border-strong);">
              <i class="bi bi-search text-muted"></i>
            </span>
            <input
              type="text"
              class="form-control border-start-0"
              placeholder="Search by name, email, designation, or company..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event); loadContacts()"
            />
          </div>
        </div>
        <div class="col-6 col-md-4">
          <select
            class="form-select"
            [ngModel]="companyFilter() ?? ''"
            (ngModelChange)="companyFilter.set($event ? +$event : null); loadContacts()"
          >
            <option value="">All Companies</option>
            @for (c of companies(); track c.companyId) {
              <option [value]="c.companyId">{{ c.companyName }}</option>
            }
          </select>
        </div>
        <div class="col-6 col-md-2 text-md-end">
          <span class="text-secondary" style="font-size: 0.84rem;">
            <span class="mono-num fw-semibold text-dark">{{ contacts().length }}</span> contact(s)
          </span>
        </div>
      </div>
    </div>

    <div class="atelier-card overflow-hidden">
      @if (loading()) {
        <div class="p-4 text-center text-secondary">
          <div class="spinner-border spinner-border-sm me-2"></div>Loading contacts...
        </div>
      } @else if (contacts().length === 0) {
        <div class="p-5 text-center text-secondary">No contacts found.</div>
      } @else {
        <div class="table-responsive">
          <table class="table atelier-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Company</th>
                <th>Designation</th>
                <th>Email</th>
                <th>Phone</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (ct of contacts(); track ct.contactId) {
                <tr>
                  <td class="mono-num text-secondary">#{{ ct.contactId }}</td>
                  <td class="fw-semibold">{{ ct.fullName }}</td>
                  <td>{{ ct.companyName }}</td>
                  <td class="text-secondary">{{ ct.designation || '—' }}</td>
                  <td class="mono-num" style="font-size: 0.8rem;">{{ ct.email }}</td>
                  <td class="mono-num" style="font-size: 0.82rem;">{{ ct.phone }}</td>
                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      <button type="button" class="btn-icon" title="Edit contact" (click)="openEdit(ct)">
                        <i class="bi bi-pencil"></i>
                      </button>
                      <button type="button" class="btn-icon btn-icon-danger" title="Delete contact" (click)="askDelete(ct)">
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

    @if (formOpen()) {
      <div class="atelier-modal-backdrop" (click)="closeForm()">
        <div class="atelier-modal-panel" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
            <h5 class="mb-0 fw-bold">{{ editingId() ? 'Edit Contact' : 'Add Contact' }}</h5>
            <button type="button" class="btn-icon" (click)="closeForm()"><i class="bi bi-x-lg"></i></button>
          </div>

          <form [formGroup]="form" (ngSubmit)="submitForm()">
            <div class="p-4 row g-3">
              @if (formError()) {
                <div class="col-12">
                  <div class="alert alert-danger py-2 px-3 mb-0" style="font-size: 0.85rem;">{{ formError() }}</div>
                </div>
              }

              <div class="col-12">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <label class="form-label mb-0">Company *</label>
                  @if (!editingId()) {
                    <div class="mode-switch">
                      <button type="button" [class.active]="companyMode() === 'EXISTING'" (click)="setCompanyMode('EXISTING')">
                        Existing Company
                      </button>
                      <button type="button" [class.active]="companyMode() === 'NEW'" (click)="setCompanyMode('NEW')">
                        + New Company
                      </button>
                    </div>
                  }
                </div>

                @if (companyMode() === 'EXISTING') {
                  <select class="form-select" [class.is-invalid]="isInvalid('companyId')" formControlName="companyId">
                    <option [ngValue]="0" disabled>Select a company...</option>
                    @for (c of companies(); track c.companyId) {
                      <option [ngValue]="c.companyId">{{ c.companyName }} ({{ c.status }})</option>
                    }
                  </select>
                  @if (errMsg('companyId', 'Company'); as msg) {
                    <div class="invalid-feedback d-block">{{ msg }}</div>
                  }
                } @else {
                  <div class="p-3 rounded-2 border" style="background: var(--bg-canvas); border-color: var(--border-hairline) !important;">
                    <div class="row g-2">
                      <div class="col-md-6">
                        <label class="form-label">Company Name *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newCompanyName')" formControlName="newCompanyName" />
                        @if (errMsg('newCompanyName', 'Company name'); as msg) {
                          <div class="invalid-feedback d-block">{{ msg }}</div>
                        }
                      </div>
                      <div class="col-md-6">
                        <label class="form-label">Industry *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newCompanyIndustry')" formControlName="newCompanyIndustry" />
                      </div>
                      <div class="col-md-6">
                        <label class="form-label">City *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newCompanyCity')" formControlName="newCompanyCity" />
                      </div>
                      <div class="col-md-6">
                        <label class="form-label">Company Phone *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newCompanyPhone')" formControlName="newCompanyPhone" />
                      </div>
                    </div>
                  </div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">First Name *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('firstName')" formControlName="firstName" />
                @if (errMsg('firstName', 'First name'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Last Name *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('lastName')" formControlName="lastName" />
                @if (errMsg('lastName', 'Last name'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>

              <div class="col-12">
                <label class="form-label">Designation</label>
                <input type="text" class="form-control" formControlName="designation" placeholder="e.g. VP Engineering" />
              </div>

              <div class="col-md-6">
                <label class="form-label">Email *</label>
                <input type="email" class="form-control" [class.is-invalid]="isInvalid('email')" formControlName="email" />
                @if (errMsg('email', 'Email'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Phone *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('phone')" formControlName="phone" />
                @if (errMsg('phone', 'Phone'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
            </div>

            <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-canvas); border-top: 1px solid var(--border-hairline);">
              <button type="button" class="btn btn-hairline" [disabled]="saving()" (click)="closeForm()">Cancel</button>
              <button type="submit" class="btn btn-ink" [disabled]="saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                {{ editingId() ? 'Save Changes' : 'Create Contact' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Contact"
      [message]="'Delete contact ' + (deleteTarget()?.fullName || '') + '? Contacts referenced by leads cannot be deleted.'"
      confirmLabel="Delete Contact"
      [busy]="deleting()"
      [errorMessage]="deleteError()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null); deleteError.set(null)"
    ></app-confirm-dialog>
  `,
})
export class ContactsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly contactService = inject(ContactService);
  private readonly companyService = inject(CompanyService);

  readonly contacts = signal<Contact[]>([]);
  readonly companies = signal<Company[]>([]);
  readonly companyMode = signal<'EXISTING' | 'NEW'>('EXISTING');
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly searchQuery = signal('');
  readonly companyFilter = signal<number | null>(null);

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly deleteTarget = signal<Contact | null>(null);
  readonly deleteError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    companyId: [0],
    newCompanyName: [''],
    newCompanyIndustry: [''],
    newCompanyCity: [''],
    newCompanyPhone: [''],
    firstName: ['', [Validators.required, Validators.maxLength(80)]],
    lastName: ['', [Validators.required, Validators.maxLength(80)]],
    designation: ['', [Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s()]{7,20}$/)]],
  });

  ngOnInit(): void {
    this.loadCompanies();
    this.loadContacts();
  }

  loadCompanies(): void {
    this.companyService.getAll().subscribe({
      next: (rows) => this.companies.set(rows),
      error: (err) => this.error.set(parseApiError(err).message),
    });
  }

  loadContacts(): void {
    this.loading.set(true);
    this.contactService.getAll(this.searchQuery(), this.companyFilter()).subscribe({
      next: (rows) => {
        this.contacts.set(rows);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err).message);
        this.loading.set(false);
      },
    });
  }

  setCompanyMode(mode: 'EXISTING' | 'NEW'): void {
    this.companyMode.set(mode);
    const c = this.form.controls;
    const isNew = mode === 'NEW';
    c.companyId.setValidators(isNew ? [] : [Validators.required, Validators.min(1)]);
    c.newCompanyName.setValidators(isNew ? [Validators.required, Validators.maxLength(150)] : []);
    c.newCompanyIndustry.setValidators(isNew ? [Validators.required, Validators.maxLength(100)] : []);
    c.newCompanyCity.setValidators(isNew ? [Validators.required, Validators.maxLength(100)] : []);
    c.newCompanyPhone.setValidators(isNew ? [Validators.required, Validators.pattern(/^[0-9+\-\s()]{7,20}$/)] : []);
    [c.companyId, c.newCompanyName, c.newCompanyIndustry, c.newCompanyCity, c.newCompanyPhone]
      .forEach((ctrl) => ctrl.updateValueAndValidity({ emitEvent: false }));
  }

  openCreate(): void {
    this.editingId.set(null);
    this.formError.set(null);
    this.serverFieldErrors.set({});
    const firstActive = this.companies().find((c) => c.status === 'ACTIVE');
    this.form.reset({
      companyId: firstActive ? firstActive.companyId : 0,
      newCompanyName: '',
      newCompanyIndustry: '',
      newCompanyCity: '',
      newCompanyPhone: '',
      firstName: '',
      lastName: '',
      designation: '',
      email: '',
      phone: '',
    });
    this.setCompanyMode(firstActive ? 'EXISTING' : 'NEW');
    this.formOpen.set(true);
  }

  openEdit(ct: Contact): void {
    this.editingId.set(ct.contactId);
    this.formError.set(null);
    this.serverFieldErrors.set({});
    this.form.reset({
      companyId: ct.companyId,
      newCompanyName: '',
      newCompanyIndustry: '',
      newCompanyCity: '',
      newCompanyPhone: '',
      firstName: ct.firstName,
      lastName: ct.lastName,
      designation: ct.designation ?? '',
      email: ct.email,
      phone: ct.phone,
    });
    this.setCompanyMode('EXISTING');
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
    const id = this.editingId();

    const save$ =
      !id && this.companyMode() === 'NEW'
        ? this.companyService
            .create({
              companyName: raw.newCompanyName,
              industry: raw.newCompanyIndustry,
              city: raw.newCompanyCity,
              phone: raw.newCompanyPhone,
              website: null,
              status: 'ACTIVE',
            })
            .pipe(
              switchMap((co) =>
                this.contactService.create({
                  companyId: co.companyId,
                  firstName: raw.firstName,
                  lastName: raw.lastName,
                  designation: raw.designation.trim() || null,
                  email: raw.email,
                  phone: raw.phone,
                })
              )
            )
        : id
          ? this.contactService.update(id, {
              companyId: raw.companyId,
              firstName: raw.firstName,
              lastName: raw.lastName,
              designation: raw.designation.trim() || null,
              email: raw.email,
              phone: raw.phone,
            })
          : this.contactService.create({
              companyId: raw.companyId,
              firstName: raw.firstName,
              lastName: raw.lastName,
              designation: raw.designation.trim() || null,
              email: raw.email,
              phone: raw.phone,
            });

    save$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.success.set(id ? `Updated "${saved.fullName}".` : `Created "${saved.fullName}".`);
        this.loadCompanies();
        this.loadContacts();
      },
      error: (err) => {
        const parsed = parseApiError(err);
        this.formError.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      },
    });
  }

  askDelete(ct: Contact): void {
    this.deleteError.set(null);
    this.deleteTarget.set(ct);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.deleteError.set(null);
    this.contactService.delete(target.contactId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.success.set(`Deleted "${target.fullName}".`);
        this.loadContacts();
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
