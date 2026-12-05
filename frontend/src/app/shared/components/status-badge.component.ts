import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  template: `
    @if (isActivityType) {
      <span class="d-inline-flex align-items-center gap-1 text-secondary fw-medium text-nowrap" style="font-size: 0.82rem;">
        <i class="bi" [class]="activityIcon"></i>
        <span>{{ label }}</span>
      </span>
    } @else {
      <span class="chroma-pill" [class]="toneClass">{{ label }}</span>
    }
  `,
})
export class StatusBadgeComponent {
  @Input({ required: true }) value = '';

  get isActivityType(): boolean {
    return ['CALL', 'MEETING', 'EMAIL', 'FOLLOW_UP', 'DEMO'].includes(this.value);
  }

  get activityIcon(): string {
    switch (this.value) {
      case 'CALL': return 'bi-telephone text-primary';
      case 'MEETING': return 'bi-people text-secondary';
      case 'EMAIL': return 'bi-envelope text-secondary';
      case 'DEMO': return 'bi-display text-primary';
      case 'FOLLOW_UP':
      default:
        return 'bi-arrow-repeat text-secondary';
    }
  }

  get label(): string {
    const map: Record<string, string> = {
      ACTIVE: 'Active',
      INACTIVE: 'Inactive',
      NEW: 'New',
      CONTACTED: 'Contacted',
      QUALIFIED: 'Qualified',
      UNQUALIFIED: 'Unqualified',
      ARCHIVED: 'Archived',
      CALL: 'Call',
      MEETING: 'Meeting',
      EMAIL: 'Email',
      FOLLOW_UP: 'Follow-up',
      DEMO: 'Demo',
      COMPLETED: 'Completed',
      OVERDUE: 'Overdue',
      PENDING: 'Pending',
      DISCOVERY: 'Discovery',
      PROPOSAL: 'Proposal',
      NEGOTIATION: 'Negotiation',
      CLOSED_WON: 'Confirmed',
      CLOSED_LOST: 'Declined',
    };
    return map[this.value] || (this.value || '').replace(/_/g, ' ');
  }

  get toneClass(): string {
    switch (this.value) {
      case 'NEW':
      case 'DISCOVERY':
      case 'PROPOSAL':
        return 'chroma-cobalt';
      case 'CONTACTED':
      case 'NEGOTIATION':
      case 'PENDING':
        return 'chroma-amber';
      case 'ACTIVE':
      case 'QUALIFIED':
      case 'CLOSED_WON':
      case 'COMPLETED':
        return 'chroma-emerald';
      case 'UNQUALIFIED':
      case 'CLOSED_LOST':
      case 'OVERDUE':
      case 'INACTIVE':
        return 'chroma-crimson';
      case 'ARCHIVED':
      default:
        return 'chroma-slate';
    }
  }
}
