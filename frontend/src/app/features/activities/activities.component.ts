import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ACTIVITY_TYPES, Activity, ActivityType, Lead } from '../../core/models/crm.models';
import { ActivityService } from '../../core/services/activity.service';
import { parseApiError } from '../../core/services/api-error.util';
import { LeadService } from '../../core/services/lead.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { controlErrorText, controlInvalid } from '../../shared/utils/format.util';

@Component({
  selector: 'app-activities',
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
        <h2 class="mb-1 fw-bold">Activities &amp; Follow-ups</h2>
        <p class="mb-0 text-secondary" style="font-size: 0.88rem;">
          Scheduled calls, demos, meetings, and overdue follow-up tasks.
        </p>
      </div>
      <button type="button" class="btn btn-ink" (click)="openCreate()">
        <i class="bi bi-plus-lg me-1"></i>Schedule Activity
      </button>
    </div>

    <app-alert-banner
      [error]="error()"
      [success]="success()"
      (dismissed)="error.set(null); success.set(null)"
    ></app-alert-banner>

    <div class="atelier-card p-3 mb-3">
      <div class="row g-2 align-items-center">
        <div class="col-12 col-md-5">
          <div class="input-group">
            <span class="input-group-text bg-white border-end-0" style="border-color: var(--border-hairline);">
              <i class="bi bi-search text-muted"></i>
            </span>
            <input
              type="text"
              class="form-control border-start-0"
              placeholder="Search by subject, company, or owner..."
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event); loadActivities()"
            />
          </div>
        </div>
        <div class="col-6 col-md-3">
          <select
            class="form-select"
            [ngModel]="typeFilter()"
            (ngModelChange)="typeFilter.set($event); loadActivities()"
          >
            <option value="">All Types</option>
            @for (t of activityTypes; track t) {
              <option [value]="t">{{ t }}</option>
            }
          </select>
        </div>
        <div class="col-6 col-md-2">
          <select
            class="form-select"
            [ngModel]="completionFilter()"
            (ngModelChange)="completionFilter.set($event); loadActivities()"
          >
            <option value="ALL">All States</option>
            <option value="PENDING">Pending</option>
            <option value="OVERDUE">Overdue Only</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
        <div class="col-12 col-md-2 text-md-end">
          <span class="text-secondary" style="font-size: 0.84rem;">
            <span class="mono-num fw-semibold text-dark">{{ visibleActivities().length }}</span> item(s)
          </span>
        </div>
      </div>
    </div>

    <div class="atelier-card overflow-hidden">
      @if (loading()) {
        <div class="p-4 text-center text-secondary">
          <div class="spinner-border spinner-border-sm me-2"></div>Loading activities...
        </div>
      } @else if (visibleActivities().length === 0) {
        <div class="p-5 text-center text-secondary">No activities match your filters.</div>
      } @else {
        <div class="table-responsive">
          <table class="table atelier-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Subject</th>
                <th>Lead / Company</th>
                <th>Due Date</th>
                <th>State</th>
                <th>Outcome</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (a of visibleActivities(); track a.activityId) {
                <tr>
                  <td><app-status-badge [value]="a.activityType"></app-status-badge></td>
                  <td>
                    <div class="fw-semibold">{{ a.subject }}</div>
                    @if (a.notes) {
                      <div class="text-secondary text-truncate" style="max-width: 260px; font-size: 0.78rem;">{{ a.notes }}</div>
                    }
                  </td>
                  <td>
                    <a [routerLink]="['/leads', a.leadId]" class="text-dark fw-medium text-decoration-none">
                      #{{ a.leadId }} · {{ a.companyName }}
                    </a>
                    <div class="text-muted" style="font-size: 0.76rem;">{{ a.assignedTo }}</div>
                  </td>
                  <td class="mono-num" style="font-size: 0.8rem;">{{ a.dueDate | date:'dd MMM yyyy, HH:mm' }}</td>
                  <td>
                    @if (a.completed) {
                      <app-status-badge value="COMPLETED"></app-status-badge>
                    } @else if (a.overdue) {
                      <app-status-badge value="OVERDUE"></app-status-badge>
                    } @else {
                      <app-status-badge value="PENDING"></app-status-badge>
                    }
                  </td>
                  <td class="text-secondary" style="font-size: 0.84rem;">{{ a.outcome || '—' }}</td>
                  <td class="text-end">
                    <div class="d-inline-flex gap-1">
                      @if (!a.completed) {
                        <button type="button" class="btn btn-hairline btn-sm" (click)="openComplete(a)">
                          Complete
                        </button>
                      }
                      <button type="button" class="btn-icon" title="Edit activity" (click)="openEdit(a)">
                        <i class="bi bi-pencil"></i>
                      </button>
                      <button type="button" class="btn-icon btn-icon-danger" title="Delete activity" (click)="askDelete(a)">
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

    <!-- Create / Edit Activity Modal -->
    @if (formOpen()) {
      <div class="atelier-modal-backdrop" (click)="closeForm()">
        <div class="atelier-modal-panel" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
            <h5 class="mb-0 fw-bold">{{ editingId() ? 'Edit Activity' : 'Schedule Follow-up Activity' }}</h5>
            <button type="button" class="btn-icon" (click)="closeForm()"><i class="bi bi-x-lg"></i></button>
          </div>
          <form [formGroup]="form" (ngSubmit)="submitForm()">
            <div class="p-4 row g-3">
              @if (formError()) {
                <div class="col-12"><div class="alert alert-danger py-2 px-3 mb-0">{{ formError() }}</div></div>
              }
              <div class="col-12">
                <label class="form-label">Lead *</label>
                <select class="form-select" [class.is-invalid]="isInvalid('leadId')" formControlName="leadId">
                  <option [ngValue]="0" disabled>Select lead...</option>
                  @for (l of leads(); track l.leadId) {
                    <option [ngValue]="l.leadId">#{{ l.leadId }} — {{ l.companyName }} ({{ l.status }})</option>
                  }
                </select>
              </div>
              <div class="col-md-5">
                <label class="form-label">Activity Type *</label>
                <select class="form-select" formControlName="activityType">
                  @for (t of activityTypes; track t) { <option [value]="t">{{ t }}</option> }
                </select>
              </div>
              <div class="col-md-7">
                <label class="form-label">Due Date &amp; Time *</label>
                <input type="datetime-local" class="form-control" [class.is-invalid]="isInvalid('dueDate')" formControlName="dueDate" />
              </div>
              <div class="col-12">
                <label class="form-label">Subject *</label>
                <input type="text" class="form-control" [class.is-invalid]="isInvalid('subject')" formControlName="subject" />
                @if (errMsg('subject', 'Subject'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-12">
                <label class="form-label">Notes</label>
                <textarea rows="2" class="form-control" formControlName="notes"></textarea>
              </div>
            </div>
            <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-rail); border-top: 1px solid var(--border-hairline);">
              <button type="button" class="btn btn-hairline" (click)="closeForm()">Cancel</button>
              <button type="submit" class="btn btn-ink" [disabled]="saving()">Save Activity</button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- Complete Modal -->
    @if (completingTarget(); as act) {
      <div class="atelier-modal-backdrop" (click)="completingTarget.set(null)">
        <div class="atelier-modal-panel" style="max-width: 480px;" (click)="$event.stopPropagation()">
          <div class="p-4 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
            <h5 class="mb-0 fw-bold">Complete Follow-up</h5>
            <button type="button" class="btn-icon" (click)="completingTarget.set(null)"><i class="bi bi-x-lg"></i></button>
          </div>
          <form [formGroup]="completeForm" (ngSubmit)="submitComplete(act.activityId)">
            <div class="p-4 row g-3">
              @if (formError()) {
                <div class="col-12"><div class="alert alert-danger py-2 px-3 mb-0">{{ formError() }}</div></div>
              }
              <div class="col-12">
                <label class="form-label">Outcome *</label>
                <input type="text" class="form-control" [class.is-invalid]="controlInvalid(completeForm.get('outcome'))" formControlName="outcome" placeholder="e.g. Sent proposal, Meeting scheduled" />
                @if (controlErrorText(completeForm.get('outcome'), 'Outcome'); as msg) {
                  <div class="invalid-feedback d-block">{{ msg }}</div>
                }
              </div>
              <div class="col-12">
                <label class="form-label">Notes</label>
                <textarea rows="2" class="form-control" formControlName="notes"></textarea>
              </div>
            </div>
            <div class="px-4 py-3 d-flex justify-content-end gap-2" style="background: var(--bg-rail); border-top: 1px solid var(--border-hairline);">
              <button type="button" class="btn btn-hairline" (click)="completingTarget.set(null)">Cancel</button>
              <button type="submit" class="btn btn-ink" [disabled]="saving()">Mark Completed</button>
            </div>
          </form>
        </div>
      </div>
    }

    <app-confirm-dialog
      [open]="!!deleteTarget()"
      title="Delete Activity"
      [message]="'Delete activity ' + (deleteTarget()?.subject || '') + '?'"
      confirmLabel="Delete Activity"
      [busy]="deleting()"
      [errorMessage]="deleteError()"
      (confirmed)="confirmDelete()"
      (cancelled)="deleteTarget.set(null); deleteError.set(null)"
    ></app-confirm-dialog>
  `,
})
export class ActivitiesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly activityService = inject(ActivityService);
  private readonly leadService = inject(LeadService);

  readonly activities = signal<Activity[]>([]);
  readonly leads = signal<Lead[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  readonly searchQuery = signal('');
  readonly typeFilter = signal<ActivityType | ''>('');
  readonly completionFilter = signal<'ALL' | 'PENDING' | 'OVERDUE' | 'COMPLETED'>('ALL');
  readonly visibleActivities = computed(() => {
    const rows = this.activities();
    return this.completionFilter() === 'OVERDUE' ? rows.filter((a) => a.overdue) : rows;
  });
  readonly activityTypes = ACTIVITY_TYPES;

  readonly formOpen = signal(false);
  readonly editingId = signal<number | null>(null);
  readonly completingTarget = signal<Activity | null>(null);
  readonly formError = signal<string | null>(null);
  readonly serverFieldErrors = signal<Record<string, string>>({});

  readonly deleteTarget = signal<Activity | null>(null);
  readonly deleteError = signal<string | null>(null);

  readonly controlInvalid = controlInvalid;
  readonly controlErrorText = controlErrorText;

  readonly form = this.fb.nonNullable.group({
    leadId: [0, [Validators.required, Validators.min(1)]],
    activityType: ['FOLLOW_UP' as ActivityType, [Validators.required]],
    subject: ['', [Validators.required, Validators.maxLength(150)]],
    dueDate: ['', [Validators.required]],
    notes: [''],
  });

  readonly completeForm = this.fb.nonNullable.group({
    outcome: ['', [Validators.required, Validators.maxLength(150)]],
    notes: [''],
  });

  ngOnInit(): void {
    this.route.queryParamMap.subscribe((qp) => {
      const state = qp.get('state');
      if (state === 'PENDING' || state === 'OVERDUE' || state === 'COMPLETED' || state === 'ALL') {
        this.completionFilter.set(state);
      }
      this.loadActivities();
    });
    this.leadService.getAll().subscribe({
      next: (rows) => this.leads.set(rows),
      error: (err) => this.error.set(parseApiError(err).message),
    });
  }

  loadActivities(): void {
    this.loading.set(true);
    const comp = this.completionFilter();
    const completed = comp === 'ALL' ? null : comp === 'COMPLETED';
    this.activityService
      .getAll({
        q: this.searchQuery(),
        activityType: this.typeFilter(),
        completed,
      })
      .subscribe({
        next: (rows) => {
          this.activities.set(rows);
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
    const activeLead = this.leads().find((l) => l.status !== 'ARCHIVED');
    this.form.reset({
      leadId: activeLead ? activeLead.leadId : 0,
      activityType: 'FOLLOW_UP',
      subject: '',
      dueDate: new Date(Date.now() + 86400000).toISOString().slice(0, 16),
      notes: '',
    });
    this.formOpen.set(true);
  }

  openEdit(a: Activity): void {
    this.editingId.set(a.activityId);
    this.formError.set(null);
    this.serverFieldErrors.set({});
    this.form.reset({
      leadId: a.leadId,
      activityType: a.activityType,
      subject: a.subject,
      dueDate: a.dueDate.slice(0, 16),
      notes: a.notes ?? '',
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

    const raw = this.form.getRawValue();
    const payload = {
      leadId: raw.leadId,
      activityType: raw.activityType,
      subject: raw.subject,
      dueDate: raw.dueDate.length === 16 ? `${raw.dueDate}:00` : raw.dueDate,
      notes: raw.notes.trim() || null,
    };

    const id = this.editingId();
    const req$ = id ? this.activityService.update(id, payload) : this.activityService.create(payload);
    req$.subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.success.set(id ? 'Activity updated.' : 'Activity scheduled.');
        this.loadActivities();
      },
      error: (err) => {
        const parsed = parseApiError(err);
        this.formError.set(parsed.message);
        this.serverFieldErrors.set(parsed.fieldErrors);
        this.saving.set(false);
      },
    });
  }

  openComplete(a: Activity): void {
    this.formError.set(null);
    this.completeForm.reset({ outcome: '', notes: a.notes ?? '' });
    this.completingTarget.set(a);
  }

  submitComplete(id: number): void {
    if (this.completeForm.invalid) {
      this.completeForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    const raw = this.completeForm.getRawValue();
    this.activityService
      .markComplete(id, { outcome: raw.outcome, notes: raw.notes.trim() || null })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.completingTarget.set(null);
          this.success.set('Activity marked as completed.');
          this.loadActivities();
        },
        error: (err) => {
          this.saving.set(false);
          this.formError.set(parseApiError(err).message);
        },
      });
  }

  askDelete(a: Activity): void {
    this.deleteError.set(null);
    this.deleteTarget.set(a);
  }

  confirmDelete(): void {
    const target = this.deleteTarget();
    if (!target) return;
    this.deleting.set(true);
    this.activityService.delete(target.activityId).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteTarget.set(null);
        this.success.set('Activity deleted.');
        this.loadActivities();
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
