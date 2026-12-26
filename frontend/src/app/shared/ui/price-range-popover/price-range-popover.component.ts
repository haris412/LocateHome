import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSliderModule } from '@angular/material/slider';
import { MatSelectModule } from '@angular/material/select';

import {
  FiltersCatalogService,
  SupportedCurrency
} from '../../../core/services/filters-catalog.service';

export interface PriceRangeValue {
  currency: SupportedCurrency;
  min: number | null;
  max: number | null;
}

interface QuickRange {
  label: string;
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
  imports: [OverlayModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatSliderModule],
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
  readonly currencies: readonly SupportedCurrency[] = ['PKR', 'USD', 'AED', 'GBP', 'SAR'];

  readonly isOpen = signal(false);

  /** Values being edited inside the open panel — applied only on "Done". */
  readonly draftMin = signal<number | null>(null);
  readonly draftMax = signal<number | null>(null);
  readonly draftCurrency = signal<SupportedCurrency>('PKR');

  /** Currency code shown in the toolbar field prefix, not the display symbol. */
  readonly currencyCode = computed(() =>
    this.isOpen()
      ? this.draftCurrency()
      : this.catalog.priceRanges()?.currency ?? this.draftCurrency()
  );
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

  readonly quickRanges = computed<QuickRange[]>(() => {
    const configured = this.catalog.getPriceRangeForMode(this.mode());
    const values = [...(configured?.min.options ?? []), ...(configured?.max.options ?? [])]
      .filter((value) => value > 0)
      .sort((a, b) => a - b)
      .filter((value, index, all) => index === 0 || value !== all[index - 1]);
    const fallback = this.mode() === 'rent'
      ? [50_000, 100_000, 200_000]
      : [500_000, 2_500_000, 10_000_000];
    const thresholds = (values.length >= 3 ? values : fallback).slice(0, 3);
    const ranges: Array<{ min: number | null; max: number | null }> = [
      { min: null, max: thresholds[0] },
      { min: thresholds[0], max: thresholds[1] },
      { min: thresholds[1], max: thresholds[2] },
      { min: thresholds[2], max: null }
    ];
    return ranges.map((range) => ({
      ...range,
      label: range.max === null
        ? `${this.shortFormat(range.min!)}+`
        : range.min === null
          ? `Under ${this.shortFormat(range.max)}`
          : `${this.shortFormat(range.min!)} - ${this.shortFormat(range.max)}`
    }));
  });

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
    this.draftCurrency.set(this.catalog.priceRanges()?.currency ?? 'PKR');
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

  onCurrencyChange(currency: SupportedCurrency): void {
    this.draftCurrency.set(currency);
    this.draftMin.set(null);
    this.draftMax.set(null);
    this.catalog.loadPriceRanges(currency);
  }

  selectQuickRange(range: QuickRange): void {
    this.draftMin.set(range.min);
    this.draftMax.set(range.max);
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  reset(): void {
    this.draftMin.set(null);
    this.draftMax.set(null);
    this.rangeChange.emit({ currency: this.draftCurrency(), min: null, max: null });
    this.close();
  }

  done(): void {
    if (this.error()) return;
    this.rangeChange.emit({
      currency: this.draftCurrency(),
      min: this.draftMin(),
      max: this.draftMax()
    });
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
    return value.toLocaleString();
  }

  private shortFormat(value: number): string {
    if (value >= 10_000_000) return `${value / 10_000_000} Crore`;
    if (value >= 100_000) return `${value / 100_000} Lakh`;
    if (value >= 1_000) return `${value / 1_000}K`;
    return value.toLocaleString();
  }
}
