import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export interface ActiveFilterChipView {
  id: string;
  label: string;
}

/** Removable chips for the applied filters, shown above the results. */
@Component({
  selector: 'app-listings-active-filters',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './listings-active-filters.component.html',
  styleUrl: './listings-active-filters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListingsActiveFiltersComponent {
  readonly chips = input.required<readonly ActiveFilterChipView[]>();

  /** Emits the id of the chip to remove. */
  readonly removed = output<string>();
  readonly clearedAll = output<void>();
}
