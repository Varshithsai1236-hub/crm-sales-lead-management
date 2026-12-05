import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  Lead,
  OPPORTUNITY_STAGES,
  Opportunity,
  OpportunityStage,
} from '../../core/models/crm.models';
import { parseApiError } from '../../core/services/api-error.util';
import { LeadService } from '../../core/services/lead.service';
import { OpportunityService } from '../../core/services/opportunity.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { controlErrorText, controlInvalid, formatInr } from '../../shared/utils/format.util';

@Component({
  selector: 'app-opportunities',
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
        <h2 class="mb-1 fw-bold">Opportunities</h2>
        <p class="mb-0 text-secondary" style="font-size: 0.88rem;">
          Manage qualified sales deals by stage, estimated value, and close date.
        </p>
      </div>
      <div class="d-flex gap-2">
        <div class="btn-group" role="group">
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-ink]="viewMode() === 'BOARD'"
            [class.btn-hairline]="viewMode() !== 'BOARD'"
            (click)="viewMode.set('BOARD')"
          >
            <i class="bi bi-kanban me-1"></i>Board
          </button>
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-ink]="viewMode() === 'LIST'"
            [class.btn-hairline]="viewMode() !== 'LIST'"
            (click)="viewMode.set('LIST')"
          >
            <i class="bi bi-table me-1"></i>List
          </button>
        </div>
        <button type="button" class="btn btn-ink" (click)="openCreate()">
          <i class="bi bi-plus-lg me-1"></i>New Opportunity
        </button>
      </div>
    </div>

    <app-alert-banner
      [error]="error()"
      [success]="success()"
      (dismissed)="error.set(null); success.set(null)"
    ></app-alert-banner>

    <!-- Filters + Live Total -->
    <div class="atelier-card p-3 mb-3">
      <div class="row g-2 align-items-end">
        <div class="col-12 col-md-4">
          <label class="form-label mb-1">Search</label>
          <input
            type="text"
            class="form-control"
            placeholder="Deal name, company, or owner..."
            [ngModel]="searchQuery()"
            (ngModelChange)="searchQuery.set($event); loadOpportunities()"
          />
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label mb-1">Stage</label>
          <select
            class="form-select"
            [ngModel]="stageFilter()"
            (ngModelChange)="stageFilter.set($event); loadOpportunities()"
          >
            <option value="">All Stages</option>
            @for (st of stages; track st) { <option [value]="st">{{ stageLabel(st) }}</option> }
          </select>
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label mb-1">Close From</label>
          <input
            type="date"
            class="form-control"
            [ngModel]="closeFrom()"
            (ngModelChange)="closeFrom.set($event); loadOpportunities()"
          />
        </div>
        <div class="col-6 col-md-2">
          <label class="form-label mb-1">Close To</label>
          <input
            type="date"
            class="form-control"
            [ngModel]="closeTo()"
            (ngModelChange)="closeTo.set($event); loadOpportunities()"
          />
        </div>
        <div class="col-6 col-md-2 text-md-end">
          <div class="atelier-section-label">Filtered Total</div>
          <div class="mono-num fw-bold text-dark" style="font-size: 1.05rem;">{{ formatMoney(filteredTotal()) }}</div>
        </div>
      </div>
    </div>

    @if (loading()) {
      <div class="atelier-card p-4 text-center text-secondary">
        <div class="spinner-border spinner-border-sm me-2"></div>Loading pipeline...
      </div>
    } @else if (viewMode() === 'BOARD') {
      <!-- Chromatic Board View -->
      <div class="row g-3">
        @for (st of stages; track st) {
          <div class="col-12 col-md-6 col-xl">
            <div class="atelier-card p-3 h-100" style="background: var(--bg-rail);">
              <div class="d-flex justify-content-between align-items-center pb-2 mb-3 border-bottom" style="border-color: var(--border-hairline) !important;">
                <app-status-badge [value]="st"></app-status-badge>
                <span class="mono-num fw-semibold" style="font-size: 0.78rem;">{{ formatMoney(stageTotal(st)) }}</span>
              </div>

              <div class="d-flex flex-column gap-2">
                @for (opp of byStage(st); track opp.opportunityId) {
                  <div class="atelier-card atelier-card-interactive p-3">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                      <div class="fw-semibold" style="font-size: 0.88rem;">{{ opp.opportunityName }}</div>
                      <span class="mono-num text-muted" style="font-size: 0.72rem;">{{ opp.probability }}%</span>
                    </div>
                    <div class="text-secondary mb-2" style="font-size: 0.78rem;">
                      <a [routerLink]="['/leads', opp.leadId]" class="text-decoration-none text-secondary">
                        {{ opp.companyName }} · Lead #{{ opp.leadId }}
                      </a>
                    </div>
                    <div class="d-flex justify-content-between align-items-center pt-2 border-top" style="border-color: var(--border-hairline) !important;">
                      <span class="mono-num fw-bold text-dark" style="font-size: 0.9rem;">{{ formatMoney(opp.estimatedValue) }}</span>
                      <div class="d-flex gap-1">
                        <button type="button" class="btn-icon" (click)="openEdit(opp)" title="Edit deal"><i class="bi bi-pencil"></i></button>
                        <button type="button" class="btn-icon btn-icon-danger" (click)="askDelete(opp)" title="Delete deal"><i class="bi bi-trash3"></i></button>
                      </div>
                    </div>
                  </div>
                } @empty {
                  <div class="text-center text-muted py-4" style="font-size: 0.8rem;">No deals</div>
                }
              </div>
            </div>
          </div>
        }
      </div>
    } @else {
      <!-- List View -->
      <div class="atelier-card overflow-hidden">
        @if (opportunities().length === 0) {
          <div class="p-5 text-center text-secondary">No opportunities match your filters.</div>
        } @else {
          <div class="table-responsive">
            <table class="table atelier-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Opportunity</th>
                  <th>Company &amp; Lead</th>
                  <th>Stage</th>
                  <th>Value</th>
                  <th>Prob.</th>
                  <th>Expected Close</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (opp of opportunities(); track opp.opportunityId) {
                  <tr>
                    <td class="mono-num text-secondary">#{{ opp.opportunityId }}</td>
                    <td class="fw-semibold">{{ opp.opportunityName }}</td>
                    <td>
                      <a [routerLink]="['/leads', opp.leadId]" class="text-dark text-decoration-none fw-medium">
                        {{ opp.companyName }}
                      </a>
                      <div class="text-muted" style="font-size: 0.75rem;">Lead #{{ opp.leadId }} · {{ opp.assignedTo }}</div>
                    </td>
                    <td><app-status-badge [value]="opp.stage"></app-status-badge></td>
                    <td class="mono-num fw-semibold">{{ formatMoney(opp.estimatedValue) }}</td>
                    <td class="mono-num">{{ opp.probability }}%</td>
                    <td class="mono-num" style="font-size: 0.8rem;">{{ opp.expectedCloseDate | date:'dd MMM yyyy' }}</td>
                    <td class="text-end">
                      <div class="d-inline-flex gap-1">
                        <button type="button" class="btn-icon" (click)="openEdit(opp)" title="Edit"><i class="bi bi-pencil"></i></button>
                        <button type="button" class="btn-icon btn-icon-danger" (click)="askDelete(opp)" title="Delete"><i class="bi bi-trash3"></i></button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    }

    <!-- Create / Edit Modal -->
    @if (formOpen()) {
      <div class="atelier-modal-backdrop" (click)="closeForm()">
        <div class="atelier-modal-panel" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
            <h5 class="mb-0 fw-bold">{{ editingId() ? 'Edit Opportunity' : 'New Sales Opportunity' }}</h5>
            <button type="button" class="btn-icon" (click)="closeForm()"><i class="bi bi-x-lg"></i></button>
          </div>
          <form [formGroup]="form" (ngSubmit)="submitForm()">
            <div class="p-4 row g-3">
              @if (formError()) {
                <div class="col-12"><div class="alert alert-danger py-2 px-3 mb-0">{{ formError() }}</div></div>
              }
              <div class="col-12">
                <label class="form-label">Lead * (Must be QUALIFIED to generate new deals)</label>
                <select class="form-select" [class.is-invalid]="isInvalid('leadId')" formControlName="leadId">
                  <option [ngValue]="0" disabled>Select lead...</option>
                  @for (l of leads(); track l.leadId) {
                    <option [ngValue]="l.leadId">#{{ l.leadId }} — {{ l.companyName }} [{{ l.status }}]</option>
                  }
                </select>
                @if (errMsg('leadId', 'Lead'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-12">
                <label class="form-label">Opportunity Name *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('opportunityName')" formControlName="opportunityName" />
                @if (errMsg('opportunityName', 'Opportunity name'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-md-6">
                <label class="form-label">Estimated Value (INR) *</label>
                <input type="number" class="form-control" [class.is-invalid]="isInvalid('estimatedValue')" formControlName="estimatedValue" />
                @if (errMsg('estimatedValue', 'Estimated value'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-md-6">
                <label class="form-label">Expected Close Date *</label>
                <input type="date" class="form-control" [class.is-invalid]="isInvalid('expectedCloseDate')" formControlName="expectedCloseDate" />
                @if (errMsg('expectedCloseDate', 'Expected close date'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-md-6">
                <label class="form-label">Stage</label>
                <select class="form-select" formControlName="stage">
                  @for (st of stages; track st) { <option [value]="st">{{ stageLabel(st) }}</option> }
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label">Probability (0–100%)</label>
                <input type="number" class="form-control" [class.is-invalid]="isInvalid('probability')" formControlName="probability" />
                @if (errMsg('probability', 'Probability'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
            </div>
            <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-rail); border-top: 1px solid var(--border-hairline);">
              <button type="button" class="btn btn-hairline" [disabled]="saving()" (click)="closeForm()">Cancel</button>
              <button type="submit" class="btn btn-ink" [disabled]="saving()">
                {{ editingId() ? 'Save Changes' : 'Create Opportunity' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Opportunity"
      [message]="'Delete opportunity ' + (deleteTarget()?.opportunityName || '') + '?'"
      confirmLabel="Delete Opportunity"
      [busy]="deleting()"
      [errorMessage]="deleteError()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null); deleteError.set(null)"
    ></app-confirm-dialog>
  `,
})
export class OpportunitiesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly opportunityService = inject(OpportunityService);
  private readonly leadService = inject(LeadService);

  readonly opportunities = signal<Opportunity[]>([]);
  readonly leads = signal<Lead[]>([]);
  readonly viewMode = signal<'BOARD' | 'LIST'>('BOARD');
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly searchQuery = signal('');
  readonly stageFilter = signal<OpportunityStage | ''>('');
  readonly closeFrom = signal('');
  readonly closeTo = signal('');
  readonly stages = OPPORTUNITY_STAGES;

  readonly filteredTotal = computed(() =>
    this.opportunities().reduce((sum, o) => sum + Number(o.estimatedValue || 0), 0)
  );

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly formError = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly deleteTarget = signal<Opportunity | null>(null);
  readonly deleteError = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    leadId: [0, [Validators.required, Validators.min(1)]],
    opportunityName: ['', [Validators.required, Validators.maxLength(150)]],
    estimatedValue: [100000, [Validators.required, Validators.min(0)]],
    expectedCloseDate: ['', [Validators.required]],
    stage: ['DISCOVERY' as OpportunityStage, [Validators.required]],
    probability: [25, [Validators.required, Validators.min(0), Validators.max(100)]],
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((qp) => {
      const stageParam = qp.get('stage') as OpportunityStage | null;
      if (stageParam && this.stages.includes(stageParam)) {
        this.stageFilter.set(stageParam);
      }
      this.loadOpportunities();
    });
    this.leadService.getAll().subscribe({
      next: (rows) => this.leads.set(rows),
      error: (err) => this.error.set(parseApiError(err).message),
    });
  }

  loadOpportunities(): void {
    this.loading.set(true);
    this.opportunityService
      .getAll({
        q: this.searchQuery(),
        stage: this.stageFilter(),
        closeFrom: this.closeFrom(),
        closeTo: this.closeTo(),
      })
      .subscribe({
        next: (rows) => {
          this.opportunities.set(rows);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(parseApiError(err).message);
          this.loading.set(false);
        },
      });
  }

  byStage(stage: OpportunityStage): Opportunity[] {
    return this.opportunities().filter((o) => o.stage === stage);
  }

  stageTotal(stage: OpportunityStage): number {
    return this.byStage(stage).reduce((sum, o) => sum + Number(o.estimatedValue || 0), 0);
  }

  openCreate(): void {
    this.editingId.set(null);
    this.formError.set(null);
    this.serverFieldErrors.set({});
    const qualifiedLead = this.leads().find((l) => l.status === 'QUALIFIED');
    this.form.reset({
      leadId: qualifiedLead ? qualifiedLead.leadId : 0,
      opportunityName: '',
      estimatedValue: 100000,
      expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      stage: 'DISCOVERY',
      probability: 25,
    });
    this.formOpen.set(true);
  }

  openEdit(opp: Opportunity): void {
    this.editingId.set(opp.opportunityId);
    this.formError.set(null);
    this.serverFieldErrors.set({});
    this.form.reset({
      leadId: opp.leadId,
      opportunityName: opp.opportunityName,
      estimatedValue: opp.estimatedValue,
      expectedCloseDate: opp.expectedCloseDate,
      stage: opp.stage,
      probability: opp.probability,
    });
    this.formOpen.set(true);
  }

  closeForm(): void {
    if (!this.saving()) this.formOpen.set(false);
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
      estimatedValue: Number(raw.estimatedValue),
      probability: Number(raw.probability),
    };

    const id = this.editingId();
    const req$ = id ? this.opportunityService.update(id, payload) : this.opportunityService.create(payload);
    req$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.success.set(id ? `Updated "${saved.opportunityName}".` : `Created "${saved.opportunityName}".`);
        this.loadOpportunities();
      },
      error: (err) => {
        const parsed = parseApiError(err);
        this.formError.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      },
    });
  }

  askDelete(opp: Opportunity): void {
    this.deleteError.set(null);
    this.deleteTarget.set(opp);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.opportunityService.delete(target.opportunityId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.success.set(`Deleted "${target.opportunityName}".`);
        this.loadOpportunities();
      },
      error: (err) => {
        this.deleting.set(false);
        this.deleteError.set(parseApiError(err).message);
      },
    });
  }

  formatMoney(v: number): string {
    return formatInr(v);
  }

  stageLabel(stage: OpportunityStage): string {
    const map: Record<OpportunityStage, string> = {
      DISCOVERY: 'Discovery',
      PROPOSAL: 'Proposal',
      NEGOTIATION: 'Negotiation',
      CLOSED_WON: 'Confirmed',
      CLOSED_LOST: 'Declined',
    };
    return map[stage] || stage;
  }

  isInvalid(name: string): boolean {
    return controlInvalid(this.form.get(name)) || !!this.serverFieldErrors()[name];
  }

  errMsg(name: string, label: string): string | null {
    return controlErrorText(this.form.get(name), label, this.serverFieldErrors()[name]);
  }
}
