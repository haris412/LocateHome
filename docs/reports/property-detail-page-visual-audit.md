# Property Detail Page Visual Audit

## Scope

Audited the current property detail shell, detail page, gallery, media overlays,
stats, information cards, amenities, section headings, videos, contact form,
global tokens and Material overrides. The agent/contact subtree and similar
properties carousel are preserved as excluded areas.

## Findings

- `listing-detail-shell` already uses the shared `.container` and an 8/4
  Bootstrap desktop split, which is close to the required 66/34 composition.
- The utility row is functional but visually heavy: purpose/status chips and
  share/save controls all use bordered surfaces and 700-weight text.
- The gallery uses the reusable `MediaGalleryComponent`; its desktop primary
  height is fixed at 460px. This is valid for large screens but pushes the
  identity block down on laptop-sized viewports.
- The identity block uses an `h4`-sized title with weight 800. Price, address
  and map action are not grouped as a deliberate property summary.
- `StatCardComponent` renders four independent bordered surfaces. Its detail
  `host-context(.listing-detail-shell)` rule increases the minimum height,
  reinforcing a dashboard/KPI appearance.
- Description is wrapped in `InfoCardComponent`, creating a large bordered
  surface around ordinary property copy.
- `AmenitiesGridComponent` nests every amenity in a compact `InfoCard`, causing
  repeated borders and card chrome instead of one scannable amenity group.
- `SectionHeadingComponent` has a detail host-context rule that reduces headings
  to `h5` sizing. This context is broad enough to include the agent subtree.
- `VideoStripComponent` has controlled media and existing overlay behavior, but
  its detail-specific heading/card sizing can be tightened through the main
  content scope without changing shared behavior elsewhere.
- Global Material overrides establish 48px single-line fields, shared surface,
  border, typography and semantic icon tokens. The detail redesign should reuse
  these tokens rather than adding page-wide colors.
- Semantic icon utilities already exist for location, communication,
  specification/property, favourite and navigation roles.

## Reuse and impact assessment

- Reuse unchanged: `MediaGalleryOverlayComponent`,
  `VideoGalleryOverlayComponent`, `ContactAgentFormComponent`, and
  `ListingsCarouselSectionComponent` internals.
- Safe detail-specific composition: the shell template and shell styles, plus
  the amenities component markup because it is used by this detail shell.
- Any shared-component detail rules will be scoped to the new
  `.listing-detail-shell__main-content` ancestor so the agent profile and
  contact section do not inherit property-content styling.

## Implementation direction

- Keep the shared container, gallery behavior, agent sidebar and similar
  properties component.
- Tighten utility controls and gallery height responsively.
- Create a strong title/price/location summary with a compact map link.
- Replace stat-card presentation with one coherent specification strip.
- Make description a readable content section rather than a dashboard card.
- Render amenities as compact semantic rows in a responsive grid.
- Keep videos as the existing reusable strip and overlay, with restrained
  detail-page sizing.

## Implemented decisions

- Kept the shared container and Bootstrap 8/4 desktop structure, adding a
  scoped `listing-detail-shell__main-content` boundary for property-content
  styling.
- Tightened utility controls and reduced the desktop gallery from 460px to
  420px while retaining the existing image and overlay behavior.
- Raised the identity hierarchy with a 26–30px title, primary-colored 28–32px
  price, wrapped location row, semantic location icon and compact map link.
- Replaced the stat-card dashboard presentation with one bordered
  specification strip and responsive two-column fallback.
- Removed the description’s unnecessary nested info-card surface.
- Reworked amenities into a compact semantic grid with 3/2/1-column responsive
  behavior and existing property icon tokens.
- Removed the repeated purpose badge from the gallery; Featured, Hot and Video
  Tour states remain available where meaningful.
- Preserved the contact/agent component internals, video/gallery overlays and
  similar-properties component internals.

## Validation

- `git diff --check`: passed.
- `npx ng build --optimization=false`: Angular compilation completed without
  template or TypeScript errors, but the command exits on the existing initial
  bundle-size budget (6.17MB vs 4MB).
- `npx ng test --watch=false --browsers=ChromeHeadless`: did not produce a
  completion result in this environment and was stopped after hanging during
  browser-bundle setup.
- Browser visual inspection and screenshots could not be completed because the
  browser access host was unavailable on retry. No screenshot is claimed.

## Revision 2: composition and badge consolidation

- The identity header now appears before the gallery and contains the shared
  purpose badge, title, location and map action. Price and specifications now
  begin the two-column property overview below the gallery.
- Specifications no longer use a single bordered dashboard strip. They are a
  natural property-information group with semantic icons, values, labels and
  restrained separators, collapsing to two columns on smaller screens.
- Description, amenities and videos now share the same editorial section flow
  with dividers and consistent heading rhythm. A single video receives a
  larger landscape presentation while the existing strip and overlay behavior
  remain unchanged.
- Added `PropertyBadgeComponent` as the shared semantic badge primitive for
  purpose, promotional, verification, lifecycle and media treatments. Listing
  cards and media galleries use it without changing their structure or
  interactions.
- Badge tokens now map Sale to primary blue, Rent to teal, Featured to amber,
  Hot to restrained coral, and media badges to a dark overlay treatment.
  Existing status and verification data are preserved.

## Revision 2 validation

- `git diff --check`: passed.
- `npx ng build --optimization=false`: Angular compilation completed without
  template or TypeScript errors; the command still exits on the existing
  initial bundle-size budget (6.18MB vs 4MB), plus existing SCSS budget
  warnings.
- Browser inspection and screenshots remain unavailable because the browser
  access host is down. Responsive visual acceptance is therefore pending
  screenshot review; no visual validation is claimed from compilation alone.

## Revision 3: background and section surfaces

- Reused the existing `--surface-page` token for the public application
  background and lightened it from `rgb(244, 246, 249)` to `rgb(248, 249, 251)`.
  The token is consumed by public content shells and the agents pages; dark
  footer, overlays and white content surfaces remain separate tokens.
- Refined the shared `--border-soft` token to `rgb(226, 230, 235)` so white
  sections remain visibly separated against the lighter page background.
- Added one detail-shell section-surface treatment: white background, subtle
  border, existing medium radius and compact responsive padding. It is used by
  the commercial overview, description, amenities and video sections only.
- The commercial overview combines price and specifications in one surface,
  with a horizontal divider below the price and no individual specification
  cards. Missing stats continue to collapse through the existing view model.
- Amenities retain their responsive grid and data contract, with a restrained
  semantic property-color icon container rather than individual amenity cards.

## Revision 3 validation

- `git diff --check`: passed; only the repository's existing CRLF normalization
  warning for the amenities stylesheet remains.
- The approved gallery, property identity, agent/contact component, similar
  properties component and shared listing-card structure were not redesigned.
- Browser viewport and computed-style inspection remain pending because the
  browser access host is unavailable. No screenshot acceptance is claimed.

## Revision 4: badge treatment

- Standardized the shared `PropertyBadgeComponent` with opaque semantic
  surfaces, matching borders and foreground colors, plus recognizable icons:
  Sale/sell, Rent/key, Featured/star, Hot/fire, Verified, and media/video.
- Added same-family hover states for purpose, promotional, neutral and media
  badges. No badge background relies on transparency.
- Applied the treatment through the existing detail, gallery and listing-card
  consumers without changing their layout or behavior.

## Revision 5: global navbar interaction states

- Refined `HomeHeaderComponent`'s existing `.home-header__nav-link` selectors
  without changing the header structure, container width, logo or responsive
  breakpoints.
- Reused `--primary-subtle`, `--primary-soft`, `--primary`, `--primary-hover`,
  `--primary-pressed`, `--border-soft`, `--radius-md` and the existing global
  focus outline convention. Navigation links now use neutral typography,
  12px horizontal padding, 8px vertical padding, 6px radius, 150ms color and
  background transitions, and no underline indicator.
- Active links use a light primary-tinted surface and medium weight. Hover and
  pressed states use stronger token-based tints without transforms or layout
  changes. Login now has the same restrained text-button interaction; Add
  property retains its filled primary treatment and inherits icon color.
- Buy/Rent activity now reads the parsed `purpose` query parameter through
  `Router.parseUrl`, preventing both links from appearing active when their
  shared `/listings` route uses different query parameters. Mobile links use
  the same active-state logic while preserving the existing mobile menu.

## Revision 5 validation

- Angular compilation produced no template or TypeScript errors; the build
  still reports the existing initial bundle budget failure (6.18MB vs 4MB).
- `git diff --check`: passed, with the repository's existing CRLF normalization
  warning for the amenities stylesheet.
- Browser hover, focus and viewport screenshots remain unavailable because the
  browser access host is down; visual acceptance is pending live inspection.

## Revision 6: agent profile alignment

- Compared the agent profile shell markup and SCSS with the listing-detail
  composition. Replaced its gradient hero and nested `InfoCard` surfaces with
  the same near-white page background, white bordered sections, compact radius,
  restrained spacing and editorial section hierarchy.
- Preserved agent data, call/email actions, avatar fallback, active-listing
  behavior and listing-card structure. No agent service, contact contract or
  routing behavior changed.
- Reused `PropertyBadgeComponent` for Verified, `InfoChipComponent` for
  specialties, `SectionHeadingComponent` for section headings,
  `StatCardComponent` for the compact stats group and `ListingCardComponent`
  for active listings. Scoped shared stat/heading refinements through the
  existing `.agent-profile-shell` context selectors.
- Aligned identity typography and semantic icon roles with the property-detail
  page: dark title hierarchy, primary role label, location/rating metadata,
  property-colored statistics and consistent action controls.

## Revision 6 validation

- Angular compilation produced no template or TypeScript errors; the existing
  initial bundle budget remains exceeded at 6.18MB vs 4MB.
- `git diff --check`: passed, with the existing CRLF normalization warning for
  the amenities stylesheet.
- Browser screenshots and computed-style review remain unavailable because the
  browser access host is down.

## Revision 7: reusable agent controls and information deduplication

- Renamed the property-specific `PropertyBadgeComponent` to the reusable
  `SemanticBadgeComponent` (`app-semantic-badge`) and updated all consumers:
  listing cards, media gallery, listing detail and agent profile.
- Kept agent profile stats as one combined icon/value/label bar for compact
  scanning on narrow screens. Reused the existing `StatCardComponent` with a
  scoped shell layout rather than adding new stat markup.
- Removed duplicated rating/review metadata from the hero, repeated agency and
  service-area rows from professional information, and repeated phone/email
  rows from the details list. Existing primary contact actions remain intact.
- Reused `InfoChipComponent` for specialties and matched the listing-detail
  topbar treatment for Back to agents and Report profile controls.

## Revision 7 validation

- Angular compilation produced no template or TypeScript errors; the existing
  bundle budget remains exceeded at 6.18MB vs 4MB.
- `git diff --check`: passed, with the existing line-ending normalization
  warning for documentation/amenities files.

## Revision 8: avatar geometry and profile controls

- Added shared avatar geometry tokens (`--avatar-radius`, `--avatar-size-xs`,
  `--avatar-size-sm`, `--avatar-size-lg`) and applied square `1:1` media with
  the same soft-corner radius to agent cards, contact-agent, testimonials and
  the agent profile. Full circular avatar treatments were removed; unrelated
  circular action controls remain unchanged.
- Matched Agent Profile's Back to agents control to the listing-detail Back to
  listings treatment: transparent text link, primary navigation color, no
  bordered button shell and the same focus behavior.
- Restored Professional information with non-duplicated Agency and Service
  area rows plus the remaining unique profile metadata. Agency/service area
  no longer repeat in the hero; contact phone/email remain represented by the
  hero actions.

## Revision 9: compact public agent profile

- Recomposed `AgentProfileShellComponent` into one consolidated white bordered
  header: identity and professional metadata on the left, direct phone/email
  links on the right, and a compact statistics bar below. Removed the separate
  statistics container and professional-information sidebar.
- Preserved actual contact values and native `tel:`/`mailto:` links, hiding
  unavailable rows. Removed redundant call/email buttons because the visible
  links provide the same contact behavior.
- Kept existing portrait fallback, verification badge, biography, specialties,
  listing navigation and empty-listing behavior. Active listings now use the
  full available content width while retaining `ListingCardComponent`.
- Added explicit stat formatting so unavailable values show `—`, zero values
  remain zero, and ratings show `Not rated` when no reviews exist.

## Revision 9 validation

- Angular compilation produced no template or TypeScript errors; the existing
  initial bundle budget remains exceeded at 6.18MB vs 4MB.
- Browser inspection, contact-link interaction and responsive screenshots
  remain pending because the browser access host is unavailable.
