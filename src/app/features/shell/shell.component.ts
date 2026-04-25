import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';
import { TopNavComponent } from '../../shared/components/top-nav/top-nav.component';
import { SideNavComponent } from '../../shared/components/side-nav/side-nav.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterModule, TopNavComponent, SideNavComponent],
  template: `
    <app-top-nav
      (menuToggle)="toggleSidebar()"
      (globalFilterChange)="onGlobalFilterChange($event)"
    ></app-top-nav>
    <div class="mobile-backdrop" *ngIf="isSidebarOpen" (click)="closeSidebar()"></div>
    <app-side-nav
      [isOpen]="isSidebarOpen"
      [globalFilterQuery]="globalFilterQuery"
      (closeMenu)="closeSidebar()"
    ></app-side-nav>
    <div class="shell-content" (click)="closeSidebarOnMobile()">
      <router-outlet></router-outlet>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }

    .mobile-backdrop {
      position: fixed;
      inset: var(--topbar-height) 0 0 0;
      background: rgba(0, 0, 0, 0.45);
      z-index: 45;
    }

    .shell-content {
      margin-left: var(--sidebar-width);
      margin-top: var(--topbar-height);
      min-height: calc(100vh - var(--topbar-height));
      height: calc(100vh - var(--topbar-height));
      overflow: auto;
    }

    @media (max-width: 1024px) {
      .shell-content {
        margin-left: 0;
      }
    }
  `]
})
export class ShellComponent {
  private readonly isSidebarOpenSignal = signal(false);
  private readonly globalFilterQuerySignal = signal('');

  get isSidebarOpen(): boolean {
    return this.isSidebarOpenSignal();
  }

  get globalFilterQuery(): string {
    return this.globalFilterQuerySignal();
  }

  constructor(private readonly router: Router) {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.closeSidebar());
  }

  toggleSidebar(): void {
    this.isSidebarOpenSignal.update(isOpen => !isOpen);
  }

  closeSidebar(): void {
    this.isSidebarOpenSignal.set(false);
  }

  closeSidebarOnMobile(): void {
    if (window.innerWidth <= 1024) {
      this.closeSidebar();
    }
  }

  onGlobalFilterChange(query: string): void {
    this.globalFilterQuerySignal.set(query);
  }
}
