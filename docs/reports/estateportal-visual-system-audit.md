# EstatePortal Visual-System and CSS Audit

**Status:** Audit complete  
**Scope:** Public-facing Angular frontend  
**Audit mode:** Read-only; no frontend source files were modified

## Executive summary

The frontend feels visually loud and inconsistent because several visual systems are active at once:

- large typography and frequent `700`/`800` weights;
- multiple card/surface systems (`section-card`, `soft-card`, `info-card`, `section-shell`, and local cards);
- several competing color families beyond the EstatePortal blue;
- large hero sections, fixed heights, and generous padding;
- Bootstrap utilities, Angular Material defaults, global overrides, and component SCSS competing for the same elements;
- context selectors and `::ng-deep` replacing explicit presentation contracts;
- duplicate or unused shared components remaining in the codebase;
- inconsistent branding: EstatePortal in the header, EasiestWorld in the footer, and LocateHome in source comments/data.

The highest-leverage improvement is design-system consolidation, not isolated page reskins.

## Application inventory

| Route | Structure | Primary risk |
|---|---|---|
| `/home` | Hero, search, hot listings, agents, app promotion | Hero/search dominates the product |
| `/listings` | Filters, optional hot carousel, results, grid, pagination | Filter and cards compete; page intro is commented out |
| `/listings/:id` | Gallery, property details, stats, amenities, videos, agent form, recommendations | Too many nested surfaces and fixed gallery height |
| `/agents` | Hero, filters, agent grid, pagination | Different density and visual language from listings |
| `/agents/:id` | Profile hero, summary, listings, information panels | Oversized hero and mixed card systems |
| `/contact` | Content shell and form card | Duplicates report form styling |
| `/report-issue` | Content shell and form card | Duplicates contact form styling |
| `/guides` | Content shell and guide cards | Cards are over-padded |
| `/privacy-policy` | Content shell and article card | Large hero/body dead space |

Routes are defined in [`app.routes.ts`](../../frontend/src/app/app.routes.ts).

## Page hierarchy findings

### Homepage

The home hero has a `40rem` minimum height and large vertical padding. It combines a full-bleed image, dark overlay, large title, subtitle, and an oversized search panel. The rest of the product does not maintain this dramatic marketing language.

Relevant files:

- [`hero-section.component.scss`](../../frontend/src/app/features/home/components/hero-section/hero-section.component.scss)
- [`home-page.component.html`](../../frontend/src/app/features/home/pages/home-page/home-page.component.html)
- [`search-panel.component.scss`](../../frontend/src/app/features/home/components/search-panel/search-panel.component.scss)

### Listings/search

The page currently renders filters, an optional hot carousel, the results toolbar, the grid, and pagination. Its intended page intro is commented out, while the filter component still contains a page-like heading. This makes the filter block both the page introduction and the control surface.

Relevant files:

- [`listings-page.component.html`](../../frontend/src/app/features/listings/pages/listings-page/listings-page.component.html)
- [`property-filters.component.html`](../../frontend/src/app/shared/ui/property-filters/property-filters.component.html)
- [`listings-grid.component.scss`](../../frontend/src/app/features/listings/components/listings-grid/listings-grid.component.scss)

### Property detail

The detail page has a valid information sequence, but the gallery is fixed at `560px` on desktop and the page stacks several card systems: stats, information, amenities, video, and contact form. The detail page also uses context selectors to restyle shared components.

Relevant files:

- [`listing-detail-shell.component.html`](../../frontend/src/app/features/listings/components/listing-detail-shell/listing-detail-shell.component.html)
- [`listing-detail-shell.component.scss`](../../frontend/src/app/features/listings/components/listing-detail-shell/listing-detail-shell.component.scss)
- [`media-gallery.component.scss`](../../frontend/src/app/shared/ui/media-gallery/media-gallery.component.scss)

### Agent directory/profile

The agent directory uses a large gradient hero, an `82px` filter command bar, and agent cards with their own icon-box, details, and animated CTA language. The profile page uses an `8rem` avatar and a large gradient profile hero. Neither page has the same density as listings.

Relevant files:

- [`agents-hero.component.scss`](../../frontend/src/app/features/agents/components/agents-hero/agents-hero.component.scss)
- [`agents-filters.component.scss`](../../frontend/src/app/features/agents/components/agents-filters/agents-filters.component.scss)
- [`agent-card.component.scss`](../../frontend/src/app/shared/ui/agent-card/agent-card.component.scss)
- [`agent-profile-shell.component.scss`](../../frontend/src/app/features/agents/components/agent-profile-shell/agent-profile-shell.component.scss)

### Content, forms, and overlays

Contact, report issue, guides, and privacy pages all use the content shell. The shell hero uses `4.5rem 0 5.5rem` padding and overlaps the body by `-2rem`. Contact and report issue duplicate card headings, error states, success states, and submit buttons.

The appointment overlay previously used a `1180px` shell, `92vh` maximum height, oversized radius, large internal panels and a developer-facing availability fallback. It is now being kept within a compact `960px`/`640px` viewport-aware shell with a persistent footer, compact scheduling region and explicit loading/error/retry states. The phone input library's Spain fallback was confirmed in its source; the booking field now disables IP/default-country guessing so it does not assume a dialing prefix when no saved number is available.

Relevant files:

- [`content-page-shell.component.scss`](../../frontend/src/app/shared/ui/content-page-shell/content-page-shell.component.scss)
- [`contact-page.component.scss`](../../frontend/src/app/features/contact/pages/contact-page/contact-page.component.scss)
- [`report-issue-page.component.scss`](../../frontend/src/app/features/report-issue/pages/report-issue-page/report-issue-page.component.scss)
- [`appointment-overlay.component.scss`](../../frontend/src/app/features/listings/components/appointment-overlay/appointment-overlay.component.scss)

## Shared-component usage matrix

| Component | Consumers | Variants/inputs | Finding | Recommended baseline |
|---|---|---|---|---|
| `ListingCardComponent` | Listings grid, carousel, agent profile | `default`, `compact`, `standalone` | Core shared card; must remain one visual language | One card baseline; variants only structural |
| `AgentCardComponent` | Agents page, home agents section | `default`, `home` | Valid variant, but internal details are heavy | Same shell, controlled home density |
| `ListingsCarouselSectionComponent` | Home, listings, detail | `variant`, `isHot`, `isFeatured`, `smallContent`, `showEyebrow` | Too many booleans combine section and presentation behavior | Separate section framing from card density |
| `PropertyFiltersComponent` | Listings page | `hero`, `toolbar` | Combines heading, controls, chips, voice, and overlay state | Keep API initially; simplify visual responsibility |
| `AgentsFiltersComponent` | Agents page | None | Duplicates property filter layout conventions | Share control tokens |
| `FilterSegmentTabsComponent` | Legacy listings toolbar | None | Overlaps `SegmentTabsComponent` | Consolidate |
| `SegmentTabsComponent` | Property filters, home search | None | Active segmented-control implementation | Establish as the baseline |
| `FilterSelectCardComponent` | Property filters, legacy toolbar | `listingPageField` | Global listing-page class leaks into Material fields | Scope density locally |
| `FilterChipGroupComponent` | Property filters, legacy toolbar | None | Uses Material internals and `!important` | Define shared chip density |
| `ContentPageShellComponent` | Guides, contact, report, privacy | `narrow`, `medium`, `wide` | Good abstraction, too much hero/body spacing | Retain and reduce density |
| `SectionHeadingComponent` | Home, detail, agents, video | `default`, `large`, action flags | Context override changes baseline | Prefer explicit density input |
| `InfoCardComponent` | Detail, agent profile, amenities, contact agent | `default`, `soft` | Overlaps `section-card` and `section-shell` | Consolidate surface primitive |
| `SectionShellComponent` | No active template consumer found | `default`, `soft`, `dark-gradient` | Likely legacy | Verify before removal |
| `ListingGridComponent` | No active template consumer found | None | Duplicates feature-level listings grid | Verify before removal |
| `CarouselSectionComponent` | No active template consumer found | None | Duplicates listing carousel abstraction | Verify before removal |
| `StatCard`, `StatTile`, `StatsPill` | Stat card active; tile/pill no active template consumer | Various | Repeated metric patterns | Consolidate active metric baseline |
| `MediaGallery`, `VideoStrip`, overlays | Detail page | Context overrides | Media controls are visually larger than needed | Align to shared overlay tokens |
| `ContactAgentFormComponent` | Detail page | Multiple label/action inputs | Valid but over-boxed | Share form baseline |
| `PaginationComponent` | Listings and agents | None | Functional but uses heavy weight | Use medium weight and shared controls |

Additional shared UI components such as `CategoryCard`, `FeatureCard`, `TestimonialCard`, `AppDownloadCard`, `InfoChip`, `PriceRangeField`, and `SocialButton` are either isolated or have no active template consumer. They should be classified before further styling.

## CSS cascade and override findings

Global rules in [`styles.scss`](../../frontend/src/styles.scss) currently win broadly over component styles:

```scss
body { font-family: var(--font-family) !important; }
.mat-icon { display: flex !important; }
.mat-mdc-form-field { width: 100%; }
```

Important cascade risks:

- global Material overrides use many `!important` declarations;
- `::ng-deep` is used by search/filter components;
- `:host-context(.listing-detail-shell)` changes shared component styling by location;
- Bootstrap utilities (`container`, `row`, `col-*`, `g-*`, `mt-*`, `py-*`) compete with local BEM styles;
- the global `.container` redefines Bootstrap’s container behavior;
- `.section-card`, `.soft-card`, and component-local card styles overlap;
- global `.sort-select` and `.listing-page-fields` hide Material internals across contexts;
- direct colors, weights, spacing, and shadows bypass tokens.

The global `.mat-icon` layout rule is especially risky because inline icons and flex icons have different baseline requirements.

## Design-token findings

Strengths:

- centralized primary blue;
- centralized typography, radius, border, shadow, and layout variables;
- semantic icon roles;
- Material theme generated from the primary palette.

Problems:

- too many accent families: green, cyan, indigo, violet, teal, amber, rose, purple, coral, warm, and mint;
- compatibility aliases are inconsistently used;
- `section-space` and `grid-gap` are defined but many pages use local values instead;
- multiple surface-white opacity tokens are used as ad hoc visual effects;
- many tokens are unused or appear to be legacy;
- hard-coded values bypass the token layer.

Do not delete tokens during implementation. Classify them as active, transitional, or legacy first.

## Typography audit

The base scale is readable, but the combination of large sizes and heavy weights is too assertive:

- body: `16px`, line-height `1.6`;
- display: up to `48px`;
- h1: up to `40px`;
- h2: up to `34px`;
- repeated `700` and `800` weights;
- negative heading letter spacing across several components.

Recommended target:

| Role | Target |
|---|---|
| Display | `40px`, weight 600 |
| Page title | `32px`, weight 600 |
| Section title | `22–24px`, weight 600 |
| Card title | `16px`, weight 600 |
| Body | `15px`, weight 400 |
| Metadata | `13–14px`, weight 500 |
| Buttons | `14–15px`, weight 600 |

Reserve `700` for badges and exceptional emphasis. Remove most `800` usage.

## Spacing, surface, and icon audit

The main spacing problem is cumulative: large hero padding, large section gaps, large card padding, tall controls, and large footer spacing stack together.

Recommended spacing scale:

```text
4px, 8px, 12px, 16px, 24px, 32px, 48px, 64px only for major hero separation
```

Recommended surface model:

1. page background;
2. white card surface;
3. muted soft surface.

Use borders by default and shadows only for menus, overlays, and deliberate elevated surfaces.

Recommended icon model:

- remove global icon layout behavior;
- use explicit inline/flex icon classes;
- assign semantic colors at component boundaries;
- reserve bright accents for meaningful status, not decoration.

## Responsive audit

The code uses `479`, `575`, `767`, `991`, `1199`, `1200`, and Bootstrap breakpoints. This creates inconsistent transitions between pages.

Recommended contract:

- mobile: `<576px`;
- tablet: `576–991px`;
- desktop: `992–1199px`;
- wide desktop: `1200px+`.

Known risks:

- the home hero consumes too much of a 1366×768 viewport;
- the detail gallery is fixed at `560px` on desktop;
- agent skeletons use a fixed `24rem` height;
- content shell heroes remain tall on mobile;
- filters stack into long vertical forms;
- multiple component systems use different mobile breakpoints.

## Prioritized issues

### P0 — product-wide

- consolidate typography and weight usage;
- define one surface/card baseline;
- reduce hero heights and major padding;
- resolve brand identity mismatch;
- establish one breakpoint system;
- remove global icon layout override;
- reduce global `!important` usage.

### P1 — shared components

- consolidate card/surface primitives;
- consolidate segmented tabs and filter controls;
- normalize Material form-field density;
- standardize listing and agent cards;
- replace context selectors with explicit presentation contracts.

### P2 — page-level

- reduce home hero/search footprint;
- restore listings page intro and clarify filter ownership;
- reduce detail gallery and nested cards;
- align agent page rhythm with listings;
- reduce content-shell hero/body overlap;
- simplify contact/report, guide, and appointment layouts.

### P3 — polish

- classify unused tokens/components;
- remove dead imports and commented routes;
- correct encoding issues such as `â€”`;
- standardize hover shadows, focus rings, and icon colors.

## Recommended target design system

```text
Content max-width: 1280–1360px
Gutters: 16px mobile, 24px tablet, 32px desktop
Standard section spacing: 32px
Major section spacing: 48px
Card gap: 16px
Control gap: 12px
```

Use one primary blue, one neutral text scale, one border scale, one success, one warning, one error, and one property accent. Keep variants structural rather than brand-specific.

## Exact files recommended for change

### Global system

- [`styles.scss`](../../frontend/src/styles.scss)
- [`header.component.scss`](../../frontend/src/app/shared/ui/header/header.component.scss)
- [`footer-section.component.scss`](../../frontend/src/app/shared/ui/footer-section/footer-section.component.scss)
- [`content-page-shell.component.scss`](../../frontend/src/app/shared/ui/content-page-shell/content-page-shell.component.scss)
- [`section-heading.component.scss`](../../frontend/src/app/shared/ui/section-heading/section-heading.component.scss)
- [`section-shell.component.scss`](../../frontend/src/app/shared/ui/section-shell/section-shell.component.scss)
- [`info-card.component.scss`](../../frontend/src/app/shared/ui/info-card/info-card.component.scss)

### Shared controls/cards

- [`listing-card.component.scss`](../../frontend/src/app/shared/ui/listing-card/listing-card.component.scss)
- [`agent-card.component.scss`](../../frontend/src/app/shared/ui/agent-card/agent-card.component.scss)
- [`filter-chip-group.component.scss`](../../frontend/src/app/shared/ui/filter-chip-group/filter-chip-group.component.scss)
- [`filter-segment-tabs.component.scss`](../../frontend/src/app/shared/ui/filter-segment-tabs/filter-segment-tabs.component.scss)
- [`segmented-tabs.component.scss`](../../frontend/src/app/shared/ui/segmented-tabs/segmented-tabs.component.scss)
- [`filter-select-card.component.scss`](../../frontend/src/app/shared/ui/filter-select-card/filter-select-card.component.scss)
- [`sort-dropdown.component.scss`](../../frontend/src/app/shared/ui/sort-dropdown/sort-dropdown.component.scss)
- [`pagination.component.scss`](../../frontend/src/app/shared/ui/pagination/pagination.component.scss)
- [`contact-agent-form.component.scss`](../../frontend/src/app/shared/ui/contact-agent-form/contact-agent-form.component.scss)

### Page-level follow-up

- home hero/search/page styles;
- listings page/grid/filter/result styles;
- detail shell/gallery/appointment styles;
- agents hero/filter/page/profile styles;
- content page, guides, contact, and report styles.

## Files to protect from visual-only changes

Unless a functional issue is found, do not change:

- [`listing.models.ts`](../../frontend/src/app/core/models/listing.models.ts)
- [`agent.model.ts`](../../frontend/src/app/core/models/agent.model.ts)
- [`listings.service.ts`](../../frontend/src/app/features/listings/services/listings.service.ts)
- [`agents.service.ts`](../../frontend/src/app/features/agents/services/agents.service.ts)
- [`map-api-property-to-detail-vm.ts`](../../frontend/src/app/features/listings/utils/map-api-property-to-detail-vm.ts)
- [`property-image-url.util.ts`](../../frontend/src/app/features/listings/utils/property-image-url.util.ts)
- [`app.routes.ts`](../../frontend/src/app/app.routes.ts)
- [`listings.routes.ts`](../../frontend/src/app/features/listings/listings.routes.ts)
- [`theme-colors.scss`](../../frontend/src/styles/_theme-colors.scss)

## Phased implementation plan

1. Capture baseline screenshots and computed styles.
2. Consolidate global tokens and typography.
3. Consolidate surfaces, cards, controls, and icon behavior.
4. Normalize shared listing/agent/media components.
5. Normalize page shells and responsive breakpoints.
6. Simplify forms, overlays, and booking flow.
7. Remove or classify dead components and legacy styles.
8. Run visual regression checks across all routes and target viewports.

