import { DatePipe } from '@angular/common';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  ACTIVITY_TYPES,
  Activity,
  ActivityType,
  LEAD_STATUSES,
  Lead,
  LeadStatus,
  OPPORTUNITY_STAGES,
  Opportunity,
  OpportunityStage,
} from '../../core/models/crm.models';
import { ActivityService } from '../../core/services/activity.service';
import { parseApiError } from '../../core/services/api-error.util';
import { LeadService } from '../../core/services/lead.service';
import { OpportunityService } from '../../core/services/opportunity.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { controlErrorText, controlInvalid, formatInr } from '../../shared/utils/format.util';

@Component({
  selector: 'app-lead-detail',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    ReactiveFormsModule,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    AlertBannerComponent,
  ],
  template: `
    <div class="mb-3 d-flex justify-content-between align-items-center">
      <a routerLink="/leads" class="text-decoration-none text-secondary" style="font-size: 0.85rem;">
        <i class="bi bi-arrow-left me-1"></i>Back to Leads
      </a>
    </div>

    <app-alert-banner
      [error]="error()"
      [success]="success()"
      (dismissed)="error.set(null); success.set(null)"
    ></app-alert-banner>

    @if (loading()) {
      <div class="atelier-card p-5 text-center text-secondary">
        <div class="spinner-border spinner-border-sm me-2"></div>Loading lead workspace...
      </div>
    } @else if (lead(); as l) {
      <!-- Lead Header Card -->
      <div class="atelier-card p-4 mb-4">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="mono-num text-muted" style="font-size: 0.82rem;">LEAD #{{ l.leadId }}</span>
              <app-status-badge [value]="l.status"></app-status-badge>
            </div>
            <h2 class="fw-bold mb-1">
              <a [routerLink]="['/companies', l.companyId]" class="text-dark text-decoration-none">
                {{ l.companyName }}
              </a>
            </h2>
            <div class="text-secondary" style="font-size: 0.88rem;">
              Contact: <strong class="text-dark">{{ l.contactName || 'Unassigned (Optional)' }}</strong> ·
              Source: <strong>{{ l.leadSource }}</strong> ·
              Owner: <strong>{{ l.assignedTo }}</strong> ·
              Created: <span class="mono-num">{{ l.createdDate | date:'dd MMM yyyy' }}</span>
            </div>
            @if (l.notes) {
              <p class="mt-2 mb-0 text-secondary" style="font-size: 0.88rem;">{{ l.notes }}</p>
            }
          </div>
        </div>

        <!-- Stage Switcher -->
        <div class="mt-3 pt-3 border-top d-flex flex-wrap align-items-center gap-2" style="border-color: var(--border-hairline) !important;">
          <span class="atelier-section-label me-2">Stage Progression:</span>
          @for (st of leadStatuses; track st) {
            <button
              type="button"
              class="btn btn-sm"
              [class.btn-ink]="l.status === st"
              [class.btn-hairline]="l.status !== st"
              [disabled]="l.status === st"
              (click)="changeStatus(st)"
            >
              {{ st }}
            </button>
          }
        </div>
      </div>

      <div class="row g-3">
        <!-- Activity Timeline -->
        <div class="col-12 col-lg-7">
          <div class="atelier-card overflow-hidden h-100">
            <div class="px-4 py-3 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
              <div>
                <div class="atelier-section-label">Interactions</div>
                <h5 class="mb-0 fw-semibold">Activity Timeline ({{ activities().length }})</h5>
              </div>
              <button type="button" class="btn btn-ink btn-sm" (click)="openActivityForm()">
                <i class="bi bi-plus-lg me-1"></i>Schedule Activity
              </button>
            </div>

            @if (activities().length === 0) {
              <div class="p-4 text-center text-secondary">No follow-up activities recorded for this lead.</div>
            } @else {
              <div class="divide-y">
                @for (act of activities(); track act.activityId) {
                  <div class="p-3 border-bottom" style="border-color: var(--border-hairline) !important;">
                    <div class="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <app-status-badge [value]="act.activityType"></app-status-badge>
                          <span class="fw-semibold">{{ act.subject }}</span>
                          @if (act.completed) {
                            <app-status-badge value="COMPLETED"></app-status-badge>
                          } @else if (act.overdue) {
                            <app-status-badge value="OVERDUE"></app-status-badge>
                          } @else {
                            <app-status-badge value="PENDING"></app-status-badge>
                          }
                        </div>
                        <div class="mono-num text-secondary" style="font-size: 0.78rem;">
                          Due: {{ act.dueDate | date:'dd MMM yyyy, HH:mm' }}
                          @if (act.completedDate) {
                            · Completed: {{ act.completedDate | date:'dd MMM yyyy, HH:mm' }}
                          }
                        </div>
                        @if (act.outcome) {
                          <div class="mt-1" style="font-size: 0.84rem;">
                            <span class="fw-semibold text-dark">Outcome:</span> {{ act.outcome }}
                          </div>
                        }
                        @if (act.notes) {
                          <div class="text-secondary mt-1" style="font-size: 0.82rem;">{{ act.notes }}</div>
                        }
                      </div>

                      <div class="d-flex gap-1 flex-shrink-0">
                        @if (!act.completed) {
                          <button type="button" class="btn btn-hairline btn-sm" (click)="openCompleteModal(act)">
                            Complete
                          </button>
                        }
                        <button type="button" class="btn-icon btn-icon-danger" (click)="deleteActivityTarget.set(act)" title="Delete activity">
                          <i class="bi bi-trash3"></i>
                        </button>
                      </div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <!-- Opportunities -->
        <div class="col-12 col-lg-5">
          <div class="atelier-card overflow-hidden h-100">
            <div class="px-4 py-3 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
              <div>
                <div class="atelier-section-label">Deal Conversion</div>
                <h5 class="mb-0 fw-semibold">Opportunities ({{ opportunities().length }})</h5>
              </div>
              <button
                type="button"
                class="btn btn-ink btn-sm"
                [disabled]="l.status !== 'QUALIFIED'"
                (click)="openOppForm()"
              >
                <i class="bi bi-plus-lg me-1"></i>Convert Deal
              </button>
            </div>

            @if (l.status !== 'QUALIFIED') {
              <div class="px-4 py-2 border-bottom" style="background: var(--chroma-amber-bg); color: var(--chroma-amber); font-size: 0.8rem; border-color: var(--chroma-amber-bd) !important;">
                <i class="bi bi-info-circle me-1"></i>Set lead status to <strong>QUALIFIED</strong> above to generate new opportunities.
              </div>
            }

            @if (opportunities().length === 0) {
              <div class="p-4 text-center text-secondary">No opportunities linked to this lead yet.</div>
            } @else {
              <div class="p-3 d-flex flex-column gap-2">
                @for (opp of opportunities(); track opp.opportunityId) {
                  <div class="p-3 rounded-3 border" style="border-color: var(--border-hairline) !important; background: var(--bg-rail);">
                    <div class="d-flex justify-content-between align-items-start gap-2">
                      <div>
                        <div class="fw-semibold">{{ opp.opportunityName }}</div>
                        <div class="mono-num fw-bold mt-1" style="font-size: 1.05rem;">{{ formatMoney(opp.estimatedValue) }}</div>
                      </div>
                      <app-status-badge [value]="opp.stage"></app-status-badge>
                    </div>
                    <div class="d-flex justify-content-between align-items-center mt-2 text-secondary" style="font-size: 0.78rem;">
                      <span class="mono-num">Close: {{ opp.expectedCloseDate | date:'dd MMM yyyy' }}</span>
                      <span class="mono-num">{{ opp.probability }}% prob.</span>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </div>
    }

    <!-- Schedule Activity Modal -->
    @if (activityFormOpen()) {
      <div class="atelier-modal-backdrop" (click)="activityFormOpen.set(false)">
        <div class="atelier-modal-panel" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
            <h5 class="mb-0 fw-bold">Schedule Follow-up Activity</h5>
            <button type="button" class="btn-icon" (click)="activityFormOpen.set(false)"><i class="bi bi-x-lg"></i></button>
          </div>
          <form [formGroup]="activityForm" (ngSubmit)="submitActivity()">
            <div class="p-4 row g-3">
              @if (modalError()) {
                <div class="col-12"><div class="alert alert-danger py-2 px-3 mb-0">{{ modalError() }}</div></div>
              }
              <div class="col-md-5">
                <label class="form-label">Activity Type *</label>
                <select class="form-select" formControlName="activityType">
                  @for (t of activityTypes; track t) { <option [value]="t">{{ t }}</option> }
                </select>
              </div>
              <div class="col-md-7">
                <label class="form-label">Due Date &amp; Time *</label>
                <input type="datetime-local" class="form-control" [class.is-invalid]="isCtrlInvalid(activityForm, 'dueDate')" formControlName="dueDate" />
              </div>
              <div class="col-12">
                <label class="form-label">Subject *</label>
                <input type="text" class="form-control" [class.is-invalid]="isCtrlInvalid(activityForm, 'subject')" formControlName="subject" />
                @if (ctrlErr(activityForm, 'subject', 'Subject'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-12">
                <label class="form-label">Notes</label>
                <textarea rows="2" class="form-control" formControlName="notes"></textarea>
              </div>
            </div>
            <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-rail); border-top: 1px solid var(--border-hairline);">
              <button type="button" class="btn btn-hairline" (click)="activityFormOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-ink" [disabled]="savingModal()">Save Activity</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Complete Activity Modal -->
    @if (completingActivity(); as act) {
      <div class="atelier-modal-backdrop" (click)="completingActivity.set(null)">
        <div class="atelier-modal-panel" style="max-width: 480px;" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
            <h5 class="mb-0 fw-bold">Complete Activity</h5>
            <button type="button" class="btn-icon" (click)="completingActivity.set(null)"><i class="bi bi-x-lg"></i></button>
          </div>
          <form [formGroup]="completeForm" (ngSubmit)="submitComplete(act.activityId)">
            <div class="p-4 row g-3">
              @if (modalError()) {
                <div class="col-12"><div class="alert alert-danger py-2 px-3 mb-0">{{ modalError() }}</div></div>
              }
              <div class="col-12">
                <div class="text-secondary" style="font-size: 0.85rem;">Subject: <strong class="text-dark">{{ act.subject }}</strong></div>
              </div>
              <div class="col-12">
                <label class="form-label">Outcome *</label>
                <input type="text" class="form-control" [class.is-invalid]="isCtrlInvalid(completeForm, 'outcome')" formControlName="outcome" placeholder="e.g. Demo approved, Budget confirmed" />
                @if (ctrlErr(completeForm, 'outcome', 'Outcome'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-12">
                <label class="form-label">Notes</label>
                <textarea rows="2" class="form-control" formControlName="notes"></textarea>
              </div>
            </div>
            <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-rail); border-top: 1px solid var(--border-hairline);">
              <button type="button" class="btn btn-hairline" (click)="completingActivity.set(null)">Cancel</button>
              <button type="submit" class="btn btn-ink" [disabled]="savingModal()">Mark Completed</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Convert to Opportunity Modal -->
    @if (oppFormOpen()) {
      <div class="atelier-modal-backdrop" (click)="oppFormOpen.set(false)">
        <div class="atelier-modal-panel" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
            <h5 class="mb-0 fw-bold">Create Opportunity</h5>
            <button type="button" class="btn-icon" (click)="oppFormOpen.set(false)"><i class="bi bi-x-lg"></i></button>
          </div>
          <form [formGroup]="oppForm" (ngSubmit)="submitOpportunity()">
            <div class="p-4 row g-3">
              @if (modalError()) {
                <div class="col-12"><div class="alert alert-danger py-2 px-3 mb-0">{{ modalError() }}</div></div>
              }
              <div class="col-12">
                <label class="form-label">Opportunity Name *</label>
                <input type="text" class="form-control" [class.is-invalid]="isCtrlInvalid(oppForm, 'opportunityName')" formControlName="opportunityName" />
                @if (ctrlErr(oppForm, 'opportunityName', 'Opportunity name'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-md-6">
                <label class="form-label">Estimated Value (INR) *</label>
                <input type="number" class="form-control" [class.is-invalid]="isCtrlInvalid(oppForm, 'estimatedValue')" formControlName="estimatedValue" />
                @if (ctrlErr(oppForm, 'estimatedValue', 'Estimated value'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-md-6">
                <label class="form-label">Expected Close Date *</label>
                <input type="date" class="form-control" [class.is-invalid]="isCtrlInvalid(oppForm, 'expectedCloseDate')" formControlName="expectedCloseDate" />
              </div>
              <div class="col-md-6">
                <label class="form-label">Stage</label>
                <select class="form-select" formControlName="stage">
                  @for (st of opportunityStages; track st) { <option [value]="st">{{ stageLabel(st) }}</option> }
                </select>
              </div>
              <div class="col-md-6">
                <label class="form-label">Probability (%)</label>
                <input type="number" class="form-control" [class.is-invalid]="isCtrlInvalid(oppForm, 'probability')" formControlName="probability" />
              </div>
            </div>
            <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-rail); border-top: 1px solid var(--border-hairline);">
              <button type="button" class="btn btn-hairline" (click)="oppFormOpen.set(false)">Cancel</button>
              <button type="submit" class="btn btn-ink" [disabled]="savingModal()">Create Opportunity</button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteActivityTarget()"
      title="Delete Activity"
      [message]="'Delete activity ' + (deleteActivityTarget()?.subject || '') + '?'"
      confirmLabel="Delete"
      [busy]="savingModal()"
      [errorMessage]="modalError()"
      (confirmed)="confirmDeleteActivity()"
      (cancelled)="deleteActivityTarget.set(null); modalError.set(null)"
    ></app-confirm-dialog>
  `,
})
export class LeadDetailComponent implements OnInit {
  @Input() id!: string;

  private readonly fb = inject(FormBuilder);
  private readonly leadService = inject(LeadService);
  private readonly activityService = inject(ActivityService);
  private readonly opportunityService = inject(OpportunityService);

  readonly lead = signal<Lead | null>(null);
  readonly activities = signal<Activity[]>([]);
  readonly opportunities = signal<Opportunity[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly leadStatuses = LEAD_STATUSES;
  readonly activityTypes = ACTIVITY_TYPES;
  readonly opportunityStages = OPPORTUNITY_STAGES;

  readonly activityFormOpen = signal(false);
  readonly completingActivity = signal<Activity | null>(null);
  readonly oppFormOpen = signal(false);
  readonly deleteActivityTarget = signal<Activity | null>(null);
  readonly savingModal = signal(false);
  readonly modalError = signal<string | null>(null);

  readonly activityForm = this.fb.nonNullable.group({
    activityType: ['FOLLOW_UP' as ActivityType, [Validators.required]],
    subject: ['', [Validators.required, Validators.maxLength(150)]],
    dueDate: ['', [Validators.required]],
    notes: [''],
  });

  readonly completeForm = this.fb.nonNullable.group({
    outcome: ['', [Validators.required, Validators.maxLength(150)]],
    notes: [''],
  });

  readonly oppForm = this.fb.nonNullable.group({
    opportunityName: ['', [Validators.required, Validators.maxLength(150)]],
    estimatedValue: [100000, [Validators.required, Validators.min(0)]],
    expectedCloseDate: ['', [Validators.required]],
    stage: ['DISCOVERY' as OpportunityStage, [Validators.required]],
    probability: [25, [Validators.required, Validators.min(0), Validators.max(100)]],
  });

  ngOnInit(): void {
    this.loadWorkspace();
  }

  loadWorkspace(): void {
    const leadId = Number(this.id);
    if (!leadId) return;
    this.loading.set(true);
    forkJoin({
      lead: this.leadService.getById(leadId),
      activities: this.activityService.getAll({ leadId }),
      opportunities: this.opportunityService.getAll({ leadId }),
    }).subscribe({
      next: ({ lead, activities, opportunities }) => {
        this.lead.set(lead);
        this.activities.set(activities);
        this.opportunities.set(opportunities);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err).message);
        this.loading.set(false);
      },
    });
  }

  changeStatus(status: LeadStatus): void {
    const l = this.lead();
    if (!l) return;
    this.leadService.updateStatus(l.leadId, status).subscribe({
      next: (updated) => {
        this.lead.set(updated);
        this.success.set(`Lead #${updated.leadId} moved to ${updated.status}.`);
      },
      error: (err) => this.error.set(parseApiError(err).message),
    });
  }

  openActivityForm(): void {
    this.modalError.set(null);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
    this.activityForm.reset({
      activityType: 'FOLLOW_UP',
      subject: '',
      dueDate: tomorrow,
      notes: '',
    });
    this.activityFormOpen.set(true);
  }

  submitActivity(): void {
    const l = this.lead();
    if (!l) return;
    if (this.activityForm.invalid) {
      this.activityForm.markAllAsTouched();
      return;
    }
    this.savingModal.set(true);
    this.modalError.set(null);
    const raw = this.activityForm.getRawValue();
    this.activityService
      .create({
        leadId: l.leadId,
        activityType: raw.activityType,
        subject: raw.subject,
        dueDate: raw.dueDate.length === 16 ? `${raw.dueDate}:00` : raw.dueDate,
        notes: raw.notes.trim() || null,
      })
      .subscribe({
        next: () => {
          this.savingModal.set(false);
          this.activityFormOpen.set(false);
          this.success.set('Follow-up activity scheduled.');
          this.loadWorkspace();
        },
        error: (err) => {
          this.savingModal.set(false);
          this.modalError.set(parseApiError(err).message);
        },
      });
  }

  openCompleteModal(act: Activity): void {
    this.modalError.set(null);
    this.completeForm.reset({ outcome: '', notes: act.notes ?? '' });
    this.completingActivity.set(act);
  }

  submitComplete(activityId: number): void {
    if (this.completeForm.invalid) {
      this.completeForm.markAllAsTouched();
      return;
    }
    this.savingModal.set(true);
    this.modalError.set(null);
    const raw = this.completeForm.getRawValue();
    this.activityService
      .markComplete(activityId, {
        outcome: raw.outcome,
        notes: raw.notes.trim() || null,
      })
      .subscribe({
        next: () => {
          this.savingModal.set(false);
          this.completingActivity.set(null);
          this.success.set('Activity marked completed.');
          this.loadWorkspace();
        },
        error: (err) => {
          this.savingModal.set(false);
          this.modalError.set(parseApiError(err).message);
        },
      });
  }

  confirmDeleteActivity(): void {
    const act = this.deleteActivityTarget();
    if (!act) return;
    this.savingModal.set(true);
    this.activityService.delete(act.activityId).subscribe({
      next: () => {
        this.savingModal.set(false);
        this.deleteActivityTarget.set(null);
        this.success.set('Activity deleted.');
        this.loadWorkspace();
      },
      error: (err) => {
        this.savingModal.set(false);
        this.modalError.set(parseApiError(err).message);
      },
    });
  }

  openOppForm(): void {
    this.modalError.set(null);
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    this.oppForm.reset({
      opportunityName: '',
      estimatedValue: 100000,
      expectedCloseDate: nextMonth,
      stage: 'DISCOVERY',
      probability: 25,
    });
    this.oppFormOpen.set(true);
  }

  submitOpportunity(): void {
    const l = this.lead();
    if (!l) return;
    if (this.oppForm.invalid) {
      this.oppForm.markAllAsTouched();
      return;
    }
    this.savingModal.set(true);
    this.modalError.set(null);
    const raw = this.oppForm.getRawValue();
    this.opportunityService
      .create({
        leadId: l.leadId,
        opportunityName: raw.opportunityName,
        estimatedValue: Number(raw.estimatedValue),
        expectedCloseDate: raw.expectedCloseDate,
        stage: raw.stage,
        probability: Number(raw.probability),
      })
      .subscribe({
        next: () => {
          this.savingModal.set(false);
          this.oppFormOpen.set(false);
          this.success.set('Opportunity created and added to pipeline.');
          this.loadWorkspace();
        },
        error: (err) => {
          this.savingModal.set(false);
          this.modalError.set(parseApiError(err).message);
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

  isCtrlInvalid(group: FormGroup, name: string): boolean {
    return controlInvalid(group.get(name));
  }

  ctrlErr(group: FormGroup, name: string, label: string): string | null {
    return controlErrorText(group.get(name), label);
  }
}
