# Mobile and Tablet UI Refinement

Date: 2026-12-29

## Corrections

- Mobile header navigation now opens as a neutral panel directly beneath the
  navbar. The old purple glass floating panel and excessive spacing were
  removed. The menu has compact touch rows, active-state tinting, Escape
  dismissal, route-dismissal, `aria-expanded`, and an accessible panel id.
- Property-detail Back, Share, and Save remain one toolbar row. At narrow
  widths their labels collapse to accessible icon-only 44px controls.
- Detail characteristics use compact stacked stat cells on narrow screens;
  the agent/contact section was not modified.
- Detail gallery tiles use explicit responsive heights instead of source-image
  intrinsic dimensions and remain separate from listing-card sizing. Below
  992px, the existing gallery component switches to one 16:10 viewport using
  the same ordered image list and selected index as the fullscreen viewer;
  touch swipes, compact previous/next controls, an image count, and keyboard
  arrow navigation are supported. The viewport is capped at 25rem and never
  renders the desktop secondary tiles in the mobile/tablet flow.
- Detail addresses keep the location icon in a fixed first column while the
  complete address and optional map link share a flexible text column. Detail
  characteristics now omit unavailable values and use three equal columns on
  mobile/tablet, with a balanced second row for additional data.
- Detail action controls use consistent 44px touch targets and 20px icons;
  the mobile header hamburger uses an explicit 24px icon box.
- Shared listing cards now use a controlled 16:10 media ratio, `object-fit:
  cover`, and a 15rem maximum image height (13rem at smaller widths). This
  applies to homepage collections, listings, map mode, agent consumers, and
  Similar Properties through the shared card.
- Detail and listing price displays now use the same formatter. Because the
  current public property contract has no per-property currency field, the
  formatter preserves numeric values and rent suffixes without fabricating a
  `$` or converting currencies.
- The application shell is now a flex column with the footer pushed by normal
  flow only when a short page needs to fill the viewport. Long detail pages do
  not reserve an additional shell-height gap.

## Preserved behavior

The agent/contact component and its actions were not changed. The Similar
Properties carousel component, slide behavior, and navigation were not changed.
Desktop navigation, desktop detail layout, and map functionality remain on
their existing paths; changes are scoped to responsive behavior and shared
image sizing.

## Verification

- Production build: passed.
- Test suite: blocked by pre-existing unrelated errors (missing detail mock,
  stale component exports, and missing home model exports).
- Browser screenshots and computed-style measurements were not captured because
  browser access is unavailable in this workspace.
