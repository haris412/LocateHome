import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-semantic-badge',
  standalone: true,
  template: `
    <span [class]="'semantic-badge semantic-badge--' + variant()">
      @if (icon(); as iconName) {
        <mat-icon fontSet="material-symbols-outlined" aria-hidden="true" inline>{{ iconName }}</mat-icon>
      }
      <span class="semantic-badge__label">{{ label() }}</span>
    </span>
  `,
  styleUrl: './semantic-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule]
})
export class SemanticBadgeComponent {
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
