import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Chart, registerables } from 'chart.js';
import { DashboardSummary, LEAD_STATUSES, OPPORTUNITY_STAGES } from '../../core/models/crm.models';
import { parseApiError } from '../../core/services/api-error.util';
import { DashboardService } from '../../core/services/dashboard.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { formatInr } from '../../shared/utils/format.util';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, StatusBadgeComponent, AlertBannerComponent],
  template: `
    <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
      <div>
        <h2 class="mb-1 fw-bold">Sales Overview</h2>
        <p class="mb-0 text-secondary" style="font-size: 0.88rem;">
          Lead conversion, follow-up workload, and company-level revenue analytics.
        </p>
      </div>
      <div class="d-flex gap-2">
        <div class="btn-group" role="group">
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-ink]="showGraphs()"
            [class.btn-hairline]="!showGraphs()"
            (click)="toggleGraphs(true)"
          >
            <i class="bi bi-bar-chart-line me-1"></i>Graphs
          </button>
          <button
            type="button"
            class="btn btn-sm"
            [class.btn-ink]="!showGraphs()"
            [class.btn-hairline]="showGraphs()"
            (click)="toggleGraphs(false)"
          >
            <i class="bi bi-list-ul me-1"></i>Summary
          </button>
        </div>
        <button type="button" class="btn btn-hairline" [disabled]="loading()" (click)="loadSummary()">
          <i class="bi bi-arrow-clockwise me-1"></i>Refresh
        </button>
      </div>
    </div>

    <app-alert-banner [error]="error()" (dismissed)="error.set(null)"></app-alert-banner>

    @if (loading() && !summary()) {
      <div class="atelier-card p-5 text-center text-secondary">
        <div class="spinner-border spinner-border-sm me-2"></div>Loading dashboard metrics...
      </div>
    } @else if (summary(); as s) {
      <!-- Interactive KPI Row -->
      <div class="row g-3 mb-4">
        <div class="col-12 col-sm-6 col-xl-3">
          <div class="atelier-card kpi-card-link p-3 h-100" routerLink="/leads">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="atelier-section-label">Total Leads</span>
              <i class="bi bi-arrow-up-right text-primary"></i>
            </div>
            <div class="mono-num fw-bold" style="font-size: 1.8rem;">{{ s.totalLeads }}</div>
            <div class="text-secondary mt-1" style="font-size: 0.8rem;">
              <a
                routerLink="/leads"
                [queryParams]="{ status: 'QUALIFIED' }"
                class="kpi-sublink fw-semibold text-dark"
                (click)="$event.stopPropagation()"
              >
                {{ s.leadCountsByStatus['QUALIFIED'] || 0 }} qualified
              </a>
              ·
              <a
                routerLink="/companies"
                class="kpi-sublink"
                (click)="$event.stopPropagation()"
              >
                {{ s.totalCompanies }} companies
              </a>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="atelier-card kpi-card-link p-3 h-100" routerLink="/opportunities">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="atelier-section-label">Open Pipeline</span>
              <i class="bi bi-arrow-up-right text-primary"></i>
            </div>
            <div class="mono-num fw-bold" style="font-size: 1.8rem;">{{ formatMoney(s.openPipelineValue) }}</div>
            <div class="text-secondary mt-1" style="font-size: 0.8rem;">
              Across <strong class="text-dark">{{ s.totalOpportunities }}</strong> opportunities
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="atelier-card kpi-card-link p-3 h-100" routerLink="/opportunities" [queryParams]="{ stage: 'CLOSED_WON' }">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="atelier-section-label">Confirmed Sales</span>
              <i class="bi bi-arrow-up-right text-success"></i>
            </div>
            <div class="mono-num fw-bold" style="font-size: 1.8rem;">{{ formatMoney(s.wonPipelineValue) }}</div>
            <div class="text-secondary mt-1" style="font-size: 0.8rem;">
              <strong class="text-dark">{{ s.opportunityCountsByStage['CLOSED_WON'] || 0 }}</strong> signed deal(s) ·
              <a
                routerLink="/contacts"
                class="kpi-sublink"
                (click)="$event.stopPropagation()"
              >
                {{ s.totalContacts }} contacts
              </a>
            </div>
          </div>
        </div>

        <div class="col-12 col-sm-6 col-xl-3">
          <div class="atelier-card kpi-card-link p-3 h-100" routerLink="/activities" [queryParams]="{ state: 'PENDING' }">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <span class="atelier-section-label">Pending Follow-ups</span>
              <i class="bi bi-arrow-up-right" [class.text-danger]="s.overdueActivities > 0" [class.text-secondary]="s.overdueActivities === 0"></i>
            </div>
            <div class="mono-num fw-bold" style="font-size: 1.8rem;">{{ s.pendingActivities }}</div>
            <div class="mt-1" style="font-size: 0.8rem;">
              @if (s.overdueActivities > 0) {
                <a
                  routerLink="/activities"
                  [queryParams]="{ state: 'OVERDUE' }"
                  class="fw-semibold text-danger text-decoration-none d-inline-flex align-items-center gap-1"
                  (click)="$event.stopPropagation()"
                >
                  <span>{{ s.overdueActivities }} overdue follow-up{{ s.overdueActivities > 1 ? 's' : '' }}</span>
                  <i class="bi bi-arrow-right"></i>
                </a>
              } @else {
                <span class="text-secondary">On schedule</span>
              }
            </div>
          </div>
        </div>
      </div>

      <!-- Interactive Analytics Graphs -->
      @if (showGraphs()) {
        <div class="row g-3 mb-4">
          <div class="col-12 col-xl-8">
            <div class="atelier-card p-4 h-100">
              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                  <h5 class="mb-0 fw-semibold">Company Performance (Mixed View)</h5>
                  <div class="text-secondary" style="font-size: 0.8rem;">
                    Bars show Open Pipeline &amp; Confirmed Sales (INR) · Lines track Leads &amp; Follow-up Activities per company.
                  </div>
                </div>
              </div>
              <div style="position: relative; height: 320px;">
                <canvas #companyMixedCanvas></canvas>
              </div>
            </div>
          </div>

          <div class="col-12 col-xl-4">
            <div class="atelier-card p-4 h-100">
              <div class="mb-3">
                <h5 class="mb-0 fw-semibold">Pipeline Value by Stage</h5>
                <div class="text-secondary" style="font-size: 0.8rem;">
                  Total opportunity value across each sales stage.
                </div>
              </div>
              <div style="position: relative; height: 320px;">
                <canvas #stageChartCanvas></canvas>
              </div>
            </div>
          </div>
        </div>
      } @else {
        <!-- Compact Summary Breakdown View -->
        <div class="row g-3 mb-4">
          <div class="col-12 col-lg-5">
            <div class="atelier-card p-4 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="mb-0 fw-semibold">Leads by Status</h5>
                <a routerLink="/leads" class="btn btn-hairline btn-sm">View All</a>
              </div>
              <div class="d-flex flex-column gap-2">
                @for (st of leadStatuses; track st) {
                  <a
                    routerLink="/leads"
                    [queryParams]="{ status: st }"
                    class="d-flex align-items-center justify-content-between px-3 py-2 rounded-2 text-decoration-none border"
                    style="border-color: var(--border-hairline) !important; background: var(--bg-canvas);"
                  >
                    <app-status-badge [value]="st"></app-status-badge>
                    <span class="mono-num fw-semibold text-dark">{{ s.leadCountsByStatus[st] || 0 }}</span>
                  </a>
                }
              </div>
            </div>
          </div>

          <div class="col-12 col-lg-7">
            <div class="atelier-card p-4 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="mb-0 fw-semibold">Opportunities by Stage</h5>
                <a routerLink="/opportunities" class="btn btn-hairline btn-sm">Pipeline Board</a>
              </div>
              <div class="d-flex flex-column gap-3">
                @for (stage of opportunityStages; track stage) {
                  <div>
                    <div class="d-flex justify-content-between align-items-center mb-1">
                      <div class="d-flex align-items-center gap-2">
                        <app-status-badge [value]="stage"></app-status-badge>
                        <span class="text-secondary" style="font-size: 0.8rem;">
                          {{ s.opportunityCountsByStage[stage] || 0 }} deal(s)
                        </span>
                      </div>
                      <span class="mono-num fw-semibold">{{ formatMoney(s.pipelineValueByStage[stage] || 0) }}</span>
                    </div>
                    <div class="rounded-pill overflow-hidden" style="height: 7px; background: var(--bg-subtle);">
                      <div
                        class="h-100 rounded-pill"
                        [style.width.%]="stageValuePercent(s, stage)"
                        style="background: var(--brand-primary);"
                      ></div>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Upcoming & Overdue Activities -->
      <div class="atelier-card overflow-hidden">
        <div class="px-4 py-3 d-flex justify-content-between align-items-center border-bottom" style="border-color: var(--border-hairline) !important;">
          <h5 class="mb-0 fw-semibold">Upcoming &amp; Overdue Follow-ups</h5>
          <a routerLink="/activities" class="btn btn-hairline btn-sm">Manage Activities</a>
        </div>

        @if (s.upcomingAndOverdueActivities.length === 0) {
          <div class="p-4 text-center text-secondary">All scheduled follow-ups are completed.</div>
        } @else {
          <div class="table-responsive">
            <table class="table atelier-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Subject</th>
                  <th>Company</th>
                  <th>Owner</th>
                  <th>Due Date</th>
                  <th>State</th>
                  <th class="text-end">Lead</th>
                </tr>
              </thead>
              <tbody>
                @for (act of s.upcomingAndOverdueActivities; track act.activityId) {
                  <tr>
                    <td><app-status-badge [value]="act.activityType"></app-status-badge></td>
                    <td class="fw-medium">{{ act.subject }}</td>
                    <td>{{ act.companyName }}</td>
                    <td class="text-secondary">{{ act.assignedTo }}</td>
                    <td class="mono-num" style="font-size: 0.82rem;">{{ act.dueDate | date:'dd MMM yyyy, HH:mm' }}</td>
                    <td>
                      <app-status-badge [value]="act.overdue ? 'OVERDUE' : 'PENDING'"></app-status-badge>
                    </td>
                    <td class="text-end">
                      <a [routerLink]="['/leads', act.leadId]" class="btn btn-hairline btn-sm">
                        Open Lead #{{ act.leadId }}
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    }
  `,
})
export class DashboardComponent implements OnInit, OnDestroy {
  private readonly dashboardService = inject(DashboardService);

  @ViewChild('companyMixedCanvas') companyMixedCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('stageChartCanvas') stageChartCanvas?: ElementRef<HTMLCanvasElement>;

  private companyChart: Chart | null = null;
  private stageChart: Chart | null = null;

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly showGraphs = signal(true);

  readonly leadStatuses = LEAD_STATUSES;
  readonly opportunityStages = OPPORTUNITY_STAGES;

  ngOnInit(): void {
    this.loadSummary();
  }

  ngOnDestroy(): void {
    this.destroyCharts();
  }

  loadSummary(): void {
    this.loading.set(true);
    this.error.set(null);
    this.dashboardService.getSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.loading.set(false);
        if (this.showGraphs()) {
          setTimeout(() => this.renderCharts(data), 0);
        }
      },
      error: (err) => {
        this.error.set(parseApiError(err).message);
        this.loading.set(false);
      },
    });
  }

  toggleGraphs(enabled: boolean): void {
    this.showGraphs.set(enabled);
    const data = this.summary();
    if (enabled && data) {
      setTimeout(() => this.renderCharts(data), 0);
    } else {
      this.destroyCharts();
    }
  }

  private renderCharts(s: DashboardSummary): void {
    this.destroyCharts();

    if (this.companyMixedCanvas?.nativeElement) {
      const companies = s.companyAnalytics || [];
      const labels = companies.map((c) => c.companyName);
      this.companyChart = new Chart(this.companyMixedCanvas.nativeElement, {
        data: {
          labels,
          datasets: [
            {
              type: 'bar',
              label: 'Open Pipeline (INR)',
              data: companies.map((c) => Number(c.openPipelineValue || 0)),
              backgroundColor: 'rgba(37, 99, 235, 0.82)',
              borderRadius: 4,
              yAxisID: 'yValue',
              order: 2,
            },
            {
              type: 'bar',
              label: 'Confirmed Sales (INR)',
              data: companies.map((c) => Number(c.wonPipelineValue || 0)),
              backgroundColor: 'rgba(16, 185, 129, 0.82)',
              borderRadius: 4,
              yAxisID: 'yValue',
              order: 2,
            },
            {
              type: 'line',
              label: 'Leads',
              data: companies.map((c) => c.leadCount),
              borderColor: '#d97706',
              backgroundColor: '#d97706',
              borderWidth: 2.5,
              tension: 0.3,
              pointRadius: 4,
              yAxisID: 'yCount',
              order: 1,
            },
            {
              type: 'line',
              label: 'Activities',
              data: companies.map((c) => c.activityCount),
              borderColor: '#475569',
              backgroundColor: '#475569',
              borderWidth: 2,
              borderDash: [5, 4],
              tension: 0.3,
              pointRadius: 4,
              yAxisID: 'yCount',
              order: 1,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 8 } },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { size: 11 } },
            },
            yValue: {
              type: 'linear',
              position: 'left',
              beginAtZero: true,
              title: { display: true, text: 'Pipeline Value (INR)', font: { size: 11 } },
              ticks: {
                callback: (v) => '₹' + Number(v).toLocaleString('en-IN'),
              },
            },
            yCount: {
              type: 'linear',
              position: 'right',
              beginAtZero: true,
              grid: { drawOnChartArea: false },
              title: { display: true, text: 'Leads / Activities', font: { size: 11 } },
              ticks: { stepSize: 1, precision: 0 },
            },
          },
        },
      });
    }

    if (this.stageChartCanvas?.nativeElement) {
      const stageDisplayMap: Record<string, string> = {
        DISCOVERY: 'Discovery',
        PROPOSAL: 'Proposal',
        NEGOTIATION: 'Negotiation',
        CLOSED_WON: 'Confirmed',
        CLOSED_LOST: 'Declined',
      };
      const stageLabels = this.opportunityStages.map((st) => stageDisplayMap[st] || st);
      const stageValues = this.opportunityStages.map((st) => Number(s.pipelineValueByStage[st] || 0));
      this.stageChart = new Chart(this.stageChartCanvas.nativeElement, {
        type: 'bar',
        data: {
          labels: stageLabels,
          datasets: [
            {
              label: 'Deal Value (INR)',
              data: stageValues,
              backgroundColor: ['#3b82f6', '#6366f1', '#d97706', '#10b981', '#ef4444'],
              borderRadius: 5,
            },
          ],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: {
              beginAtZero: true,
              ticks: { callback: (v) => '₹' + Number(v).toLocaleString('en-IN') },
            },
            y: { grid: { display: false } },
          },
        },
      });
    }
  }

  private destroyCharts(): void {
    this.companyChart?.destroy();
    this.companyChart = null;
    this.stageChart?.destroy();
    this.stageChart = null;
  }

  formatMoney(val: number): string {
    return formatInr(val);
  }

  stageValuePercent(s: DashboardSummary, stage: string): number {
    const values = Object.values(s.pipelineValueByStage || {});
    const max = Math.max(...values, 1);
    return ((s.pipelineValueByStage[stage] || 0) / max) * 100;
  }
}
