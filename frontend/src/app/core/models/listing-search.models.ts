import { FilterValues } from './listing-config.models';
import { ListingPurpose } from './listing.models';

/**
 * Everything the user has chosen on the listings page.
 * It lives in the page URL (so back / refresh / shared links restore it)
 * and is turned into GET /api/properties query params by the listings page.
 */
export interface ListingSearch {
  purpose: ListingPurpose;
  placeId: string | null;
  /** Text shown in the location box. Kept in the URL only, never sent to the API. */
  locationName: string;
  /** Category name, e.g. "Homes" | "Shared" | "Plots" | "Commercial". */
  propertyType: string | null;
  /** Subtype name, e.g. "House". Belongs to `propertyType`. */
  subtype: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  /** Advanced filters from the "More filters" panel, keyed by API param name. */
  filters: FilterValues;
}

export const EMPTY_LISTING_SEARCH: ListingSearch = {
  purpose: 'For Sale',
  placeId: null,
  locationName: '',
  propertyType: null,
  subtype: null,
  minPrice: null,
  maxPrice: null,
  filters: {}
};
