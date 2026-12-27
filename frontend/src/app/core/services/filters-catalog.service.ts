import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, finalize, map } from 'rxjs/operators';
import { of } from 'rxjs';

import { FilterOption } from '../models/filter.models';
import {
  ListingConfig,
  ListingConfigApiResponse,
  ListingFeature,
  ListingFilterDefinition,
  PropertyCatalogCategory
} from '../models/listing-config.models';
import { environment } from '../../../environments/environment';

// ─── Price range API shapes ───────────────────────────────────────────────────

export type SupportedCurrency = 'PKR' | 'USD' | 'AED' | 'GBP' | 'SAR';

export interface PriceRangeOptions {
  options: number[];
  step: number;
}

export interface PriceRangeMode {
  min: PriceRangeOptions;
  max: PriceRangeOptions;
}

export interface PriceRangeCatalog {
  currency: SupportedCurrency;
  symbol: string;
  buy: PriceRangeMode;
  rent: PriceRangeMode;
}

interface PriceRangeApiResponse {
  success: boolean;
  data: PriceRangeCatalog;
}

// ─── Service ─────────────────────────────────────────────────────────────────

/**
 * Loads GET /api/listing-config once (categories, features, advanced filters)
 * and GET /api/price-ranges, and exposes them as signals.
 */
@Injectable({
  providedIn: 'root'
})
export class FiltersCatalogService {
  private readonly http = inject(HttpClient);

  // ── Listing config state ─────────────────────────────────────────────────

  readonly isLoading = signal(false);
  readonly hasError = signal(false);
  /** True once the config request has finished (successfully or not). */
  readonly isReady = signal(false);

  readonly categories = signal<PropertyCatalogCategory[]>([]);
  readonly features = signal<ListingFeature[]>([]);
  readonly filterDefinitions = signal<ListingFilterDefinition[]>([]);

  /** [Any, Homes, Shared, Plots, …] — id is the category name the API expects. */
  readonly propertyTypeOptions = computed<FilterOption[]>(() => [
    { id: 'any', label: 'Any' },
    ...this.categories().map((c) => ({ id: c.name, label: c.name }))
  ]);

  // ── Category helpers ─────────────────────────────────────────────────────

  /**
   * Subtype options for a category name.
   * Pass 'any' (or nothing) to get every subtype across all categories.
   */
  getSubtypeOptions(categoryName: string | null | undefined): FilterOption[] {
    const anyOpt: FilterOption = { id: 'any', label: 'Any' };

    if (!categoryName || categoryName === 'any') {
      const all = this.categories().flatMap((c) =>
        c.subtypes.map((s) => ({ id: s.name, label: s.name }))
      );
      return [anyOpt, ...all];
    }

    const category = this.categories().find((c) => c.name === categoryName);
    const subtypes = category?.subtypes.map((s) => ({ id: s.name, label: s.name })) ?? [];
    return [anyOpt, ...subtypes];
  }

  /** Given a subtype name, returns the name of its category (or null). */
  categoryForSubtypeSlug(subtypeName: string): string | null {
    if (!subtypeName || subtypeName === 'any') return null;
    const category = this.categories().find((c) => c.subtypes.some((s) => s.name === subtypeName));
    return category?.name ?? null;
  }

  /**
   * Advanced ("More filters") filters that apply to a category, by name.
   * With no category selected, only the filters common to every category are returned.
   * Price is left out because it has its own control in the toolbar.
   */
  advancedFilters(categoryName: string | null): ListingFilterDefinition[] {
    const category = this.categories().find((c) => c.name === categoryName);
    const allSlugs = this.categories().map((c) => c.slug);

    const appliesToSelection = (def: ListingFilterDefinition) =>
      category
        ? def.categories.includes(category.slug)
        : allSlugs.every((slug) => def.categories.includes(slug));

    return this.filterDefinitions().filter((def) => def.key !== 'price' && appliesToSelection(def));
  }

  // ── Price range state ────────────────────────────────────────────────────

  readonly priceRanges    = signal<PriceRangeCatalog | null>(null);
  readonly priceRangesLoading = signal(false);
  readonly priceRangesError   = signal(false);

  /**
   * Returns the price range config for the active mode (buy/rent).
   * Returns null while loading or if the fetch failed.
   */
  getPriceRangeForMode(mode: 'buy' | 'rent'): PriceRangeMode | null {
    return this.priceRanges()?.[mode] ?? null;
  }

  /**
   * Fetches buy/rent price ranges for the given currency.
   * Defaults to PKR. Safe to call multiple times — skips if already loaded
   * for the same currency, re-fetches when currency changes.
   */
  loadPriceRanges(currency: SupportedCurrency = 'PKR'): void {
    const current = this.priceRanges();
    if (current?.currency === currency || this.priceRangesLoading()) return;

    this.priceRangesLoading.set(true);
    this.priceRangesError.set(false);

    this.http
      .get<PriceRangeApiResponse>(`${environment.apiUrl}/api/price-ranges`, {
        params: { currency }
      })
      .pipe(
        map((res) => res.data),
        catchError(() => {
          this.priceRangesError.set(true);
          return of(null);
        }),
        finalize(() => this.priceRangesLoading.set(false))
      )
      .subscribe((data) => {
        if (data) this.priceRanges.set(data);
      });
  }

  // ── Listing config fetch ────────────────────────────────────────────────────────────

  /** Fetches GET /api/listing-config. Safe to call many times — runs only once. */
  loadCatalog(): void {
    if (this.categories().length || this.isLoading()) return;

    this.isLoading.set(true);
    this.isReady.set(false);
    this.hasError.set(false);

    this.http
      .get<ListingConfigApiResponse>(`${environment.apiUrl}/api/listing-config`)
      .pipe(
        map((res) => res.data),
        catchError(() => {
          this.hasError.set(true);
          return of(null);
        }),
        finalize(() => {
          this.isLoading.set(false);
          this.isReady.set(true);
        })
      )
      .subscribe((config) => {
        if (config) this.applyConfig(config);
      });
  }

  private applyConfig(config: ListingConfig): void {
    this.categories.set(config.catalog?.categories ?? []);
    this.features.set([...(config.features ?? [])].sort((a, b) => a.position - b.position));
    this.filterDefinitions.set(config.filters ?? []);
  }
}
