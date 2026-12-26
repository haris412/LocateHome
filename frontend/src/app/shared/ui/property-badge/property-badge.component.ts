import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-property-badge',
  standalone: true,
  template: `
    <span [class]="'property-badge property-badge--' + variant()">
      @if (icon(); as iconName) {
        <mat-icon fontSet="material-symbols-outlined" aria-hidden="true" inline>{{ iconName }}</mat-icon>
      }
      <span class="property-badge__label">{{ label() }}</span>
    </span>
  `,
  styleUrl: './property-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule]
})
export class PropertyBadgeComponent {
  readonly label = input<string>('');
  readonly variant = input('neutral');
  readonly icon = computed(() => {
    const icons: Record<string, string> = {
      sale: 'sell',
      rent: 'key',
      featured: 'star',
      hot: 'local_fire_department',
      verified: 'verified',
      media: 'videocam',
      published: 'check_circle',
      new: 'fiber_new',
      viewed: 'visibility'
    };
    return icons[this.variant()] ?? '';
  });
}
