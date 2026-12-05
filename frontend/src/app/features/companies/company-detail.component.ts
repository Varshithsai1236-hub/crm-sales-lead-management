import { DatePipe } from '@angular/common';
import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Company, CompanyStatus, Contact, Lead } from '../../core/models/crm.models';
import { parseApiError } from '../../core/services/api-error.util';
import { CompanyService } from '../../core/services/company.service';
import { ContactService } from '../../core/services/contact.service';
import { LeadService } from '../../core/services/lead.service';
import { AlertBannerComponent } from '../../shared/components/alert-banner.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';

@Component({
  selector: 'app-company-detail',
  standalone: true,
  imports: [RouterLink, DatePipe, StatusBadgeComponent, AlertBannerComponent],
  template: `
    <div class="mb-3">
      <a routerLink="/companies" class="text-decoration-none text-secondary" style="font-size: 0.85rem;">
        <i class="bi bi-arrow-left me-1"></i>Back to Companies
      </a>
    </div>

    <app-alert-banner
      [error]="error()"
      [success]="success()"
      (dismissed)="error.set(null); success.set(null)"
    ></app-alert-banner>

    @if (loading()) {
      <div class="atelier-card p-5 text-center text-secondary">
        <div class="spinner-border spinner-border-sm me-2"></div>Loading company profile...
      </div>
    } @else if (company(); as c) {
      <div class="atelier-card p-4 mb-4">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div>
            <div class="d-flex align-items-center gap-2 mb-1">
              <span class="mono-num text-muted" style="font-size: 0.82rem;">COMPANY #{{ c.companyId }}</span>
              <app-status-badge [value]="c.status"></app-status-badge>
            </div>
            <h2 class="fw-bold mb-1">{{ c.companyName }}</h2>
            <div class="text-secondary" style="font-size: 0.9rem;">
              {{ c.industry }} · {{ c.city }} · <span class="mono-num">{{ c.phone }}</span>
            </div>
            @if (c.website) {
              <div class="mt-1">
                <a [href]="c.website" target="_blank" rel="noopener" style="font-size: 0.84rem;">
                  {{ c.website }} <i class="bi bi-box-arrow-up-right ms-1"></i>
                </a>
              </div>
            }
          </div>

          <button type="button" class="btn btn-hairline" (click)="toggleStatus(c)">
            {{ c.status === 'ACTIVE' ? 'Deactivate Company' : 'Activate Company' }}
          </button>
        </div>
      </div>

      <div class="row g-3">
        <!-- Contacts -->
        <div class="col-12 col-lg-6">
          <div class="atelier-card overflow-hidden h-100">
            <div class="px-4 py-3 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
              <div>
                <div class="atelier-section-label">People</div>
                <h5 class="mb-0 fw-semibold">Contacts ({{ contacts().length }})</h5>
              </div>
              <a routerLink="/contacts" class="btn btn-hairline btn-sm">Directory</a>
            </div>
            @if (contacts().length === 0) {
              <div class="p-4 text-secondary text-center">No contacts registered for this company.</div>
            } @else {
              <div class="table-responsive">
                <table class="table atelier-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Designation</th>
                      <th>Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (ct of contacts(); track ct.contactId) {
                      <tr>
                        <td class="fw-medium">{{ ct.fullName }}</td>
                        <td class="text-secondary">{{ ct.designation || '—' }}</td>
                        <td class="mono-num" style="font-size: 0.8rem;">{{ ct.email }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>

        <!-- Leads -->
        <div class="col-12 col-lg-6">
          <div class="atelier-card overflow-hidden h-100">
            <div class="px-4 py-3 border-bottom d-flex justify-content-between align-items-center" style="border-color: var(--border-hairline) !important;">
              <div>
                <div class="atelier-section-label">Pipeline</div>
                <h5 class="mb-0 fw-semibold">Leads ({{ leads().length }})</h5>
              </div>
              <a routerLink="/leads" class="btn btn-hairline btn-sm">All Leads</a>
            </div>
            @if (leads().length === 0) {
              <div class="p-4 text-secondary text-center">No leads linked to this company yet.</div>
            } @else {
              <div class="table-responsive">
                <table class="table atelier-table">
                  <thead>
                    <tr>
                      <th>Lead</th>
                      <th>Owner</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (l of leads(); track l.leadId) {
                      <tr>
                        <td>
                          <a [routerLink]="['/leads', l.leadId]" class="fw-semibold text-dark text-decoration-none">
                            #{{ l.leadId }} · {{ l.leadSource }}
                          </a>
                        </td>
                        <td class="text-secondary">{{ l.assignedTo }}</td>
                        <td><app-status-badge [value]="l.status"></app-status-badge></td>
                        <td class="mono-num" style="font-size: 0.8rem;">{{ l.createdDate | date:'dd MMM yyyy' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>
      </div>
    }
  `,
})
export class CompanyDetailComponent implements OnInit {
  @Input() id!: string;

  private readonly companyService = inject(CompanyService);
  private readonly contactService = inject(ContactService);
  private readonly leadService = inject(LeadService);

  readonly company = signal<Company | null>(null);
  readonly contacts = signal<Contact[]>([]);
  readonly leads = signal<Lead[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);

  ngOnInit(): void {
    const companyId = Number(this.id);
    if (!companyId) return;
    this.loading.set(true);
    forkJoin({
      company: this.companyService.getById(companyId),
      contacts: this.contactService.getAll('', companyId),
      leads: this.leadService.getAll({ companyId }),
    }).subscribe({
      next: ({ company, contacts, leads }) => {
        this.company.set(company);
        this.contacts.set(contacts);
        this.leads.set(leads);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(parseApiError(err).message);
        this.loading.set(false);
      },
    });
  }

  toggleStatus(c: Company): void {
    const next: CompanyStatus = c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    this.companyService.updateStatus(c.companyId, next).subscribe({
      next: (updated) => {
        this.company.set(updated);
        this.success.set(`Company status updated to ${updated.status}.`);
      },
      error: (err) => this.error.set(parseApiError(err).message),
    });
  }
}
