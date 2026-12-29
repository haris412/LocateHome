import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, input } from '@angular/core';
import { ListingItem } from '../../../../core/models/listing.models';
import { ListingCardComponent } from '../../../../shared/ui/listing-card/listing-card.component';

@Component({
  selector: 'app-listings-grid',
  standalone: true,
  imports: [ListingCardComponent],
  templateUrl: './listings-grid.component.html',
  styleUrl: './listings-grid.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListingsGridComponent {
  readonly items = input.required<readonly ListingItem[]>();
  readonly viewMode = input<'grid' | 'list'>('grid');
  readonly mapMode = input(false);
  readonly highlightedId = input<string | null>(null);
  readonly visibleItems = computed(() =>
    this.items().filter(item =>
      Boolean(item.id?.trim()) &&
      [item.title, item.address, item.price, item.imageUrl]
        .some(value => String(value ?? '').trim().length > 0)
    )
  );

  @Output() readonly cardClicked = new EventEmitter<string>();
  @Output() readonly favoriteToggled = new EventEmitter<string>();
  @Output() readonly cardHovered = new EventEmitter<string>();
  @Output() readonly cardLeft = new EventEmitter<string>();

  onCardClicked(id: string): void {
    console.log('grid forwarding', id);
    this.cardClicked.emit(id);
  }

  onFavoriteToggled(id: string): void {
    this.favoriteToggled.emit(id);
  }

  onCardHovered(id: string): void { this.cardHovered.emit(id); }
  onCardLeft(id: string): void { this.cardLeft.emit(id); }
}
