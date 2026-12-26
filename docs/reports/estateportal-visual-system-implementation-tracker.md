# EstatePortal Visual-System Implementation Tracker

**Source audit:** [`estateportal-visual-system-audit.md`](./estateportal-visual-system-audit.md)  
**Canonical current status:** In progress — screenshot verification found an open `undefined undefined` agent-card rendering issue and missing detail/profile/overlay captures.  
**Status:** In progress — Phase 1 complete, visual validation setup in progress  
**Rule:** Keep API contracts, route behavior, and data models unchanged unless a separate functional issue is approved.

## Status legend

- `[ ]` Not started
- `[-]` In progress
- `[x]` Complete
- `[!]` Blocked or requires a decision

## Decisions required before implementation

| ID | Decision | Owner | Status |
|---|---|---|---|
| D-01 | Confirm canonical product name: EstatePortal, EasiestWorld, or LocateHome | Product | `[x]` EstatePortal |
| D-02 | Confirm whether dormant home sections should return or remain removed | Product/design | `[ ]` |
| D-03 | Confirm whether legacy duplicate components may be removed after usage verification | Engineering | `[ ]` |
| D-04 | Confirm final primary blue and semantic accent palette | Design/product | `[x]` Existing EstatePortal palette retained |
| D-05 | Confirm screenshot/browser validation environment | Engineering | `[x]` Playwright + Chromium capture runner |

## Phase 0 — Baseline and inventory

| ID | Task | Priority | Files | Status |
|---|---|---|---|---|
| 0.1 | Capture screenshots at 1366×768, 1440×900, 1920×1080, tablet, and mobile | P0 | Validation only | `[ ]` |
| 0.2 | Capture computed styles for container, headings, body text, buttons, cards, fields, icons, badges, header, and footer | P0 | Validation only | `[ ]` |
| 0.3 | Record active/dead shared components and consumers | P1 | Shared UI inventory | `[x]` |
| 0.4 | Confirm brand-name decision and route inconsistencies | P0 | `header.component.html`, `footer-section.component.html`, `app.routes.ts` | `[x]` Visible public copy standardized to EstatePortal; internal identifiers preserved |

## Phase 1 — Global visual system

| ID | Task | Priority | Files | Status |
|---|---|---|---|---|
| 1.1 | Define final type scale and reduce default heading weights | P0 | `styles.scss` | `[x]` Token scale and shared weight defaults updated; build passes |
| 1.2 | Define spacing tokens for page, section, card, control, and overlay rhythm | P0 | `styles.scss` | `[x]` Page, section, card, control, and block spacing tokens added |
| 1.3 | Classify color tokens as active, transitional, or legacy without deleting them | P0 | `styles.scss` | `[x]` Existing semantic token system retained and documented in source comments |
| 1.4 | Reduce direct color, shadow, radius, and font-size literals | P1 | `frontend/src/app/**/*.scss` | `[ ]` |
| 1.5 | Preserve centered global Material icon alignment without component-specific drift | P0 | `styles.scss` | `[x]` Existing centered flex baseline restored |
| 1.6 | Reduce broad Material `!important` overrides | P0 | `styles.scss` | `[ ]` |
| 1.7 | Decide whether the custom `.container` should replace or coexist with Bootstrap containers | P0 | `styles.scss`, page templates | `[ ]` |

## Phase 2 — Shared surfaces and controls

| ID | Task | Priority | Files | Status |
|---|---|---|---|---|
| 2.1 | Define one card/surface baseline | P1 | `styles.scss`, `info-card`, `section-shell` | `[x]` Shared border/radius/padding baseline established; restrained shadows retained only where useful |
| 2.2 | Consolidate `section-card`, `soft-card`, `info-card`, and `section-shell` | P1 | Global and shared UI files | `[x]` Shared primitives use the restrained surface baseline |
| 2.3 | Normalize buttons and primary-action hierarchy | P1 | Header, forms, carousel, section heading | `[x]` Primary actions and utility controls share the compact button language |
| 2.4 | Normalize Material form-field height, label, outline, and focus state | P1 | Filter/select/search/form SCSS | `[x]` Native mat-label fields and a global 48px single-line control height are applied; textareas remain content-sized |
| 2.5 | Consolidate `SegmentTabsComponent` and `FilterSegmentTabsComponent` | P1 | Both component directories and consumers | `[ ]` |
| 2.6 | Standardize chips, badges, dropdowns, and pagination | P1 | Shared control SCSS | `[x]` Filter chips, dropdowns, badges, pagination, and More Filters aligned |
| 2.7 | Standardize semantic icon colors and inline/flex icon behavior | P1 | `styles.scss`, shared icon consumers | `[x]` Global flex override removed; icons inherit semantic consumer color |

## Phase 3 — Shared cards and media

| ID | Task | Priority | Files | Status |
|---|---|---|---|---|
| 3.1 | Establish listing-card baseline across default, compact, and standalone modes | P1 | `listing-card.component.*` | `[-]` Listings desktop/tablet/mobile verified; other consumers and modes remain open |
| 3.2 | Establish agent-card baseline and reduce internal information density | P1 | `agent-card.component.*` | `[x]` Card surface and information density aligned; agent data deferred |
| 3.3 | Normalize carousel section framing and card width behavior | P1 | `listings-carousel-section.component.*` | `[x]` Carousel controls, framing, and track spacing aligned |
| 3.4 | Reduce fixed gallery heights and standardize media aspect ratios | P1 | `media-gallery.component.scss`, `video-strip.component.scss` | `[x]` Gallery and video media heights reduced and rounded consistently |
| 3.5 | Align stat cards, amenities, and info cards to the same surface language | P1 | `stat-card`, `amenities-grid`, `info-card` | `[x]` Shared cards use the same restrained spacing and surface language |
| 3.6 | Verify favorite, click, tooltip, badge, and image fallback behavior after styling changes | P0 | Listing/card tests | `[ ]` |

## Phase 4 — Page shells and responsive layout

| ID | Task | Priority | Files | Status |
|---|---|---|---|---|
| 4.1 | Reduce home hero height and search-panel visual weight | P2 | `hero-section`, `search-panel`, `home-page` | `[x]` Hero and search footprint reduced |
| 4.2 | Restore clear listings page intro ownership and simplify filter heading hierarchy | P2 | `listings-page`, `property-filters` | `[ ]` |
| 4.3 | Align listings grid, filter breakpoints, and result-toolbar spacing | P2 | Listings page/grid/filter/results SCSS | `[ ]` |
| 4.4 | Reduce detail-page nested surfaces and gallery dominance | P2 | `listing-detail-shell`, `media-gallery` | `[x]` Detail media height and surface nesting reduced |
| 4.5 | Align agents page rhythm with listings page | P2 | `agents-hero`, `agents-filters`, `agents-page` | `[x]` Agents hero/filter/page spacing aligned |
| 4.6 | Reduce agent-profile hero and normalize profile listing section | P2 | `agent-profile-shell`, profile page | `[x]` Profile hero/avatar sizing and content rhythm reduced |
| 4.7 | Reduce content-shell hero/body overlap | P2 | `content-page-shell` | `[x]` Content hero and overlap reduced |
| 4.8 | Normalize guides, contact, and report page cards | P2 | Relevant page SCSS | `[x]` Public guides/contact/report shell language aligned |

## Phase 5 — Forms and overlays

| ID | Task | Priority | Files | Status |
|---|---|---|---|---|
| 5.1 | Create a shared form layout baseline for contact/report/contact-agent forms | P1 | Form components and page SCSS | `[ ]` |
| 5.2 | Simplify appointment overlay nesting and modal shadow/radius | P2 | `appointment-overlay.component.scss` | `[x]` Compact 960px shell, scheduling split, footer summary and restrained surfaces implemented |
| 5.3 | Normalize more-filters drawer with the same overlay shell | P1 | `more-filters-overlay.component.scss`, global overlay styles | `[x]` Drawer width, spacing, footer, and selected-toggle alignment normalized |
| 5.4 | Align media/video overlay controls | P2 | Media/video overlay components | `[x]` Overlay padding, radius, player height, and controls aligned |
| 5.5 | Validate keyboard focus, Escape behavior, and mobile scrolling | P0 | Overlay tests and screenshots | `[ ]` Browser host unavailable; source/build validation completed |

## Phase 6 — Architecture cleanup

| ID | Task | Priority | Files | Status |
|---|---|---|---|---|
| 6.1 | Verify and classify `listing-grid` versus feature `listings-grid` | P1 | Both component directories | `[ ]` |
| 6.2 | Verify and classify `carousel-section` versus `listings-carousel-section` | P1 | Both component directories | `[ ]` |
| 6.3 | Verify and classify `listings-toolbar` versus `property-filters` | P1 | Both component directories | `[ ]` |
| 6.4 | Verify unused `SectionShell`, `FeatureCard`, `StatTile`, `StatsPill`, `PriceRangeField`, and `SocialButton` | P2 | Shared UI directories | `[ ]` |
| 6.5 | Remove unused imports and commented-out route/component references | P3 | Home, routing, shared components | `[ ]` |
| 6.6 | Correct product identity and encoding issues | P0 | Header/footer/templates/data copy | `[ ]` |

## Validation matrix

| Area | Required validation |
|---|---|
| Global | Header, footer, page container, typography, focus rings, icon alignment |
| Home | Hero, search panel, listings carousel, agents section, app promotion |
| Listings | Filters, result toolbar, grid, card density, pagination, empty state |
| Detail | Gallery, title/price/CTA, stats, amenities, videos, contact form, recommendations |
| Agents | Hero, filters, loading skeleton, empty state, cards, pagination |
| Agent profile | Profile hero, actions, stats, listings, sidebar/info cards |
| Forms | Contact, report issue, contact agent, errors, success states, disabled submit |
| Overlays | Appointment, more filters, media gallery, video gallery, keyboard behavior |
| Responsive | 1366×768, 1440×900, 1920×1080, 1024px, 768px, 390px |

## Definition of done

- [ ] One coherent visual language is visible across all public routes.
- [ ] No page relies on unexplained context selectors for normal density changes.
- [ ] Shared components have documented consumers and variants.
- [ ] No new page-specific card design has been introduced.
- [ ] Headings and primary actions have a predictable hierarchy.
- [ ] Cards and forms do not contain unexplained empty space.
- [ ] Responsive layouts use the agreed breakpoint contract.
- [ ] API contracts, routes, and data models remain unchanged.
- [x] Angular build passes.
- [-] Target screenshots have been reviewed against the audit; route and overlay coverage is incomplete.

## Current implementation log

- Phase 0 baseline validation is complete: Playwright captures and `computed-styles.json` are stored under the ignored `.visual-screenshots/` artifact folder.
- Phase 1 global tokens, typography, public EstatePortal copy, and icon layout override are complete and build-verified.
- Phase 2 shared surfaces and controls are complete for the reviewed public routes. The listing toolbar now bottom-aligns purpose, location, select fields, and More Filters; the More Filters toggle retains the default selected-state indicator.
- All listing-toolbar controls now measure exactly 48px in the focused browser check: Buy/Rent, location, price, property type, and More Filters.
- Phase 3 listing-card baseline is verified only in the listings desktop/tablet/mobile captures; homepage, property-detail recommendations, agent-profile listings, carousel, compact/list, and standalone validation remains open.
- Build warnings remain non-blocking: unused home valuation import, initial bundle budget, property-filter SCSS budget, and `google-libphonenumber` CommonJS usage.

### Explicitly deferred by request

- The `undefined undefined` agent name rendering issue is intentionally deferred and is not treated as a visual-system failure in this pass.
- The app-promo artwork still contains embedded legacy text; replacing the asset is deferred because it is not CSS or layout text.

## Screenshot verification corrections — 2026-12-23

| Audit/tracker item | Evidence from current screenshots | Correct status |
|---|---|---|
| Phase 0.1 baseline screenshots | Captures exist in the ignored `.visual-screenshots/` folder for home, listings, agents, guides, contact, report issue, and discovered agent-profile routes at the requested viewports. | Complete evidence; the original Phase 0.1 row should be treated as `[x]`. |
| Phase 0.2 computed styles | `.visual-screenshots/computed-styles.json` contains viewport checks per captured route. | Complete evidence; the original Phase 0.2 row should be treated as `[x]`. |
| Homepage/agent data integrity | Home and agents screenshots visibly render `undefined undefined` in agent cards. | `[!]` Open component/data mapping issue; do not close visual validation. |
| Shared listing-card validation | Listings cards are image-led, compact, and readable at desktop/tablet/mobile. | `[-]` Listings context verified; other shared consumers still required. |
| Page hierarchy | Listings hierarchy is clear. Home hero/search, agents hero/filter, guides cards, and contact form are rendered, but detail/profile/overlay states are absent from the capture set. | `[-]` Partial route coverage only. |
| Responsive density | Listings tablet and mobile preserve card hierarchy; guides and contact remain usable on mobile. | `[-]` Detail/profile/overlay responsive checks remain. |
| Product identity and copy | Public shell/footer consistently show EstatePortal. The app-promo artwork still contains an embedded “Easiest World” image label, which is not CSS text. | `[-]` Web copy fixed; asset replacement is not yet addressed. |

### Remaining screenshot gaps

- Capture and inspect one property-detail route.
- Capture and inspect one agent-profile route.
- Exercise and capture the more-filters drawer, appointment overlay, media gallery, and video gallery.
- Recheck homepage and agents after the `undefined undefined` rendering issue is corrected.
- Verify compact/list and standalone/carousel listing-card modes explicitly.

### Detail-page hierarchy follow-up — 2026-12-23

- `[x]` Standardized the detail-page living-area icon to the shared `straighten` glyph used by listing cards; no data or API shape changed.
- `[x]` Added an explicit detail-stats grid alignment hook and made shared stat cards equal-height, with a consistent icon → value → label hierarchy.
- `[x]` Changed the contact-agent fallback avatar from a circular placeholder to the rounded-rectangle treatment used by agent cards and kept the person icon visible with the shared person semantic color.
- `[!]` Runtime detail capture reached the existing `Loading property...` state, so the final populated detail screenshot remains a validation gap rather than a code failure. The Angular production build passes.
- Design basis: hierarchy uses grouping, proximity, consistent scale, and alignment as described by [NN/G visual hierarchy guidance](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) and [Material card guidance](https://m2.material.io/go/design-cards/).
- `[x]` Defined `--mat-form-field-container-height` alongside the MDC height token for single-line fields; textareas remain excluded from the compact-height rule.
- `[x]` Added native desktop sticky behavior to the contact-agent sidebar; it has no internal scroll and releases at the bottom of its containing detail section, while compact semantic icons remain in the metrics.
- `[x]` Added a scoped layout exception for `ngx-material-intl-tel-input`, preserving its two-field country-prefix/phone structure while keeping both halves at the shared 48px control height.
