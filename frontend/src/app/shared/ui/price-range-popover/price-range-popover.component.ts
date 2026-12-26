import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import { MatIconModule } from '@angular/material/icon';
import { MatSliderModule } from '@angular/material/slider';

import { FiltersCatalogService } from '../../../core/services/filters-catalog.service';

export interface PriceRangeValue {
  min: number | null;
  max: number | null;
}

/** Slider limits used until /api/price-ranges has loaded (or if it fails). */
const DEFAULT_LIMITS = {
  buy: { max: 100_000_000, step: 500_000 },
  rent: { max: 1_000_000, step: 5_000 }
};

/**
 * Toolbar price filter: a button that opens a panel with a range slider and
 * Minimum / Maximum inputs. The user picks any range; nothing is applied until "Done".
 * `max: null` means "no upper limit" (shown as "Any").
 */
@Component({
  selector: 'app-price-range-popover',
  standalone: true,
  imports: [OverlayModule, MatIconModule, MatSliderModule],
  templateUrl: './price-range-popover.component.html',
  styleUrl: './price-range-popover.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PriceRangePopoverComponent {
  private readonly catalog = inject(FiltersCatalogService);

  readonly mode = input<'buy' | 'rent'>('buy');
  /** Currently applied range (from the URL). */
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);

  readonly rangeChange = output<PriceRangeValue>();

  readonly isOpen = signal(false);

  /** Values being edited inside the open panel — applied only on "Done". */
  readonly draftMin = signal<number | null>(null);
  readonly draftMax = signal<number | null>(null);

  readonly currency = computed(() => this.catalog.priceRanges()?.symbol ?? 'PKR');
  readonly title = computed(() => (this.mode() === 'rent' ? 'Rent Range' : 'Price Range'));
  readonly fieldLabel = computed(() => (this.mode() === 'rent' ? 'Rent' : 'Price'));

  /** Slider upper bound: biggest value from /api/price-ranges, else a default. */
  readonly sliderMax = computed(() => {
    const options = this.catalog.getPriceRangeForMode(this.mode())?.max.options;
    return options?.length ? Math.max(...options) : DEFAULT_LIMITS[this.mode()].max;
  });

  readonly sliderStep = computed(
    () => this.catalog.getPriceRangeForMode(this.mode())?.max.step || DEFAULT_LIMITS[this.mode()].step
  );

  /** Text on the toolbar button, based on the applied range. */
  readonly buttonText = computed(() => {
    const min = this.min();
    const max = this.max();
    if (min === null && max === null) return 'Any price';
    if (max === null) return `${this.format(min!)}+`;
    if (min === null) return `Up to ${this.format(max)}`;
    return `${this.format(min)} – ${this.format(max)}`;
  });

  readonly hasValue = computed(() => this.min() !== null || this.max() !== null);

  readonly error = computed(() => {
    const min = this.draftMin();
    const max = this.draftMax();
    return min !== null && max !== null && min > max
      ? 'Minimum cannot be greater than maximum.'
      : '';
  });

  readonly overlayPositions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 8 },
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -8 }
  ];

  constructor() {
    // Safe to call repeatedly — the service skips it once loaded.
    this.catalog.loadPriceRanges();
  }

  toggle(): void {
    if (this.isOpen()) {
      this.close();
      return;
    }
    // Start editing from the currently applied range.
    this.draftMin.set(this.min());
    this.draftMax.set(this.max());
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  // ── Slider ───────────────────────────────────────────────────────────────

  onSliderMin(value: number): void {
    this.draftMin.set(value > 0 ? value : null);
  }

  onSliderMax(value: number): void {
    // Thumb at the far right = no upper limit.
    this.draftMax.set(value >= this.sliderMax() ? null : value);
  }

  // ── Inputs ───────────────────────────────────────────────────────────────

  onMinInput(event: Event): void {
    this.draftMin.set(this.parse((event.target as HTMLInputElement).value));
  }

  onMaxInput(event: Event): void {
    this.draftMax.set(this.parse((event.target as HTMLInputElement).value));
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  reset(): void {
    this.draftMin.set(null);
    this.draftMax.set(null);
    this.rangeChange.emit({ min: null, max: null });
    this.close();
  }

  done(): void {
    if (this.error()) return;
    this.rangeChange.emit({ min: this.draftMin(), max: this.draftMax() });
    this.close();
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  /** Empty or invalid text → null; otherwise a non-negative number. */
  private parse(raw: string): number | null {
    const cleaned = raw.replace(/,/g, '').trim();
    if (!cleaned) return null;
    const num = Number(cleaned);
    return Number.isFinite(num) && num >= 0 ? num : null;
  }

  private format(value: number): string {
    return `${this.currency()} ${value.toLocaleString()}`;
  }
}
