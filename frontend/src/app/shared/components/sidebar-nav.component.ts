import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

interface NavItem {
  label: string;
  route: string;
  icon: string;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

@Component({
  selector: 'app-sidebar-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <aside class="rail d-flex flex-column h-100">
      <div class="px-3 py-3 border-bottom d-flex align-items-center justify-content-between" style="border-color: var(--border-hairline) !important;">
        <a routerLink="/dashboard" class="text-decoration-none d-flex align-items-center gap-2" (click)="navigated.emit()">
          <span class="brand-mark d-inline-flex align-items-center justify-content-center" aria-hidden="true">
            <i class="bi bi-layers-half text-white" style="font-size: 0.9rem;"></i>
          </span>
          <div>
            <div class="fw-bold text-dark" style="font-size: 0.95rem; line-height: 1.15;">SalesDesk</div>
            <div style="font-size: 0.7rem; color: var(--ink-muted);">Customer Operations</div>
          </div>
        </a>
        @if (showClose) {
          <button type="button" class="btn-icon d-lg-none" (click)="navigated.emit()" aria-label="Close navigation">
            <i class="bi bi-x-lg"></i>
          </button>
        }
      </div>

      <nav class="p-3 d-flex flex-column gap-3 flex-grow-1">
        @for (group of groups; track group.heading) {
          <div>
            <div class="px-2 mb-1" style="font-size: 0.7rem; font-weight: 600; color: var(--ink-muted); letter-spacing: 0.04em;">
              {{ group.heading }}
            </div>
            <div class="d-flex flex-column gap-1">
              @for (item of group.items; track item.route) {
                <a
                  [routerLink]="item.route"
                  routerLinkActive="nav-item-active"
                  class="rail-link d-flex align-items-center gap-2 text-decoration-none"
                  (click)="navigated.emit()"
                >
                  <i class="bi" [class]="item.icon"></i>
                  <span>{{ item.label }}</span>
                </a>
              }
            </div>
          </div>
        }
      </nav>
    </aside>
  `,
  styles: [`
    .rail {
      width: 228px;
      background: var(--bg-rail);
      border-right: 1px solid var(--border-hairline);
    }
    .brand-mark {
      width: 28px;
      height: 28px;
      border-radius: 7px;
      background: #0f172a;
      flex-shrink: 0;
    }
    .rail-link {
      padding: 0.48rem 0.65rem;
      border-radius: 7px;
      font-size: 0.86rem;
      font-weight: 500;
      color: var(--ink-secondary);
      transition: background-color 0.12s ease, color 0.12s ease;
    }
    .rail-link:hover {
      background: var(--bg-subtle);
      color: var(--ink-primary);
    }
    .rail-link.nav-item-active {
      background: var(--brand-primary-soft);
      color: var(--brand-primary);
      font-weight: 600;
    }
  `],
})
export class SidebarNavComponent {
  @Input() showClose = false;
  @Output() navigated = new EventEmitter<void>();

  readonly groups: NavGroup[] = [
    {
      heading: 'Workspace',
      items: [
        { label: 'Dashboard', route: '/dashboard', icon: 'bi-bar-chart-line' },
      ],
    },
    {
      heading: 'Accounts',
      items: [
        { label: 'Companies', route: '/companies', icon: 'bi-building' },
        { label: 'Contacts', route: '/contacts', icon: 'bi-person-lines-fill' },
      ],
    },
    {
      heading: 'Pipeline',
      items: [
        { label: 'Leads', route: '/leads', icon: 'bi-funnel' },
        { label: 'Activities', route: '/activities', icon: 'bi-check2-square' },
        { label: 'Opportunities', route: '/opportunities', icon: 'bi-briefcase' },
      ],
    },
  ];
}
