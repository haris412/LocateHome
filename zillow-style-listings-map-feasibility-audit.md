# Zillow-Style Listings Map Feasibility Audit — Implementation Addendum

The public frontend now consumes the confirmed top-level API fields
`latitude?: number | null` and `longitude?: number | null` through the existing
`ListingsApiProperty` → `ListingItem` mapping pipeline.

The implementation is ready for a current-page interactive map: it validates
coordinates, keeps missing-coordinate properties in ordinary results, renders
only current-page markers, groups identical positions, and reuses the existing
listing response for cards and previews.

The live backend’s viewport-filtering capability remains unverified. No
`north`, `south`, `east`, `west`, `bounds`, radius, or latitude/longitude range
parameters were assumed or added. Geographic search therefore remains disabled
until the existing `GET /api/properties` contract is verified to filter before
pagination and return accurate filtered totals.

Known data-quality evidence remains unchanged: the inspected sample contained
13 published properties, 10 numeric-coordinate properties, 3 without
coordinates, 5 rounded coordinate positions, overlapping positions, and two
Lahore-addressed records with Karachi-like coordinates. Those locations are
not corrected or claimed to be exact.

For implementation details, see [listings-map-implementation.md](listings-map-implementation.md).
