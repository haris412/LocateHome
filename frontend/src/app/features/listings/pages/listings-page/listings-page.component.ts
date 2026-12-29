import { ChangeDetectionStrategy, Component, computed, inject, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Params, Router } from '@angular/router';
import { BehaviorSubject, combineLatest, forkJoin, of } from 'rxjs';
import { catchError, filter, switchMap } from 'rxjs/operators';

import { SortOption } from '../../../../core/models/filter.models';
import { ListingItem } from '../../../../core/models/listing.models';
import { EMPTY_LISTING_SEARCH, ListingSearch } from '../../../../core/models/listing-search.models';
import { FiltersCatalogService } from '../../../../core/services/filters-catalog.service';
import {
  describeActiveFilters,
  formatNumber,
  keepApplicableValues,
  readFilterValues
} from '../../../../core/utils/listing-filters.util';
import { ListingsResultsHeaderComponent } from '../../components/listings-results-header/listings-results-header.component';
import { ListingsGridComponent } from '../../components/listings-grid/listings-grid.component';
import {
  ActiveFilterChipView,
  ListingsActiveFiltersComponent
} from '../../components/listings-active-filters/listings-active-filters.component';
import { PropertyFiltersComponent } from '../../../../shared/ui/property-filters/property-filters.component';
import { ListingSortField, ListingsResult, ListingsService, PropertySearch } from '../../services/listings.service';
import { PaginationComponent } from '../../../../shared/ui/pagination/pagination.component';
import { ListingsCarouselSectionComponent } from '../../../../shared/ui/listings-carousel-section/listings-carousel-section.component';
import { ListingsMapComponent, MapViewport } from '../../components/listings-map/listings-map.component';
import { MatIconModule } from '@angular/material/icon';

const PAGE_SIZE = 20;

interface SortChoice extends SortOption {
  sortBy: ListingSortField;
  sortOrder: 'asc' | 'desc';
}

const SORT_CHOICES: readonly SortChoice[] = [
  { id: 'newest', label: 'Newest', sortBy: 'createdAt', sortOrder: 'desc' },
  { id: 'price-low', label: 'Price: Low to High', sortBy: 'price', sortOrder: 'asc' },
  { id: 'price-high', label: 'Price: High to Low', sortBy: 'price', sortOrder: 'desc' },
  { id: 'area-large', label: 'Area: Large to Small', sortBy: 'areaSize', sortOrder: 'desc' }
];
const DEFAULT_SORT = SORT_CHOICES[0];

/** A chip above the results, with the search that remains once it is removed. */
interface FilterChip extends ActiveFilterChipView {
  searchWithoutChip: ListingSearch;
}

const EMPTY_RESULT: ListingsResult = { items: [], page: 1, totalPages: 0, total: 0 };

/**
 * Property search page.
 *
 * The page URL is the single source of truth: every filter, the sort and the page
 * number are query params. Any change navigates to a new URL, and each URL change
 * loads the matching listings from GET /api/properties.
 */
@Component({
  selector: 'app-listings-page',
  standalone: true,
  imports: [
    ListingsResultsHeaderComponent,
    ListingsActiveFiltersComponent,
    ListingsGridComponent,
    PropertyFiltersComponent,
    PaginationComponent,
    ListingsCarouselSectionComponent,
    ListingsMapComponent,
    MatIconModule
  ],
  templateUrl: './listings-page.component.html',
  styleUrl: './listings-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListingsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly listingsService = inject(ListingsService);
  private readonly catalog = inject(FiltersCatalogService);
  private readonly platformId = inject(PLATFORM_ID);

  /** Emits to re-run the current search (used by "Retry"). */
  private readonly reload$ = new BehaviorSubject<void>(undefined);

  // ── State read from the URL ──────────────────────────────────────────────

  readonly search = signal<ListingSearch>(EMPTY_LISTING_SEARCH);
  readonly selectedSort = signal(DEFAULT_SORT.id);
  readonly page = signal(1);
  /** "View all hot properties" mode: lists the view-ranked hot pool. */
  readonly isHotBrowse = signal(false);

  // ── Results ──────────────────────────────────────────────────────────────

  readonly listings = signal<ListingItem[]>([]);
  readonly hotCarousel = signal<ListingItem[]>([]);
  readonly totalResults = signal(0);
  readonly pageSize = PAGE_SIZE;
  readonly pageCount = signal(1);
  readonly loadError = signal<string | null>(null);
  readonly catalogError = this.catalog.hasError;

  readonly sortOptions: readonly SortOption[] = SORT_CHOICES;
  readonly selectedView = signal<'grid' | 'map'>('grid');
  readonly mapViewport = signal<MapViewport | null>(null);
  readonly hoveredPropertyId = signal<string | null>(null);
  readonly selectedPropertyId = signal<string | null>(null);
  private listingsScrollY = 0;

  readonly selectedCityLabel = computed(() => this.search().locationName || 'All locations');

  readonly hotBrowseQuery = computed(() => ({
    isHot: true,
    placeId: this.search().placeId,
    purpose: this.search().purpose,
    locationName: this.search().locationName || null,
    page: 1
  }));

  /** Chips for every applied filter (location and purpose are not chips). */
  readonly filterChips = computed<FilterChip[]>(() => {
    const search = this.search();
    const chips: FilterChip[] = [];

    if (search.propertyType) {
      chips.push({
        id: 'propertyType',
        label: search.propertyType,
        searchWithoutChip: this.withCategory(search, null)
      });
    }

    if (search.subtype) {
      chips.push({
        id: 'subtype',
        label: search.subtype,
        searchWithoutChip: { ...search, subtype: null }
      });
    }

    if (search.minPrice !== null || search.maxPrice !== null) {
      chips.push({
        id: 'price',
        label: `Price: ${this.describePrice(search.minPrice, search.maxPrice)}`,
        searchWithoutChip: { ...search, minPrice: null, maxPrice: null }
      });
    }

    const advanced = describeActiveFilters(
      search.filters,
      this.catalog.advancedFilters(search.propertyType),
      this.catalog.features()
    );
    for (const chip of advanced) {
      chips.push({
        id: chip.id,
        label: chip.label,
        searchWithoutChip: { ...search, filters: chip.valuesWithoutChip }
      });
    }

    return chips;
  });

  constructor() {
    this.catalog.loadCatalog();

    // Wait for /api/listing-config: it tells us which URL params are filters.
    const configReady$ = toObservable(this.catalog.isReady).pipe(filter(Boolean));

    combineLatest([this.route.queryParamMap, configReady$, this.reload$])
      .pipe(
        // switchMap cancels the previous request when the URL changes again.
        switchMap(([params]) => this.loadFromParams(params)),
        takeUntilDestroyed()
      )
      .subscribe(({ listings, carousel }) => {
        const pageCount = Math.max(1, listings.totalPages || Math.ceil(listings.total / PAGE_SIZE));

        this.listings.set(listings.items);
        if (this.selectedPropertyId() && !listings.items.some(item => item.id === this.selectedPropertyId())) {
          this.selectedPropertyId.set(null);
          this.hoveredPropertyId.set(null);
        }
        this.hotCarousel.set(carousel);
        this.totalResults.set(listings.total);
        this.pageCount.set(pageCount);
        this.page.set(Math.min(Math.max(1, listings.page), pageCount));
      });
  }

  // ── User actions ─────────────────────────────────────────────────────────

  /** Toolbar or "More filters" changed something. */
  onSearchChange(next: ListingSearch): void {
    this.navigate(next);
  }

  removeFilterChip(id: string): void {
    const chip = this.filterChips().find((item) => item.id === id);
    if (chip) this.navigate(chip.searchWithoutChip);
  }

  /** Resets every filter except purpose and location. */
  clearAllFilters(): void {
    const { purpose, placeId, locationName } = this.search();
    this.navigate({ ...EMPTY_LISTING_SEARCH, purpose, placeId, locationName });
  }

  updateSort(sortId: string): void {
    this.navigate(this.search(), { sortId });
  }

  onPageChange(page: number): void {
    this.navigate(this.search(), { page });
  }

  retryLoad(): void {
    this.reload$.next();
  }

  retryCatalog(): void {
    this.catalog.loadCatalog();
  }

  openListingDetail(id: string): void {
    this.router.navigate(['/listings', id]);
  }

  onFavoriteToggled(id: string): void {
    this.listings.update((items) =>
      items.map((item) => (item.id === id ? { ...item, favorite: !item.favorite } : item))
    );
  }

  onViewChanged(view: 'grid' | 'map'): void {
    if (isPlatformBrowser(this.platformId)) {
      this.listingsScrollY = window.scrollY;
    }
    this.selectedView.set(view);
    if (view === 'grid' && isPlatformBrowser(this.platformId)) {
      requestAnimationFrame(() => window.scrollTo({ top: this.listingsScrollY, behavior: 'auto' }));
    }
  }

  onCardHovered(id: string): void { this.hoveredPropertyId.set(id); }
  onCardLeft(id: string): void {
    if (this.hoveredPropertyId() === id) this.hoveredPropertyId.set(null);
  }
  onMarkerHovered(id: string): void { this.hoveredPropertyId.set(id); }
  onMarkerLeft(id: string): void {
    if (this.hoveredPropertyId() === id) this.hoveredPropertyId.set(null);
  }
  onMarkerSelected(id: string): void {
    this.selectedPropertyId.set(id);
    this.hoveredPropertyId.set(id);
  }

  // ── URL → state → API ────────────────────────────────────────────────────

  private loadFromParams(params: ParamMap) {
    const search = this.readSearch(params);
    const sort = this.findSort(params.get('sortBy'), params.get('sortOrder'));
    const page = Math.max(1, Math.floor(Number(params.get('page')) || 1));
    const isHot = params.get('isHot') === 'true';

    this.search.set(search);
    this.selectedView.set(params.get('view') === 'map' ? 'map' : 'grid');
    this.selectedSort.set(sort.id);
    this.page.set(page);
    this.isHotBrowse.set(isHot);
    this.loadError.set(null);

    if (search.placeId) {
      this.listingsService.saveLastPlace(search.placeId, search.locationName);
    }

    const listings$ = this.listingsService
      .getListings(this.toPropertySearch(search, sort, page, isHot))
      .pipe(
        catchError(() => {
          this.loadError.set('Could not load properties. Please try again.');
          return of(EMPTY_RESULT);
        })
      );

    const carousel$ =
      search.placeId && !isHot
        ? this.listingsService
            .getHotCarousel({ placeId: search.placeId, purpose: search.purpose })
            .pipe(catchError(() => of([] as ListingItem[])))
        : of([] as ListingItem[]);

    return forkJoin({ listings: listings$, carousel: carousel$ });
  }

  private readSearch(params: ParamMap): ListingSearch {
    const propertyType = params.get('propertyType') || null;

    return {
      purpose: params.get('purpose') === 'For Rent' ? 'For Rent' : 'For Sale',
      placeId: params.get('placeId') || null,
      locationName: params.get('locationName') ?? '',
      propertyType,
      subtype: params.get('subtype') || null,
      minPrice: this.toNumber(params.get('minPrice')),
      maxPrice: this.toNumber(params.get('maxPrice')),
      // Only filters that apply to the selected category are read.
      filters: readFilterValues(params, this.catalog.advancedFilters(propertyType))
    };
  }

  private toPropertySearch(
    search: ListingSearch,
    sort: SortChoice,
    page: number,
    isHot: boolean
  ): PropertySearch {
    return {
      page,
      limit: PAGE_SIZE,
      purpose: search.purpose,
      placeId: search.placeId ?? undefined,
      propertyType: search.propertyType ?? undefined,
      subtype: search.subtype ?? undefined,
      minPrice: search.minPrice ?? undefined,
      maxPrice: search.maxPrice ?? undefined,
      sortBy: sort.sortBy,
      sortOrder: sort.sortOrder,
      filters: search.filters,
      isHot
    };
  }

  // ── State → URL ──────────────────────────────────────────────────────────

  /**
   * Writes the whole search to the URL. Filter and sort changes go back to page 1.
   * The query params are replaced, not merged, so removed filters disappear.
   */
  private navigate(search: ListingSearch, options: { sortId?: string; page?: number } = {}): void {
    const sort = SORT_CHOICES.find((choice) => choice.id === (options.sortId ?? this.selectedSort()))
      ?? DEFAULT_SORT;

    const queryParams: Params = {
      purpose: search.purpose,
      placeId: search.placeId,
      locationName: search.locationName,
      propertyType: search.propertyType,
      subtype: search.subtype,
      minPrice: search.minPrice,
      maxPrice: search.maxPrice,
      ...search.filters,
      sortBy: sort.sortBy,
      sortOrder: sort.sortOrder,
      page: options.page ?? 1,
      isHot: this.isHotBrowse() ? 'true' : null,
      view: this.selectedView() === 'map' ? 'map' : null
    };

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: this.withoutEmptyValues(queryParams)
    });
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  /** Changes the category: clears the subtype and filters that don't apply to it. */
  private withCategory(search: ListingSearch, propertyType: string | null): ListingSearch {
    return {
      ...search,
      propertyType,
      subtype: null,
      filters: keepApplicableValues(search.filters, this.catalog.advancedFilters(propertyType))
    };
  }

  private findSort(sortBy: string | null, sortOrder: string | null): SortChoice {
    return (
      SORT_CHOICES.find((choice) => choice.sortBy === sortBy && choice.sortOrder === sortOrder)
      ?? DEFAULT_SORT
    );
  }

  private describePrice(min: number | null, max: number | null): string {
    if (min !== null && max !== null) return `${formatNumber(min)} – ${formatNumber(max)}`;
    if (min !== null) return `${formatNumber(min)}+`;
    return `up to ${formatNumber(max!)}`;
  }

  private toNumber(value: string | null): number | null {
    if (!value) return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }

  private withoutEmptyValues(params: Params): Params {
    return Object.fromEntries(
      Object.entries(params).filter(([, value]) => value != null && value !== '')
    );
  }
}
