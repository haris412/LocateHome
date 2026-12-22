import { Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HeaderComponent } from './shared/ui/header/header.component';
import { FooterSectionComponent } from './shared/ui/footer-section/footer-section.component';
import { RootOverlayHostComponent } from './shared/ui/root-overlay-host/root-overlay-host.component';
import { MaterialIconColorService } from './core/services/material-icon-color.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, MatIconModule, HeaderComponent, FooterSectionComponent, RootOverlayHostComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  private router = inject(Router);
  // Initialises the global glyph-to-colour mapping once for the whole app.
  private readonly materialIconColor = inject(MaterialIconColorService);
  readonly showBackToTop = signal(false);

  @HostListener('window:scroll')
  onWindowScroll(): void {
    this.showBackToTop.set(window.scrollY > 400);
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  get showHeader(): boolean {
    return true;
  }
}
