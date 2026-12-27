import { FilterValues, ListingFeature, ListingFilterDefinition } from './listing-config.models';

export type FilterMode = 'buy' | 'rent';

export interface FilterTabItem {
  id: FilterMode;
  label: string;
}

export interface FilterOption {
  id: string;
  label: string;
}

export interface FilterSelectConfig {
  id: string;
  label: string;
  icon?: string;
  placeholder: string;
  value: string | null;
  options: FilterOption[];
  /** When set, filter-select renders GeoNames / Overpass widgets instead of mat-select. */
  locationRole?: 'city' | 'area';
}

export interface FilterChipItem {
  id: string;
  label: string;
  icon?: string;
  selected?: boolean;
}

export interface SortOption {
  id: string;
  label: string;
}

/** What the "More filters" drawer needs to render. */
export interface MoreFiltersOverlayData {
  /** Filters that apply to the selected category (price excluded — it lives in the toolbar). */
  filters: ListingFilterDefinition[];
  features: ListingFeature[];
  /** Subtypes of the selected category; empty when no category is selected. */
  subtypeOptions: FilterOption[];
  subtype: string | null;
  values: FilterValues;
}

export interface MoreFiltersOverlayResult {
  subtype: string | null;
  values: FilterValues;
}
