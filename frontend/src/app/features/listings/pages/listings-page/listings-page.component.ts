import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, forkJoin, of } from 'rxjs';
import { catchError, debounceTime, switchMap } from 'rxjs/operators';

import { FilterChipItem, FilterSelectConfig, FilterTabItem, SortOption } from '../../../../core/models/filter.models';
import { ListingItem } from '../../../../core/models/listing.models';
import { FiltersCatalogService } from '../../../../core/services/filters-catalog.service';
import { ListingsResultsHeaderComponent } from '../../components/listings-results-header/listings-results-header.component';
import { ListingsGridComponent } from '../../components/listings-grid/listings-grid.component';
import {
  PropertyFilterPayload,
  PropertyFiltersComponent
} from '../../../../shared/ui/property-filters/property-filters.component';
import { ListingsQueryParams, ListingsService } from '../../services/listings.service';
import { PaginationComponent } from '../../../../shared/ui/pagination/pagination.component';
import { ListingsCarouselSectionComponent } from '../../../../shared/ui/listings-carousel-section/listings-carousel-section.component';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-listings-page',
  standalone: true,
  imports: [
    ListingsResultsHeaderComponent,
    ListingsGridComponent,
    PropertyFiltersComponent,
    PaginationComponent,
    ListingsCarouselSectionComponent
  ],
  templateUrl: './listings-page.component.html',
  styleUrl: './listings-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListingsPageComponent {
  private readonly route          = inject(ActivatedRoute);
  private readonly router         = inject(Router);
  private readonly listingsService = inject(ListingsService);
  private readonly destroyRef     = inject(DestroyRef);
  private readonly filtersCatalog = inject(FiltersCatalogService);

  private readonly filtersChanged$ = new Subject<PropertyFilterPayload>();

  readonly searchQuery = signal('');

  readonly tabs: readonly FilterTabItem[] = [
    { id: 'buy', label: 'Buy' },
    { id: 'rent', label: 'Rent' }
  ];

  readonly buyFields = signal<FilterSelectConfig[]>(this.buildModeFields('buy', 'any', 'any'));
  readonly rentFields = signal<FilterSelectConfig[]>(this.buildModeFields('rent', 'any', 'any'));

  readonly buyChips = signal<FilterChipItem[]>([
    { id: 'open-house', label: 'Open house' },
    { id: 'new-projects', label: 'New projects' },
    { id: 'ready-to-move', label: 'Ready to move' },
    { id: 'video-tours', label: 'Video tours' },
    { id: 'verified', label: 'Verified listings' },
    { id: 'parking', label: 'Parking' }
  ]);

  readonly rentChips = signal<FilterChipItem[]>([
    { id: 'furnished', label: 'Furnished' },
    { id: 'pet-friendly', label: 'Pet friendly' },
    { id: 'utilities', label: 'Utilities included' },
    { id: 'available-now', label: 'Available now' },
    { id: 'video-tours', label: 'Video tours' },
    { id: 'parking', label: 'Parking' }
  ]);

  readonly listings = signal<ListingItem[]>([]);
  readonly hotCarousel = signal<ListingItem[]>([]);
  readonly isHotBrowse = signal(false);
  readonly hotPlaceId = signal('');
  readonly loadError = signal<string | null>(null);
  readonly catalogError = this.filtersCatalog.hasError;
  readonly totalResults = signal(0);
  readonly page = signal(1);
  readonly pageCount = signal(1);
  readonly selectedCityLabel = signal('All locations');

  readonly sortOptions = signal<SortOption[]>([
    { id: 'newest', label: 'Newest' },
    { id: 'price-low', label: 'Price: Low to High' },
    { id: 'price-high', label: 'Price: High to Low' },
    { id: 'most-viewed', label: 'Most Viewed' }
  ]);

  readonly selectedSort = signal('newest');
  readonly selectedView = signal<'grid' | 'list'>('grid');
  readonly selectedMode = signal<'buy' | 'rent'>('buy');

  readonly hotBrowseQuery = computed(() => ({
    isHot: true,
    placeId: this.hotPlaceId() || null,
    purpose: this.selectedMode() === 'rent' ? 'For Rent' : 'For Sale',
    locationName: this.selectedCityLabel() === 'All locations' ? null : this.selectedCityLabel(),
    page: 1
  }));

  readonly selectedSortLabel = computed(() => {
    return (
      this.sortOptions().find((option) => option.id === this.selectedSort())?.label ??
      'Newest'
    );
  });

  retryLoad(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { retry: Date.now() },
      queryParamsHandling: 'merge'
    });
  }

  retryCatalog(): void {
    this.filtersCatalog.loadCatalog();
  }

  onSearchQueryChange(search: { name: string; placeId: string | null }): void {
    this.searchQuery.set(search.name);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        page: 1,
        limit: PAGE_SIZE,
        locationName: search.name?.trim() || null,
        // Selected suggestion → its placeId; typed text → clear the old placeId.
        placeId: search.placeId
      },
      queryParamsHandling: 'merge'
    });
  }

  updateSort(value: string): void {
    this.selectedSort.set(value);
    const sort = this.toSortParams(value);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...sort, page: 1, limit: PAGE_SIZE },
      queryParamsHandling: 'merge'
    });
  }

  openListingDetail(id: string): void {
    this.router.navigate(['/listings', id]);
  }

  onFavoriteToggled(id: string): void {
    this.listings.update((items) =>
      items.map((item) =>
        item.id === id
          ? {
            ...item,
            favorite: !item.favorite
          }
          : item
      )
    );
  }

  constructor() {
    this.filtersCatalog.loadCatalog();

    effect(() => {
      const typeOpts = this.filtersCatalog.propertyTypeOptions();
      if (typeOpts.length <= 1) return;

      this.buyFields.update((fields) =>
        fields.map((f) => (f.id === 'primaryType' ? { ...f, options: typeOpts } : f))
      );
      this.rentFields.update((fields) =>
        fields.map((f) => (f.id === 'primaryType' ? { ...f, options: typeOpts } : f))
      );
    });

    // Any filter change → debounce 350ms → navigate.
    // Rapid filter changes collapse into one navigation, keeping the URL clean.
    this.filtersChanged$
      .pipe(debounceTime(350), takeUntilDestroyed(this.destroyRef))
      .subscribe((payload) => this.applyFiltersToQuery(payload));

    // URL params → switchMap cancels the previous in-flight API call automatically.
    this.route.queryParamMap
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        switchMap((params) => {
          this.syncFilterFieldsFromParams(params);
          const query = this.mapQueryParamsToRequest(params);
          this.page.set(query.page ?? 1);
          this.selectedSort.set(this.fromSortParams(query.sortBy, query.sortOrder));
          this.selectedMode.set(query.purpose === 'For Rent' ? 'rent' : 'buy');
          this.isHotBrowse.set(query.isHot === true);
          this.hotPlaceId.set(query.placeId ?? '');

          const locationName = params.get('locationName');
          this.searchQuery.set(locationName ?? '');
          this.selectedCityLabel.set(locationName || 'All locations');

          if (query.placeId) {
            this.listingsService.saveLastPlace(query.placeId, locationName ?? undefined);
          }

          this.loadError.set(null);
          const listings$ = this.listingsService.getListings(query).pipe(
            catchError((err) => {
              console.error('Failed to load listings', err);
              this.loadError.set('Could not load properties. Please try again.');
              return of({ items: [] as ListingItem[], page: 1, totalPages: 0, total: 0 });
            })
          );
          const carousel$ =
            query.placeId && !query.isHot
              ? this.listingsService.getHotCarousel({
                  placeId: query.placeId,
                  purpose: query.purpose
                }).pipe(catchError(() => of([] as ListingItem[])))
              : of([] as ListingItem[]);

          return forkJoin({ listings: listings$, carousel: carousel$ });
        })
      )
      .subscribe({
        next: ({ listings, carousel }) => {
        const result = listings;
        const responseTotal = Number.isFinite(result.total)
          ? Math.max(0, Math.floor(result.total))
          : result.items.length;
        const viablePageCount = Number.isFinite(result.totalPages) && result.totalPages > 0
          ? Math.floor(result.totalPages)
          : Math.max(1, Math.ceil(responseTotal / PAGE_SIZE));
        const responsePage = Number.isFinite(result.page)
          ? Math.max(1, Math.floor(result.page))
          : 1;

        this.listings.set(result.items);
        this.hotCarousel.set(carousel);
        this.totalResults.set(responseTotal);
        this.pageCount.set(viablePageCount);
        this.page.set(Math.min(responsePage, viablePageCount));
        },
        error: () => {
          this.loadError.set('Could not load properties. Please try again.');
          this.listings.set([]);
          this.hotCarousel.set([]);
        }
      });
  }

  private mapQueryParamsToRequest(params: import('@angular/router').ParamMap): ListingsQueryParams {
    const subKey    = params.get('subtype');
    const rawTop    = params.get('propertyType') ?? params.get('category');
    const placeId    = params.get('placeId');

    let propertyTypeTop: string | undefined;
    let subtypeValue: string | undefined;

    const isCategory = (v: string | null | undefined) =>
      this.filtersCatalog.isKnownCategorySlug(v);

    if (isCategory(rawTop)) {
      propertyTypeTop = rawTop!;
    }

    if (subKey && subKey !== 'any') {
      subtypeValue = subKey;
      if (!propertyTypeTop) {
        const grp = this.filtersCatalog.categoryForSubtypeSlug(subKey);
        if (grp) propertyTypeTop = grp;
      }
    }

    if (rawTop && rawTop !== 'any' && !isCategory(rawTop) && (!subKey || subKey === 'any')) {
      const resolvedName = this.filtersCatalog.resolveSubtypeSlug(rawTop);
      if (resolvedName) {
        propertyTypeTop = this.filtersCatalog.categoryForSubtypeSlug(resolvedName) ?? undefined;
        subtypeValue    = resolvedName;
      } else {
        // Not a known subtype (or catalog not loaded yet) — keep it as propertyType.
        propertyTypeTop = rawTop;
      }
    }

    if (propertyTypeTop === 'any') propertyTypeTop = undefined;

    return {
      page: Math.max(1, Math.floor(this.toNumber(params.get('page')) ?? 1)),
      limit: PAGE_SIZE,
      purpose: (params.get('purpose') as 'For Sale' | 'For Rent' | null) ?? undefined,
      status: (params.get('status') as 'Draft' | 'Published' | null) ?? undefined,
      propertyType: propertyTypeTop,
      subtype: subtypeValue,
      placeId: placeId ?? undefined,
      locationName: params.get('locationName') ?? undefined,
      minPrice: this.toNumber(params.get('minPrice')),
      maxPrice: this.toNumber(params.get('maxPrice')),
      bedrooms: this.toNumber(params.get('bedrooms')),
      sortBy: params.get('sortBy') ?? 'createdAt',
      sortOrder: (params.get('sortOrder') as 'asc' | 'desc' | null) ?? 'desc',
      isHot: params.get('isHot') === 'true'
    };
  }

  private syncFilterFieldsFromParams(params: import('@angular/router').ParamMap): void {
    let primary = params.get('propertyType') ?? params.get('category') ?? 'any';
    let subtype = params.get('subtype') ?? 'any';

    if (primary !== 'any' && !this.filtersCatalog.isKnownCategorySlug(primary)) {
      const resolvedSlug = this.filtersCatalog.resolveSubtypeSlug(primary);
      if (resolvedSlug) {
        if (subtype === 'any') subtype = resolvedSlug;
        primary = this.filtersCatalog.categoryForSubtypeSlug(resolvedSlug) ?? 'any';
      }
    }

    if (!this.filtersCatalog.isKnownCategorySlug(primary) && subtype !== 'any') {
      const cat = this.filtersCatalog.categoryForSubtypeSlug(subtype);
      if (cat) primary = cat;
    }

    const locationName = params.get('locationName') ?? '';
    const buyPrice = this.priceIdFromParams(params, 'buy');
    const rentPrice = this.priceIdFromParams(params, 'rent');
    const beds = params.get('bedrooms') ?? 'any';
    this.buyFields.update((fields) =>
      this.patchCategoryTypeFields(fields, primary, subtype, locationName, buyPrice, beds)
    );
    this.rentFields.update((fields) =>
      this.patchCategoryTypeFields(fields, primary, subtype, locationName, rentPrice, beds)
    );
  }

  /** Finds which price preset (low/mid/high) matches minPrice/maxPrice in the URL; 'any' if none. */
  private priceIdFromParams(params: import('@angular/router').ParamMap, mode: 'buy' | 'rent'): string {
    const min = this.toNumber(params.get('minPrice'));
    const max = this.toNumber(params.get('maxPrice'));
    for (const id of ['low', 'mid', 'high']) {
      const range = this.mapPriceRange(id, mode);
      if (range.minPrice === min && range.maxPrice === max) return id;
    }
    return 'any';
  }

  private patchCategoryTypeFields(
    fields: FilterSelectConfig[],
    category: string,
    subtype: string,
    locationName: string = '',
    price: string = 'any',
    beds: string = 'any'
  ): FilterSelectConfig[] {
    const typeOpts = this.filtersCatalog.propertyTypeOptions();
    const catValue = typeOpts.some((o) => o.id === category) ? category : 'any';
    const subtypeOpts = this.filtersCatalog.getSubtypeOptions(catValue);
    const subtypeValue = subtypeOpts.some((o) => o.id === subtype) ? subtype : 'any';

    return fields.map((field) => {
      if (field.id === 'primaryType') {
        return { ...field, value: catValue, options: typeOpts };
      }
      if (field.id === 'subtype') {
        return { ...field, value: subtypeValue, options: subtypeOpts };
      }
      if (field.id === 'locationName') {
        return { ...field, value: locationName };
      }
      if (field.id === 'price') {
        return { ...field, value: price };
      }
      if (field.id === 'beds') {
        // Fall back to 'any' if the URL value isn't an option in this mode (e.g. 4 in rent).
        const bedsValue = field.options.some((o) => o.id === beds) ? beds : 'any';
        return { ...field, value: bedsValue };
      }
      return field;
    });
  }

  private buildModeFields(
    mode: 'buy' | 'rent',
    category: string,
    subtype: string
  ): FilterSelectConfig[] {
    const typeOpts = this.filtersCatalog.propertyTypeOptions();
    const subtypeOpts = this.filtersCatalog.getSubtypeOptions(category);
    const subtypeValue = subtypeOpts.some((o) => o.id === subtype) ? subtype : 'any';

    // Option id = number of bedrooms sent to the API as `bedrooms`.
    const bedsDefault = 'any';
    const bedsOptionsBuy: FilterSelectConfig['options'] = [
      { id: 'any', label: 'Any' },
      { id: '1', label: '1+ Beds' },
      { id: '2', label: '2+ Beds' },
      { id: '3', label: '3+ Beds' },
      { id: '4', label: '4+ Beds' }
    ];
    const bedsOptionsRent: FilterSelectConfig['options'] = [
      { id: 'any', label: 'Any' },
      { id: '0', label: 'Studio' },
      { id: '1', label: '1+ Beds' },
      { id: '2', label: '2+ Beds' },
      { id: '3', label: '3+ Beds' }
    ];

    const priceBuy: FilterSelectConfig = {
      id: 'price',
      label: 'Price',
      icon: 'monetization_on',
      placeholder: 'Price range',
      value: 'any',
      options: [
        { id: 'any', label: 'Any' },
        { id: 'low', label: 'Under $500k' },
        { id: 'mid', label: '$500k - $2.5M' },
        { id: 'high', label: '$2.5M+' }
      ]
    };

    const priceRent: FilterSelectConfig = {
      id: 'price',
      label: 'Rent',
      icon: 'monetization_on',
      placeholder: 'Monthly rent',
      value: 'any',
      options: [
        { id: 'any', label: 'Any' },
        { id: 'low', label: 'Under 30000' },
        { id: 'mid', label: '50000 - 70000' },
        { id: 'high', label: '100000+' }
      ]
    };

    const shared: FilterSelectConfig[] = [
      {
        id: 'city',
        label: 'City',
        icon: 'location_city',
        placeholder: 'Search city',
        value: '',
        options: [],
        locationRole: 'city'
      },
      {
        id: 'area',
        label: 'Area',
        icon: 'pin_drop',
        placeholder: 'Neighbourhood, road, restaurant',
        value: '',
        options: [],
        locationRole: 'area'
      },
      {
        id: 'primaryType',
        label: 'Property type',
        icon: 'domain',
        placeholder: 'Property type',
        value: typeOpts.some((o) => o.id === category) ? category : 'any',
        options: typeOpts
      },
      {
        id: 'subtype',
        label: 'Subtype',
        icon: 'format_list_bulleted',
        placeholder: 'Subtype',
        value: subtypeValue,
        options: subtypeOpts
      },
      {
        id: 'beds',
        label: 'Bedrooms',
        icon: 'bed',
        placeholder: 'Bedrooms',
        value: bedsDefault,
        options: mode === 'buy' ? bedsOptionsBuy : bedsOptionsRent
      },
      mode === 'buy' ? priceBuy : priceRent
    ];

    return shared;
  }

  private toNumber(value: string | null): number | undefined {
    if (value === null || value === '') return undefined;
    const parsed = Number(value);
    return Number.isNaN(parsed) ? undefined : parsed;
  }

  private fromSortParams(sortBy?: string, sortOrder?: 'asc' | 'desc'): string {
    if (sortBy === 'price' && sortOrder === 'asc') return 'price-low';
    if (sortBy === 'price' && sortOrder === 'desc') return 'price-high';
    return 'newest';
  }

  private toSortParams(sortId: string): { sortBy: string; sortOrder: 'asc' | 'desc' } {
    if (sortId === 'price-low') return { sortBy: 'price', sortOrder: 'asc' };
    if (sortId === 'price-high') return { sortBy: 'price', sortOrder: 'desc' };
    return { sortBy: 'createdAt', sortOrder: 'desc' };
  }

  onFiltersChanged(payload: PropertyFilterPayload): void {
    this.filtersChanged$.next(payload);
  }

  onSearchSubmitted(payload: PropertyFilterPayload): void {
    this.filtersChanged$.next(payload);
  }

  onPageChange(next: number): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: next, limit: PAGE_SIZE },
      queryParamsHandling: 'merge'
    });
  }

  private applyFiltersToQuery(payload: PropertyFilterPayload): void {
    const fieldValue = (id: string): string | null => {
      const field = payload.fields.find((item) => item.id === id);
      return field?.value ?? null;
    };

    const primaryType = fieldValue('primaryType');
    const subtype = fieldValue('subtype');
    const price = fieldValue('price');
    const beds = fieldValue('beds');
    const areaRaw = fieldValue('area');
    const area =
      areaRaw && typeof areaRaw === 'string' && areaRaw.trim() !== '' ? areaRaw.trim() : null;
    const city = fieldValue('city')?.trim() || null;

    const presetPrice = this.mapPriceRange(price, payload.mode);
    const hasManualPrice =
      payload.manualMinPrice !== undefined || payload.manualMaxPrice !== undefined;
    const minPrice = hasManualPrice ? payload.manualMinPrice : presetPrice.minPrice;
    const maxPrice = hasManualPrice ? payload.manualMaxPrice : presetPrice.maxPrice;
    const purpose =
      payload.purposeOverride !== undefined
        ? payload.purposeOverride
        : payload.mode === 'buy'
          ? 'For Sale'
          : 'For Rent';

    const queryParams: Record<string, string | number | null> = {
      page: 1,
      limit: PAGE_SIZE,
      purpose,
      locationName: city || area || null,
      propertyType: !primaryType || primaryType === 'any' ? null : primaryType,
      subtype: !subtype || subtype === 'any' ? null : subtype,
      category: null,
      minPrice: minPrice ?? null,
      maxPrice: maxPrice ?? null,
      bedrooms: !beds || beds === 'any' ? null : beds,
      placeId: this.route.snapshot.queryParamMap.get('placeId'),
      isHot: this.route.snapshot.queryParamMap.get('isHot') === 'true' ? 'true' : null
    };

    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge'
    });
  }

  private mapPriceRange(
    priceId: string | null,
    mode: 'buy' | 'rent'
  ): { minPrice?: number; maxPrice?: number } {
    if (!priceId || priceId === 'any') return {};

    if (mode === 'buy') {
      if (priceId === 'low') return { minPrice: 0, maxPrice: 500000 };
      if (priceId === 'mid') return { minPrice: 500000, maxPrice: 2500000 };
      if (priceId === 'high') return { minPrice: 2500000 };
      return {};
    }

    if (priceId === 'low') return { minPrice: 0, maxPrice: 1500 };
    if (priceId === 'mid') return { minPrice: 1500, maxPrice: 3500 };
    if (priceId === 'high') return { minPrice: 3500 };
    return {};
  }
}
