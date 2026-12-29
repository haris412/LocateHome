import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, Params, NavigationEnd } from '@angular/router';
import { HostListener } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { filter } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';

interface HeaderNavItem {
  id: string;
  label: string;
  route: string;
  queryParams?: Params;
}

@Component({
  selector: 'app-header',
  imports: [RouterLink, MatIconModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HeaderComponent {
  readonly mobileMenuOpen = signal(false);
  private readonly router = inject(Router);

  readonly navItems: readonly HeaderNavItem[] = [
    { id: 'home',   label: 'Home',        route: '/home' },
    { id: 'buy',    label: 'Buy',         route: '/listings', queryParams: { purpose: 'For Sale', page: 1 } },
    { id: 'rent',   label: 'Rent',        route: '/listings', queryParams: { purpose: 'For Rent', page: 1 } },
    { id: 'agents', label: 'Find Agents', route: '/agents' }
  ];

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ),
    { initialValue: null }
  );

  readonly activeUrl = computed(() => {
    this.currentUrl();
    return this.router.url;
  });

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(() => this.closeMobileMenu());
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(value => !value);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeMobileMenu();
  }

  onNavClick(item: HeaderNavItem): void {
    this.router.navigate([item.route], { queryParams: item.queryParams });
  }

  isActive(item: HeaderNavItem): boolean {
    const url = this.activeUrl();

    if (item.id === 'home') {
      return url === '/home' || url === '/';
    }

    if (item.id === 'buy') {
      return url.startsWith('/listings') && !this.isRentUrl(url);
    }

    if (item.id === 'rent') {
      return url.startsWith('/listings') && this.isRentUrl(url);
    }

    if (item.id === 'agents') {
      return url.startsWith('/agents');
    }

    return url.startsWith(item.route);
  }

  private isRentUrl(url: string): boolean {
    const purpose = this.router.parseUrl(url).queryParams['purpose'];
    return String(purpose ?? '') === 'For Rent';
  }
}
