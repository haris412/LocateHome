import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';

/**
 * Gives Material ligature icons a stable colour based on the glyph they
 * represent. This keeps `location_on`, `call`, `star`, etc. consistent even
 * when they are rendered by different components.
 */
@Injectable({ providedIn: 'root' })
export class MaterialIconColorService {
  private readonly document = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private observer?: MutationObserver;

  private readonly glyphColours: Record<string, string> = {
    // Search and navigation
    search: '--icon-search',
    search_off: '--icon-search',
    mic: '--icon-search',
    mic_none: '--icon-search',
    graphic_eq: '--icon-search',
    arrow_back: '--icon-navigation',
    arrow_forward: '--icon-navigation',
    chevron_left: '--icon-navigation',
    chevron_right: '--icon-navigation',
    expand_more: '--icon-navigation',
    expand_less: '--icon-navigation',
    close: '--icon-navigation',
    menu: '--icon-navigation',
    more_vert: '--icon-navigation',
    keyboard_arrow_up: '--icon-navigation',
    tune: '--icon-navigation',
    grid_view: '--icon-navigation',
    view_list: '--icon-navigation',
    play_arrow: '--icon-navigation',
    share: '--icon-communication',

    // Location and contact
    location_on: '--icon-location',
    place: '--icon-location',
    pin_drop: '--icon-location',
    map: '--icon-location',
    public: '--icon-location',
    call: '--icon-contact',
    phone: '--icon-contact',
    phone_in_talk: '--icon-contact',
    phone_callback: '--icon-contact',
    mail: '--icon-email',
    email: '--icon-email',
    forum: '--icon-communication',
    chat: '--icon-communication',
    chat_bubble: '--icon-communication',
    message: '--icon-communication',

    // Property and agency
    home: '--icon-property',
    home_work: '--icon-property',
    apartment: '--icon-property',
    business: '--icon-agency',
    domain: '--icon-agency',
    storefront: '--icon-agency',
    real_estate_agent: '--icon-person',
    person: '--icon-person',
    people: '--icon-person',
    group: '--icon-person',

    // Property specifications and money
    bed: '--icon-specification',
    bathtub: '--icon-specification',
    straighten: '--icon-specification',
    square_foot: '--icon-specification',
    king_bed: '--icon-specification',
    query_stats: '--icon-financial',
    payments: '--icon-financial',
    attach_money: '--icon-financial',
    price_check: '--icon-financial',
    trending_up: '--icon-financial',

    // Engagement and status
    favorite: '--icon-favourite',
    favorite_border: '--icon-favourite',
    star: '--icon-rating',
    star_border: '--icon-rating',
    reviews: '--icon-rating',
    verified: '--icon-verification',
    gpp_bad: '--icon-warning',
    check_circle: '--icon-success',
    done: '--icon-success',
    check: '--icon-success',
    error: '--icon-error',
    warning: '--icon-warning',
    flag: '--icon-warning',
    notifications: '--icon-notification',
    notifications_none: '--icon-notification',
    bell: '--icon-notification',
    calendar_month: '--icon-calendar',
    event: '--icon-calendar',
    schedule: '--icon-calendar'
  };

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.scan(this.document);
    this.observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'attributes' || mutation.type === 'characterData') {
          this.scan(mutation.target instanceof Element ? mutation.target : this.document);
        }

        mutation.addedNodes.forEach((node) => {
          if (node instanceof Element) {
            this.scan(node);
          }
        });
      }
    });

    this.observer.observe(this.document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['fontIcon']
    });
  }

  private scan(root: Document | Element): void {
    const icons = root instanceof Element && root.matches('mat-icon')
      ? [root, ...Array.from(root.querySelectorAll('mat-icon'))]
      : Array.from(root.querySelectorAll('mat-icon'));

    for (const icon of icons) {
      const glyph = this.readGlyph(icon);
      if (!glyph) {
        continue;
      }

      const colourToken = this.glyphColours[glyph] ?? '--icon-navigation';
      const iconElement = icon as HTMLElement;
      iconElement.dataset['iconGlyph'] = glyph;
      iconElement.style.color = this.isFilledControl(icon)
        ? 'currentColor'
        : `var(${colourToken})`;
    }
  }

  private readGlyph(icon: Element): string {
    const fontIcon = icon.getAttribute('fontIcon')?.trim();
    const text = icon.textContent?.trim().replace(/\s+/g, ' ');
    return (fontIcon || text || '').toLowerCase();
  }

  private isFilledControl(icon: Element): boolean {
    return Boolean(icon.closest([
      '.mat-mdc-unelevated-button',
      '.mat-mdc-raised-button',
      '.mat-mdc-fab',
      '.mat-mdc-mini-fab',
      '.btn-primary',
      '.agent-card__btn',
      '.valuation-section__btn--primary',
      '.search-panel__icon-button--search',
      '.header__add-property'
    ].join(',')));
  }
}
