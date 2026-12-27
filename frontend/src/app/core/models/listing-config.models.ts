/**
 * Shapes returned by GET /api/listing-config.
 * The filter list drives the "More filters" panel, so the frontend never hardcodes it.
 */

export interface PropertyCatalogSubtype {
  _id: string;
  name: string;
  slug: string;
}

export interface PropertyCatalogCategory {
  _id: string;
  name: string;
  slug: string;
  subtypes: PropertyCatalogSubtype[];
}

/** An amenity such as "Wi-Fi" or "Furnished"; sent to the API by `slug`. */
export interface ListingFeature {
  _id: string;
  name: string;
  slug: string;
  position: number;
}

interface FilterDefinitionBase {
  /** Stable id, e.g. "bedrooms". Also used to build the label shown to the user. */
  key: string;
  /** Category slugs this filter applies to, e.g. ["homes", "shared"]. */
  categories: string[];
}

/** Two number inputs → `min` and/or `max` query params. */
export interface RangeFilterDefinition extends FilterDefinitionBase {
  type: 'range';
  min: string;
  max: string;
  bounds?: { min: number; max: number };
}

/** "Any / 1+ / 2+ / 3+ / 4+" → `param`. */
export interface MinFilterDefinition extends FilterDefinitionBase {
  type: 'min';
  param: string;
}

/** Dropdown of `options` → `param`. */
export interface EnumFilterDefinition extends FilterDefinitionBase {
  type: 'enum';
  param: string;
  options: string[];
}

/** Any / Yes / No → `param=true` or `param=false`. */
export interface BoolFilterDefinition extends FilterDefinitionBase {
  type: 'bool';
  param: string;
}

/** Checkbox list of features → comma-separated slugs in `param`. */
export interface FeaturesFilterDefinition extends FilterDefinitionBase {
  type: 'features';
  param: string;
}

export type ListingFilterDefinition =
  | RangeFilterDefinition
  | MinFilterDefinition
  | EnumFilterDefinition
  | BoolFilterDefinition
  | FeaturesFilterDefinition;

/**
 * Selected advanced filters, keyed by API query param name.
 * Example: `{ minBedrooms: '2', features: 'wifi,furnished', occupancy: 'Private' }`.
 * A filter that is not set is simply absent.
 */
export type FilterValues = Record<string, string>;

export interface ListingConfig {
  catalog: { categories: PropertyCatalogCategory[] };
  features: ListingFeature[];
  /** May be missing on older API versions — treat as "no advanced filters". */
  filters?: ListingFilterDefinition[];
}

export interface ListingConfigApiResponse {
  success: boolean;
  data: ListingConfig;
}
