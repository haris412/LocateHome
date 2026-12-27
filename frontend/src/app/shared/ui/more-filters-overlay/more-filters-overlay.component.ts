import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  input,
  linkedSignal,
  output
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { MoreFiltersOverlayData, MoreFiltersOverlayResult } from '../../../core/models/filter.models';
import { FilterValues, RangeFilterDefinition } from '../../../core/models/listing-config.models';
import {
  countActiveFilters,
  filterLabel,
  splitList
} from '../../../core/utils/listing-filters.util';

/** Choices for "min" filters such as parking: Any / 1+ / 2+ / 3+ / 4+. */
const MIN_CHOICES = ['1', '2', '3', '4'];

/**
 * Side drawer with the advanced filters for the selected category.
 * The filter list comes from /api/listing-config; edits stay in a draft
 * until "Apply Filters" is pressed, so typing never fires a request.
 */
@Component({
  selector: 'app-more-filters-overlay',
  standalone: true,
  imports: [
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule
  ],
  templateUrl: './more-filters-overlay.component.html',
  styleUrl: './more-filters-overlay.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MoreFiltersOverlayComponent {
  readonly data = input.required<MoreFiltersOverlayData>();
  readonly closed = output<void>();
  readonly applied = output<MoreFiltersOverlayResult>();

  readonly minChoices = MIN_CHOICES;
  readonly filterLabel = filterLabel;

  /** Edited copies of the applied values — reset whenever the drawer opens. */
  readonly draftValues = linkedSignal<FilterValues>(() => ({ ...this.data().values }));
  readonly draftSubtype = linkedSignal<string | null>(() => this.data().subtype);

  readonly selectedFeatures = computed(() => {
    const featuresFilter = this.data().filters.find((filter) => filter.type === 'features');
    return new Set(splitList(featuresFilter ? this.draftValues()[featuresFilter.param] : ''));
  });

  /** Ranges where min is greater than max — Apply is disabled while any exist. */
  readonly invalidRanges = computed(() =>
    this.data().filters.filter(
      (filter): filter is RangeFilterDefinition =>
        filter.type === 'range' && this.isRangeInvalid(filter)
    )
  );

  readonly activeCount = computed(
    () =>
      countActiveFilters(this.draftValues(), this.data().filters) + (this.draftSubtype() ? 1 : 0)
  );

  @HostListener('document:keydown.escape')
  close(): void {
    this.closed.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('more-filters-overlay')) {
      this.close();
    }
  }

  // ── Reading / writing draft values ───────────────────────────────────────

  value(param: string): string {
    return this.draftValues()[param] ?? '';
  }

  /** Sets a param; an empty value removes it so it is never sent to the API. */
  setValue(param: string, value: string | null | undefined): void {
    this.draftValues.update((values) => {
      const next = { ...values };
      const trimmed = value?.trim() ?? '';
      if (trimmed) {
        next[param] = trimmed;
      } else {
        delete next[param];
      }
      return next;
    });
  }

  /** Number inputs: keep only non-negative numbers. */
  onNumberInput(param: string, event: Event): void {
    const raw = (event.target as HTMLInputElement).value.replace(/,/g, '').trim();
    const num = Number(raw);
    this.setValue(param, raw && Number.isFinite(num) && num >= 0 ? raw : null);
  }

  toggleFeature(param: string, slug: string, checked: boolean): void {
    const selected = new Set(this.selectedFeatures());
    if (checked) {
      selected.add(slug);
    } else {
      selected.delete(slug);
    }
    this.setValue(param, [...selected].join(','));
  }

  isRangeInvalid(filter: RangeFilterDefinition): boolean {
    const min = this.value(filter.min);
    const max = this.value(filter.max);
    return min !== '' && max !== '' && Number(min) > Number(max);
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  reset(): void {
    this.draftValues.set({});
    this.draftSubtype.set(null);
  }

  apply(): void {
    if (this.invalidRanges().length) return;
    this.applied.emit({ subtype: this.draftSubtype(), values: this.draftValues() });
  }
}
