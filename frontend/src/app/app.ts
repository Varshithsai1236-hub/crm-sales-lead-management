import { Component, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { SidebarNavComponent } from './shared/components/sidebar-nav.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, SidebarNavComponent],
  template: `
    <div class="d-flex min-vh-100 w-100 overflow-x-hidden">
      <!-- Desktop navigation rail -->
      <div class="d-none d-lg-block flex-shrink-0" style="position: sticky; top: 0; height: 100vh;">
        <app-sidebar-nav></app-sidebar-nav>
      </div>

      <!-- Mobile drawer -->
      @if (mobileMenuOpen()) {
        <div class="d-lg-none position-fixed top-0 start-0 bottom-0 end-0" style="z-index: 1060; background: rgba(15,23,42,0.4);" (click)="mobileMenuOpen.set(false)">
          <div class="h-100" style="width: 228px;" (click)="$event.stopPropagation()">
            <app-sidebar-nav [showClose]="true" (navigated)="mobileMenuOpen.set(false)"></app-sidebar-nav>
          </div>
        </div>
      }

      <!-- Main content -->
      <div class="flex-grow-1 d-flex flex-column min-w-0">
        <header class="px-3 px-lg-4 py-2 d-flex align-items-center justify-content-between border-bottom bg-white" style="border-color: var(--border-hairline) !important;">
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="btn-icon d-lg-none" (click)="mobileMenuOpen.set(true)" aria-label="Open menu">
              <i class="bi bi-list"></i>
            </button>
            <span class="text-secondary fw-medium d-none d-sm-inline" style="font-size: 0.84rem;">
              Customer Relationship &amp; Sales Lead Management
            </span>
          </div>
          <div class="d-flex align-items-center gap-2">
            <a routerLink="/leads" [queryParams]="{ new: '1' }" class="btn btn-ink btn-sm">
              <i class="bi bi-plus-lg me-1"></i>New Lead
            </a>
          </div>
        </header>

        <main class="flex-grow-1 p-3 p-lg-4 min-w-0 overflow-x-hidden">
          <div class="container-fluid px-0" style="max-width: 1320px;">
            <router-outlet></router-outlet>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class App {
  readonly mobileMenuOpen = signal(false);
}
