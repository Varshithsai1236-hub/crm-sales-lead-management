import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  Company,
  Contact,
  LEAD_STATUSES,
  Lead,
  LeadStatus,
  QuickLeadRequest,
} from '../../core/models/crm.models';
import { parseApiError } from '../../core/services/api-error.util';
import { CompanyService } from '../../core/services/company.service';
import { ContactService } from '../../core/services/contact.service';
import { LeadService } from '../../core/services/lead.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { controlErrorText, controlInvalid } from '../../shared/utils/format.util';

@Component({
  selector: 'app-leads',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    AlertBannerComponent,
  ],
  template: `
    <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
      <div>
        <h2 class="mb-1 fw-bold">Sales Leads</h2>
        <p class="mb-0 text-secondary" style="font-size: 0.88rem;">
          Track inbound prospects, assign owners, and progress qualified accounts.
        </p>
      </div>
      <button type="button" class="btn btn-ink" (click)="openCreate()">
        <i class="bi bi-plus-lg me-1"></i>New Lead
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
              placeholder="Search by company, contact, representative, or source..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event); loadLeads()"
            />
          </div>
        </div>
        <div class="col-6 col-md-4">
          <select
            class="form-select"
            [ngModel]="statusFilter()"
            (ngModelChange)="statusFilter.set($event); loadLeads()"
          >
            <option value="">All Statuses</option>
            @for (st of statuses; track st) {
              <option [value]="st">{{ st }}</option>
            }
          </select>
        </div>
        <div class="col-6 col-md-2 text-md-end">
          <span class="text-secondary" style="font-size: 0.84rem;">
            <span class="mono-num fw-semibold text-dark">{{ leads().length }}</span> lead(s)
          </span>
        </div>
      </div>
    </div>

    <div class="atelier-card overflow-hidden">
      @if (loading()) {
        <div class="p-4 text-center text-secondary">
          <div class="spinner-border spinner-border-sm me-2"></div>Loading leads...
        </div>
      } @else if (leads().length === 0) {
        <div class="p-5 text-center text-secondary">No leads match your filters.</div>
      } @else {
        <div class="table-responsive">
          <table class="table atelier-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Company &amp; Contact</th>
                <th>Source</th>
                <th>Assigned To</th>
                <th>Created</th>
                <th>Status</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (l of leads(); track l.leadId) {
                <tr>
                  <td class="mono-num text-secondary">#{{ l.leadId }}</td>
                  <td>
                    <a [routerLink]="['/leads', l.leadId]" class="fw-semibold text-dark text-decoration-none">
                      {{ l.companyName }}
                    </a>
                    <div class="text-secondary" style="font-size: 0.78rem;">
                      {{ l.contactName || 'No primary contact' }}
                    </div>
                  </td>
                  <td>{{ l.leadSource }}</td>
                  <td>{{ l.assignedTo }}</td>
                  <td class="mono-num" style="font-size: 0.8rem;">{{ l.createdDate | date:'dd MMM yyyy' }}</td>
                  <td><app-status-badge [value]="l.status"></app-status-badge></td>
                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      <a [routerLink]="['/leads', l.leadId]" class="btn-icon" title="Open lead workspace">
                        <i class="bi bi-arrow-up-right"></i>
                      </a>
                      <button type="button" class="btn-icon" title="Edit lead" (click)="openEdit(l)">
                        <i class="bi bi-pencil"></i>
                      </button>
                      <button type="button" class="btn-icon btn-icon-danger" title="Delete lead" (click)="askDelete(l)">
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

    <!-- Register / Edit Lead Modal -->
    @if (formOpen()) {
      <div class="atelier-modal-backdrop" (click)="closeForm()">
        <div class="atelier-modal-panel" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
            <h5 class="mb-0 fw-bold">{{ editingId() ? 'Edit Sales Lead' : 'New Sales Lead' }}</h5>
            <button type="button" class="btn-icon" (click)="closeForm()"><i class="bi bi-x-lg"></i></button>
          </div>

          <form [formGroup]="form" (ngSubmit)="submitForm()">
            <div class="p-4 row g-3">
              @if (formError()) {
                <div class="col-12">
                  <div class="alert alert-danger py-2 px-3 mb-0" style="font-size: 0.85rem;">{{ formError() }}</div>
                </div>
              }

              <!-- Company Section (Existing OR Inline New) -->
              <div class="col-12">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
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
                  <select
                    class="form-select"
                    [class.is-invalid]="isInvalid('companyId')"
                    formControlName="companyId"
                    (change)="onCompanyChanged()"
                  >
                    <option [ngValue]="0" disabled>Select company...</option>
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
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newCompanyName')" formControlName="newCompanyName" placeholder="e.g. Horizon Robotics" />
                        @if (errMsg('newCompanyName', 'Company name'); as msg) {
                          <div class="invalid-feedback d-block">{{ msg }}</div>
                        }
                      </div>
                      <div class="col-md-6">
                        <label class="form-label">Industry *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newCompanyIndustry')" formControlName="newCompanyIndustry" placeholder="e.g. Manufacturing" />
                        @if (errMsg('newCompanyIndustry', 'Industry'); as msg) {
                          <div class="invalid-feedback d-block">{{ msg }}</div>
                        }
                      </div>
                      <div class="col-md-4">
                        <label class="form-label">City *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newCompanyCity')" formControlName="newCompanyCity" placeholder="e.g. Pune" />
                        @if (errMsg('newCompanyCity', 'City'); as msg) {
                          <div class="invalid-feedback d-block">{{ msg }}</div>
                        }
                      </div>
                      <div class="col-md-4">
                        <label class="form-label">Company Phone *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newCompanyPhone')" formControlName="newCompanyPhone" placeholder="020-44556677" />
                        @if (errMsg('newCompanyPhone', 'Company phone'); as msg) {
                          <div class="invalid-feedback d-block">{{ msg }}</div>
                        }
                      </div>
                      <div class="col-md-4">
                        <label class="form-label">Website</label>
                        <input type="url" class="form-control" [class.is-invalid]="isInvalid('newCompanyWebsite')" formControlName="newCompanyWebsite" placeholder="https://..." />
                      </div>
                    </div>
                  </div>
                }
              </div>

              <!-- Contact Section (None, Existing, OR Inline New) -->
              <div class="col-12">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                  <label class="form-label mb-0">Contact Person (Optional)</label>
                  @if (!editingId()) {
                    <div class="mode-switch">
                      <button type="button" [class.active]="contactMode() === 'NONE'" (click)="setContactMode('NONE')">
                        None
                      </button>
                      @if (companyMode() === 'EXISTING') {
                        <button type="button" [class.active]="contactMode() === 'EXISTING'" (click)="setContactMode('EXISTING')">
                          Existing
                        </button>
                      }
                      <button type="button" [class.active]="contactMode() === 'NEW'" (click)="setContactMode('NEW')">
                        + New Person
                      </button>
                    </div>
                  }
                </div>

                @if (contactMode() === 'EXISTING' && companyMode() === 'EXISTING') {
                  <select class="form-select" formControlName="contactId">
                    <option [ngValue]="null">— None —</option>
                    @for (ct of filteredContacts(); track ct.contactId) {
                      <option [ngValue]="ct.contactId">{{ ct.fullName }} ({{ ct.email }})</option>
                    }
                  </select>
                } @else if (contactMode() === 'NEW') {
                  <div class="p-3 rounded-2 border" style="background: var(--bg-canvas); border-color: var(--border-hairline) !important;">
                    <div class="row g-2">
                      <div class="col-md-4">
                        <label class="form-label">First Name *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newContactFirstName')" formControlName="newContactFirstName" />
                        @if (errMsg('newContactFirstName', 'First name'); as msg) {
                          <div class="invalid-feedback d-block">{{ msg }}</div>
                        }
                      </div>
                      <div class="col-md-4">
                        <label class="form-label">Last Name *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newContactLastName')" formControlName="newContactLastName" />
                        @if (errMsg('newContactLastName', 'Last name'); as msg) {
                          <div class="invalid-feedback d-block">{{ msg }}</div>
                        }
                      </div>
                      <div class="col-md-4">
                        <label class="form-label">Designation</label>
                        <input type="text" class="form-control" formControlName="newContactDesignation" placeholder="e.g. Manager" />
                      </div>
                      <div class="col-md-6">
                        <label class="form-label">Email *</label>
                        <input type="email" class="form-control" [class.is-invalid]="isInvalid('newContactEmail')" formControlName="newContactEmail" placeholder="name@company.com" />
                        @if (errMsg('newContactEmail', 'Email'); as msg) {
                          <div class="invalid-feedback d-block">{{ msg }}</div>
                        }
                      </div>
                      <div class="col-md-6">
                        <label class="form-label">Phone *</label>
                        <input type="text" class="form-control" [class.is-invalid]="isInvalid('newContactPhone')" formControlName="newContactPhone" placeholder="9876543210" />
                        @if (errMsg('newContactPhone', 'Phone'); as msg) {
                          <div class="invalid-feedback d-block">{{ msg }}</div>
                        }
                      </div>
                    </div>
                  </div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Lead Source *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('leadSource')" formControlName="leadSource" placeholder="Website, Referral, LinkedIn..." />
                @if (errMsg('leadSource', 'Lead source'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Assigned Representative *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('assignedTo')" formControlName="assignedTo" />
                @if (errMsg('assignedTo', 'Assigned representative'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label">Created Date *</label>
                <input type="date" class="form-control" [class.is-invalid]="isInvalid('createdDate')" formControlName="createdDate" />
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
                <label class="form-label">Notes</label>
                <textarea rows="2" class="form-control" formControlName="notes" placeholder="Requirement summary or next steps..."></textarea>
              </div>
            </div>

            <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-canvas); border-top: 1px solid var(--border-hairline);">
              <button type="button" class="btn btn-hairline" [disabled]="saving()" (click)="closeForm()">Cancel</button>
              <button type="submit" class="btn btn-ink" [disabled]="saving()">
                @if (saving()) { <span class="spinner-border spinner-border-sm me-1"></span> }
                {{ editingId() ? 'Save Changes' : 'Create Lead' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Lead"
      [message]="'Delete Lead #' + (deleteTarget()?.leadId || '') + ' (' + (deleteTarget()?.companyName || '') + ')? Leads with activities or opportunities cannot be deleted and should be archived instead.'"
      confirmLabel="Delete Lead"
      [busy]="deleting()"
      [errorMessage]="deleteError()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null); deleteError.set(null)"
    ></app-confirm-dialog>
  `,
})
export class LeadsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly leadService = inject(LeadService);
  private readonly companyService = inject(CompanyService);
  private readonly contactService = inject(ContactService);

  readonly leads = signal<Lead[]>([]);
  readonly companies = signal<Company[]>([]);
  readonly contacts = signal<Contact[]>([]);
  readonly selectedCompanyId = signal<number>(0);

  readonly companyMode = signal<'EXISTING' | 'NEW'>('EXISTING');
  readonly contactMode = signal<'NONE' | 'EXISTING' | 'NEW'>('EXISTING');

  readonly filteredContacts = computed(() =>
    this.contacts().filter((ct) => ct.companyId === this.selectedCompanyId())
  );

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly searchQuery = signal('');
  readonly statusFilter = signal<LeadStatus | ''>('');
  readonly statuses = LEAD_STATUSES;

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly deleteTarget = signal<Lead | null>(null);
  readonly deleteError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    companyId: [0],
    newCompanyName: [''],
    newCompanyIndustry: [''],
    newCompanyCity: [''],
    newCompanyPhone: [''],
    newCompanyWebsite: [''],
    contactId: [null as number | null],
    newContactFirstName: [''],
    newContactLastName: [''],
    newContactDesignation: [''],
    newContactEmail: [''],
    newContactPhone: [''],
    leadSource: ['Website', [Validators.required, Validators.maxLength(60)]],
    assignedTo: ['', [Validators.required, Validators.maxLength(100)]],
    createdDate: [new Date().toISOString().slice(0, 10), [Validators.required]],
    status: ['NEW' as LeadStatus, [Validators.required]],
    notes: [''],
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((qp) => {
      const statusParam = qp.get('status') as LeadStatus | null;
      if (statusParam && this.statuses.includes(statusParam)) {
        this.statusFilter.set(statusParam);
        this.loadLeads();
      }
      if (qp.get('new') === '1' && !this.formOpen()) {
        if (this.companies().length > 0) {
          this.openCreate();
        }
      }
    });

    this.refreshMasterLists(() => {
      if (this.route.snapshot.queryParamMap.get('new') === '1' && !this.formOpen()) {
        this.openCreate();
      }
    });
    this.loadLeads();
  }

  refreshMasterLists(onDone?: () => void): void {
    forkJoin({
      companies: this.companyService.getAll(),
      contacts: this.contactService.getAll(),
    }).subscribe({
      next: ({ companies, contacts }) => {
        this.companies.set(companies);
        this.contacts.set(contacts);
        onDone?.();
      },
      error: (err) => this.error.set(parseApiError(err).message),
    });
  }

  loadLeads(): void {
    this.loading.set(true);
    this.leadService
      .getAll({
        q: this.searchQuery(),
        status: this.statusFilter(),
      })
      .subscribe({
        next: (rows) => {
          this.leads.set(rows);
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
    if (mode === 'NEW' && this.contactMode() === 'EXISTING') {
      this.contactMode.set('NEW');
    }
    this.syncDynamicValidators();
  }

  setContactMode(mode: 'NONE' | 'EXISTING' | 'NEW'): void {
    this.contactMode.set(mode);
    if (mode !== 'EXISTING') {
      this.form.controls.contactId.setValue(null);
    }
    this.syncDynamicValidators();
  }

  private syncDynamicValidators(): void {
    const c = this.form.controls;
    const isNewCo = this.companyMode() === 'NEW';
    const isNewCt = this.contactMode() === 'NEW';

    c.companyId.setValidators(isNewCo ? [] : [Validators.required, Validators.min(1)]);
    c.newCompanyName.setValidators(isNewCo ? [Validators.required, Validators.maxLength(150)] : []);
    c.newCompanyIndustry.setValidators(isNewCo ? [Validators.required, Validators.maxLength(100)] : []);
    c.newCompanyCity.setValidators(isNewCo ? [Validators.required, Validators.maxLength(100)] : []);
    c.newCompanyPhone.setValidators(
      isNewCo ? [Validators.required, Validators.pattern(/^[0-9+\-\s()]{7,20}$/)] : []
    );
    c.newCompanyWebsite.setValidators(
      isNewCo ? [Validators.maxLength(200), Validators.pattern(/^$|^https?:\/\/.+/)] : []
    );

    c.newContactFirstName.setValidators(isNewCt ? [Validators.required, Validators.maxLength(80)] : []);
    c.newContactLastName.setValidators(isNewCt ? [Validators.required, Validators.maxLength(80)] : []);
    c.newContactEmail.setValidators(isNewCt ? [Validators.required, Validators.email, Validators.maxLength(150)] : []);
    c.newContactPhone.setValidators(
      isNewCt ? [Validators.required, Validators.pattern(/^[0-9+\-\s()]{7,20}$/)] : []
    );

    Object.values(c).forEach((ctrl) => ctrl.updateValueAndValidity({ emitEvent: false }));
  }

  openCreate(): void {
    this.editingId.set(null);
    this.formError.set(null);
    this.serverFieldErrors.set({});
    const firstActive = this.companies().find((c) => c.status === 'ACTIVE');
    const cid = firstActive ? firstActive.companyId : 0;
    this.selectedCompanyId.set(cid);
    this.companyMode.set(cid ? 'EXISTING' : 'NEW');
    this.contactMode.set('EXISTING');

    this.form.reset({
      companyId: cid,
      newCompanyName: '',
      newCompanyIndustry: '',
      newCompanyCity: '',
      newCompanyPhone: '',
      newCompanyWebsite: '',
      contactId: null,
      newContactFirstName: '',
      newContactLastName: '',
      newContactDesignation: '',
      newContactEmail: '',
      newContactPhone: '',
      leadSource: 'Website',
      assignedTo: 'Varshith Kumar',
      createdDate: new Date().toISOString().slice(0, 10),
      status: 'NEW',
      notes: '',
    });
    this.syncDynamicValidators();
    this.formOpen.set(true);
  }

  openEdit(lead: Lead): void {
    this.editingId.set(lead.leadId);
    this.formError.set(null);
    this.serverFieldErrors.set({});
    this.selectedCompanyId.set(lead.companyId);
    this.companyMode.set('EXISTING');
    this.contactMode.set('EXISTING');

    this.form.reset({
      companyId: lead.companyId,
      newCompanyName: '',
      newCompanyIndustry: '',
      newCompanyCity: '',
      newCompanyPhone: '',
      newCompanyWebsite: '',
      contactId: lead.contactId,
      newContactFirstName: '',
      newContactLastName: '',
      newContactDesignation: '',
      newContactEmail: '',
      newContactPhone: '',
      leadSource: lead.leadSource,
      assignedTo: lead.assignedTo,
      createdDate: lead.createdDate,
      status: lead.status,
      notes: lead.notes ?? '',
    });
    this.syncDynamicValidators();
    this.formOpen.set(true);
  }

  onCompanyChanged(): void {
    const cid = this.form.controls.companyId.value;
    this.selectedCompanyId.set(cid);
    this.form.controls.contactId.setValue(null);
  }

  closeForm(): void {
    if (!this.saving()) {
      this.formOpen.set(false);
      if (this.route.snapshot.queryParamMap.has('new')) {
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { new: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
      }
    }
  }

  submitForm(): void {
    this.syncDynamicValidators();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.serverFieldErrors.set({});

    const raw = this.form.getRawValue();
    const id = this.editingId();

    if (id) {
      this.leadService
        .update(id, {
          companyId: raw.companyId,
          contactId: this.contactMode() === 'EXISTING' ? raw.contactId : null,
          leadSource: raw.leadSource,
          assignedTo: raw.assignedTo,
          createdDate: raw.createdDate,
          status: raw.status,
          notes: raw.notes.trim() || null,
        })
        .subscribe({
          next: (saved) => {
            this.saving.set(false);
            this.closeForm();
            this.success.set(`Updated Lead #${saved.leadId}.`);
            this.loadLeads();
          },
          error: (err) => this.handleSaveError(err),
        });
      return;
    }

    const payload: QuickLeadRequest = {
      companyId: this.companyMode() === 'EXISTING' ? raw.companyId : null,
      newCompany:
        this.companyMode() === 'NEW'
          ? {
              companyName: raw.newCompanyName,
              industry: raw.newCompanyIndustry,
              city: raw.newCompanyCity,
              phone: raw.newCompanyPhone,
              website: raw.newCompanyWebsite.trim() || null,
              status: 'ACTIVE',
            }
          : null,
      contactId: this.companyMode() === 'EXISTING' && this.contactMode() === 'EXISTING' ? raw.contactId : null,
      newContact:
        this.contactMode() === 'NEW'
          ? {
              firstName: raw.newContactFirstName,
              lastName: raw.newContactLastName,
              designation: raw.newContactDesignation.trim() || null,
              email: raw.newContactEmail,
              phone: raw.newContactPhone,
            }
          : null,
      leadSource: raw.leadSource,
      assignedTo: raw.assignedTo,
      createdDate: raw.createdDate,
      status: raw.status,
      notes: raw.notes.trim() || null,
    };

    this.leadService.createQuick(payload).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.closeForm();
        this.success.set(`Created Lead #${saved.leadId} for ${saved.companyName}.`);
        this.refreshMasterLists();
        this.loadLeads();
      },
      error: (err) => this.handleSaveError(err),
    });
  }

  private handleSaveError(err: unknown): void {
    const parsed = parseApiError(err);
    const keyMap: Record<string, string> = {
      'newCompany.companyName': 'newCompanyName',
      'newCompany.industry': 'newCompanyIndustry',
      'newCompany.city': 'newCompanyCity',
      'newCompany.phone': 'newCompanyPhone',
      'newCompany.website': 'newCompanyWebsite',
      'newContact.firstName': 'newContactFirstName',
      'newContact.lastName': 'newContactLastName',
      'newContact.email': 'newContactEmail',
      'newContact.phone': 'newContactPhone',
    };
    const mapped: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed.fieldErrors)) {
      mapped[keyMap[k] || k] = v;
    }
    this.formError.set(parsed.message);
    this.serverFieldErrors.set(mapped);
    this.saving.set(false);
  }

  askDelete(lead: Lead): void {
    this.deleteError.set(null);
    this.deleteTarget.set(lead);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.deleteError.set(null);
    this.leadService.delete(target.leadId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.success.set(`Deleted Lead #${target.leadId}.`);
        this.loadLeads();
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
