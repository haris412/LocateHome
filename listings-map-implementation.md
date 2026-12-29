# Listings Map Implementation

Status: implemented current-page map mode; server-side viewport search remains blocked/unverified.

## Architecture

The existing `ListingsPageComponent` remains the only listings result store and
the existing `ListingsService.getListings()` request remains the only source of
cards and markers. Map mode is a view of the current paginated response, not a
second search or marker endpoint.

Reused components:

- `PropertyFiltersComponent` for the existing URL-driven toolbar.
- `ListingsResultsHeaderComponent` for sorting and the Grid/Map toggle.
- `ListingsGridComponent` and `ListingCardComponent` for property results.
- `PaginationComponent` for the same paginated result set.
- Existing image URLs, price strings, favorite actions, and detail navigation.

Added:

- `frontend/src/app/features/listings/components/listings-map/` — browser-only,
  dynamically imported Leaflet map with markers, grouped overlaps, and compact
  previews.
- `frontend/src/app/features/listings/utils/coordinates.util.ts` — reusable
  coordinate validation and six-decimal grouping key.
- `frontend/src/app/features/listings/utils/coordinates.util.spec.ts` — unit
  coverage for valid, missing, invalid, out-of-range, suspicious, and grouped
  coordinates.

## Coordinates and data quality

`ListingsApiProperty` now consumes optional top-level `latitude` and `longitude`
numbers. The existing mapping pipeline validates both values before copying
them to `ListingItem`.

Rejected marker coordinates are missing values, non-numeric values, non-finite
values, out-of-range values, and `(0, 0)`. Rejected properties remain ordinary
listing results and are reported in the map availability message. No city,
neighborhood, map-link, random-offset, or geocoded substitute is generated.

The manually inspected sample reports two Lahore-addressed properties whose
coordinates correspond to Karachi. The implementation does not correct or
silently remove those records. Initial fitting avoids zooming to a country-wide
view when the current page has an unusually wide coordinate span; all valid
markers remain available.

## Leaflet

Dependencies:

- `leaflet@1.9.4`
- `@types/leaflet`

Leaflet is dynamically imported only after the map component is rendered in a
browser. The map is SSR-safe, has a configurable environment tile URL,
attribution, initial center, and zoom limits. Leaflet CSS is included globally
from `angular.json`. The configured default is OpenStreetMap with visible
attribution; production tile-provider policy should be reviewed before launch.

The map removes markers, listeners, popups, and the Leaflet instance on destroy.
Leaflet marker styles are global but scoped under `.listings-map`, because
Leaflet-generated DOM is outside Angular component-style encapsulation. The map
calls `invalidateSize()` after initialization and uses a sticky desktop map
with a separate full-width mobile Map view.

## Markers and interaction

Only valid coordinates from the current page render. `L.divIcon` price markers
use the existing formatted price string, escaped before insertion. Properties
sharing the same or effectively identical coordinate to five decimal places are represented by one
marker with a count and previous/next preview controls; no artificial offsets
are introduced.

Marker hover/selection and card hover share `hoveredPropertyId` and
`selectedPropertyId` state in `ListingsPageComponent`. Marker clicks open a
compact preview from current-page data only. Preview navigation uses the
existing `/listings/:id` route and never calls the detail endpoint.

## Pagination and geographic search

Pagination, sorting, and ordinary filters continue through the existing URL and
`ListingsService` pipeline. Changing page replaces both cards and markers,
preserves the existing filters/sort, and clears a selection that is no longer
on the page. The map does not automatically refit when pagination changes.

The repository contains no verified bounding-box, radius, latitude-range, or
viewport query contract, and live backend verification was unavailable in the
prior audit. Therefore, pan/zoom does not send fabricated geographic parameters
and no unsupported “search this area” control is presented. The minimum future
contract is an extension of `GET /api/properties` that validates bounds, applies
them with existing filters before sorting/pagination, returns an accurate
filtered total, and preserves the existing response shape.

## Responsive behavior

- Grid mode preserves the existing listing layout.
- Desktop Map mode uses a two-column cards/map split with a sticky map.
- Mobile Map mode hides the card column and uses the available content area;
  the existing header toggle returns to Grid mode.
- Portrait tablet widths use mutually exclusive Listings/Map views. Landscape
  tablet split mode uses one card per row from 1024–1279px; wider desktop keeps
  at most two cards per row.
- Narrow screens show a thumb-reachable floating Show map/Show listings control
  with safe-area spacing. Map previews become bottom-aligned compact previews
  above that control, while desktop previews remain marker-relative.
- Existing toolbar, filters, sorting, pagination, favorites, and navigation are
  unchanged outside the map view.

View-only toggles do not navigate or issue another listings request. The parent
retains the current Leaflet center/zoom and restores the previous listing scroll
position when returning to Listings view.

## Layout and marker correction pass

The compressed-card issue was caused by retaining the ordinary four-column grid
inside the first half of a split layout. Map mode now expands only its own page
container, uses a responsive 45/55 split, and constrains the map-mode cards to
two columns with a container query that collapses to one usable card per row.
Ordinary Grid mode is unchanged.

The unstyled marker issue was caused by Leaflet-generated DOM sitting outside
Angular's emulated component-style attribute scope. Marker rules now live in
global styles scoped under `.listings-map`, including explicit pill sizing,
surface, border, shadow, hover, and selected states. The count indicator is
anchored at the top right so it does not overlap Leaflet zoom controls.

Map height now uses dynamic viewport units with a usable minimum and remains
sticky on desktop. Wide initial coordinate spans use a median-centered bounded
fallback instead of fitting surrounding countries; no valid marker is removed.
Near-identical coordinates are grouped at five-decimal precision for marker
legibility without changing stored positions.

## Verification

- `npm.cmd run build`: passed. Existing warnings remain for the unused home
  valuation import, existing CSS/bundle budgets, existing CommonJS usage, and
  Leaflet CommonJS packaging.
- Coordinate utility tests were added. The full Karma run reaches browser-bundle
  generation but fails on pre-existing unrelated repository issues: a missing
  `listing-detail.mock`, stale `FilterSelectCardComponent` and
  `SegmentTabsComponent` spec imports, and missing `TestimonialItem`/
  `StatPillItem` model exports.
- No screenshot capture was performed because no browser session was available.

The initial viewport fits a compact current-page set. If the coordinate span is
too wide, it starts at the median coordinate with a bounded zoom instead of
zooming out to surrounding countries; no marker is discarded. The known
Lahore/Karachi coordinate mismatch remains documented and uncorrected.

Map previews are positioned from the selected marker's Leaflet container point,
clamped inside the map, and repositioned after map movement or resize. They no
longer use a fixed bottom-corner position.

Remaining release blockers are backend viewport-filter verification, tile
provider policy/production configuration, and browser-level responsive and
interaction validation with authorized live data.
