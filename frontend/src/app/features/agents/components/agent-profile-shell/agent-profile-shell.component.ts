import { ChangeDetectionStrategy, Component, EventEmitter, Output, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { AgentItem } from '../../../../core/models/agent.model';
import { ListingItem } from '../../../../core/models/listing.models';
import { InfoChipComponent } from '../../../../shared/ui/info-chip/info-chip.component';
import { SemanticBadgeComponent } from '../../../../shared/ui/semantic-badge/semantic-badge.component';
import { SectionHeadingComponent } from '../../../../shared/ui/section-heading/section-heading.component';
import { ListingsGridComponent } from '../../../listings/components/listings-grid/listings-grid.component';

@Component({
  selector: 'app-agent-profile-shell',
  standalone: true,
  imports: [
    MatIconModule,
    RouterLink,
    InfoChipComponent,
    SemanticBadgeComponent,
    SectionHeadingComponent,
    ListingsGridComponent
  ],
  templateUrl: './agent-profile-shell.component.html',
  styleUrl: './agent-profile-shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgentProfileShellComponent {
  readonly agent = input.required<AgentItem>();
  readonly listings = input<ListingItem[]>([]);
  readonly avatarFailed = signal(false);

  @Output() readonly back = new EventEmitter<void>();
  @Output() readonly listingSelected = new EventEmitter<string>();

  onAvatarError(): void {
    this.avatarFailed.set(true);
  }

  statValue(value: number | undefined): string {
    return value == null ? '—' : String(value);
  }

  ratingValue(profile: AgentItem): string {
    return profile.stats.rating != null && (profile.stats.ratingCount ?? 0) > 0
      ? String(profile.stats.rating)
      : 'Not rated';
  }

  hasProfessionalMeta(profile: AgentItem): boolean {
    return profile.meta?.experienceYears != null ||
      !!profile.meta?.priceRange ||
      !!profile.meta?.languages?.length ||
      !!profile.meta?.licenseNumber;
  }
}
