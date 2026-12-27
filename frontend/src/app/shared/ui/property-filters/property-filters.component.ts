import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { FilterMode, FilterSelectConfig, FilterTabItem } from '../../../core/models/filter.models';
import { ListingSearch } from '../../../core/models/listing-search.models';
import { FiltersCatalogService } from '../../../core/services/filters-catalog.service';
import { countActiveFilters, keepApplicableValues } from '../../../core/utils/listing-filters.util';
import { MoreFiltersOverlayService } from '../../services/more-filters-overlay.service';

import { FilterShellComponent } from '../filter-shell/filter-shell.component';
import { FilterSelectComponent } from '../filter-select-card/filter-select-card.component';
import { SegmentedTabsComponent } from '../segmented-tabs/segmented-tabs.component';
import { LocationSearchFieldComponent } from '../location-search-field/location-search-field.component';
import {
  PriceRangePopoverComponent,
  PriceRangeValue
} from '../price-range-popover/price-range-popover.component';

/** A location picked or typed in the search box but not searched yet. */
interface PendingLocation {
  name: string;
  placeId: string | null;
}

interface SpeechRecognitionConstructor {
  new(): SpeechRecognitionLike;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}

/**
 * Listings page toolbar: Buy/Rent, location, price, property type and "More filters".
 *
 * It holds no filter state of its own. It receives the applied search (from the URL)
 * and emits the next search whenever the user changes something. Toolbar filters
 * search immediately; the "More filters" drawer searches when "Apply" is pressed.
 */
@Component({
  selector: 'app-property-filters',
  standalone: true,
  imports: [
    MatButtonModule,
    MatIconModule,
    FilterShellComponent,
    SegmentedTabsComponent,
    FilterSelectComponent,
    LocationSearchFieldComponent,
    PriceRangePopoverComponent
  ],
  templateUrl: './property-filters.component.html',
  styleUrl: './property-filters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PropertyFiltersComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly catalog = inject(FiltersCatalogService);
  private readonly moreFiltersOverlay = inject(MoreFiltersOverlayService);

  /** The applied search, read from the page URL. */
  readonly search = input.required<ListingSearch>();
  readonly voiceEnabled = input(true);

  readonly searchChange = output<ListingSearch>();

  readonly tabs: readonly FilterTabItem[] = [
    { id: 'buy', label: 'Buy' },
    { id: 'rent', label: 'Rent' }
  ];

  private readonly pendingLocation = signal<PendingLocation | null>(null);

  readonly mode = computed<FilterMode>(() =>
    this.search().purpose === 'For Rent' ? 'rent' : 'buy'
  );

  readonly locationText = computed(
    () => this.pendingLocation()?.name ?? this.search().locationName
  );

  readonly propertyTypeField = computed<FilterSelectConfig>(() => ({
    id: 'propertyType',
    label: 'Property type',
    icon: 'domain',
    placeholder: 'Property type',
    value: this.search().propertyType ?? 'any',
    options: this.catalog.propertyTypeOptions()
  }));

  /** Applied advanced filters + subtype, shown as a count on the "More filters" button. */
  readonly moreFiltersCount = computed(() => {
    const { filters, subtype, propertyType } = this.search();
    return countActiveFilters(filters, this.catalog.advancedFilters(propertyType)) + (subtype ? 1 : 0);
  });

  readonly isMoreFiltersOpen = computed(() => this.moreFiltersOverlay.state().isOpen);

  // ── Voice search state ───────────────────────────────────────────────────

  readonly isListening = signal(false);
  readonly micSupported = signal(false);
  readonly micError = signal('');
  readonly showVoicePanel = signal(false);

  private recognition: SpeechRecognitionLike | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.moreFiltersOverlay.state().isOpen) {
        this.moreFiltersOverlay.close();
      }
    });

    this.setupSpeechRecognition();
  }

  // ── Toolbar filters (search immediately) ─────────────────────────────────

  setMode(mode: string): void {
    if (mode !== 'buy' && mode !== 'rent') return;

    // Buy and rent use different price scales, so the price range is cleared.
    this.emit({
      purpose: mode === 'rent' ? 'For Rent' : 'For Sale',
      minPrice: null,
      maxPrice: null
    });
  }

  onPriceRangeChange(range: PriceRangeValue): void {
    this.emit({ minPrice: range.min, maxPrice: range.max });
  }

  /**
   * Changing the category clears its subtype and any advanced filter that
   * doesn't apply to the new category (e.g. Homes → Plots drops bedrooms).
   */
  onPropertyTypeChange(value: string | null): void {
    const propertyType = value && value !== 'any' ? value : null;
    this.emit({
      propertyType,
      subtype: null,
      filters: keepApplicableValues(this.search().filters, this.catalog.advancedFilters(propertyType))
    });
  }

  // ── Location ─────────────────────────────────────────────────────────────

  /** Typing (debounced): remember it for the next search. */
  onLocationChanged(value: unknown): void {
    this.pendingLocation.set(this.toLocation(value));
  }

  /** Enter, clear, or a selected suggestion: search now. */
  onLocationSubmitted(value: unknown): void {
    this.pendingLocation.set(this.toLocation(value));
    this.emit({});
  }

  // ── More filters drawer (searches on "Apply") ────────────────────────────

  toggleMoreFilters(event?: Event): void {
    event?.stopPropagation();

    if (this.moreFiltersOverlay.state().isOpen) {
      this.moreFiltersOverlay.close();
      return;
    }

    const { propertyType, subtype, filters } = this.search();
    this.moreFiltersOverlay.open(
      {
        filters: this.catalog.advancedFilters(propertyType),
        features: this.catalog.features(),
        subtypeOptions: propertyType ? this.catalog.getSubtypeOptions(propertyType) : [],
        subtype,
        values: filters
      },
      {
        onApplied: (result) => this.emit({ subtype: result.subtype, filters: result.values })
      }
    );
  }

  // ── Voice search ─────────────────────────────────────────────────────────

  startVoiceSearch(): void {
    if (!this.voiceEnabled()) return;

    this.showVoicePanel.set(true);

    if (!this.micSupported() || !this.recognition) {
      this.micError.set('Voice search is not supported in this browser.');
      return;
    }

    if (this.isListening()) {
      this.recognition.stop();
      return;
    }

    this.micError.set('');
    this.recognition.start();
  }

  closeVoicePanel(): void {
    if (this.isListening() && this.recognition) {
      this.recognition.stop();
    }
    this.showVoicePanel.set(false);
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  /** Emits the applied search with `changes` on top, including any pending location. */
  private emit(changes: Partial<ListingSearch>): void {
    const location = this.pendingLocation();
    const next: ListingSearch = {
      ...this.search(),
      ...(location ? { locationName: location.name, placeId: location.placeId } : {}),
      ...changes
    };

    this.pendingLocation.set(null);
    this.searchChange.emit(next);
  }

  /** Typed text → name only (placeId cleared); selected Google suggestion → name + placeId. */
  private toLocation(value: unknown): PendingLocation {
    if (typeof value === 'string' || value == null) {
      return { name: (value ?? '').trim(), placeId: null };
    }
    const prediction = value as {
      placeId?: string;
      structuredFormat?: { mainText?: { text?: string } };
    };
    return {
      name: prediction.structuredFormat?.mainText?.text ?? '',
      placeId: prediction.placeId ?? null
    };
  }

  private setupSpeechRecognition(): void {
    if (!isPlatformBrowser(this.platformId) || !this.voiceEnabled()) return;

    const globalWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const RecognitionCtor = globalWindow.SpeechRecognition ?? globalWindow.webkitSpeechRecognition;

    if (!RecognitionCtor) {
      this.micSupported.set(false);
      return;
    }

    this.micSupported.set(true);

    const recognition = new RecognitionCtor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      this.isListening.set(true);
      this.micError.set('');
      this.showVoicePanel.set(true);
    };

    recognition.onend = () => this.isListening.set(false);

    recognition.onerror = (event) => {
      this.isListening.set(false);
      this.micError.set(
        event.error === 'not-allowed'
          ? 'Microphone permission was denied.'
          : 'Voice search could not be completed.'
      );
    };

    recognition.onresult = (event) => {
      let transcript = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }

      const cleanTranscript = transcript.trim();
      if (cleanTranscript) {
        this.onLocationSubmitted(cleanTranscript);
      }
    };

    this.recognition = recognition;
  }
}
