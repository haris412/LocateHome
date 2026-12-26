import {
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  Injector,
  output,
  signal
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, map, switchMap, tap } from 'rxjs/operators';
import { of, startWith } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatSelectModule } from '@angular/material/select';

import { PriceRange } from '../../../../shared/ui/price-range-field/price-range-field.component';
import { FilterOption } from '../../../../core/models/filter.models';
import { GooglePlacePrediction } from '../../../../core/models/google-places.models';
import { LocationCatalogService } from '../../../../core/services/location-catalog.service';
import { FiltersCatalogService } from '../../../../core/services/filters-catalog.service';
import { SegmentedTabsComponent, SegmentedTabItem } from '../../../../shared/ui/segmented-tabs/segmented-tabs.component';
import {
  SpeechRecognitionConstructor,
  SpeechRecognitionErrorLike,
  SpeechRecognitionEventLike,
  SpeechRecognitionLike
} from './speech-recognition.types';
import { SearchPayload, SearchMode } from '../../../../core/interfaces/search-payload.interface';

type VoiceLang = 'en' | 'ur';

interface LanguagePack {
  bcp47: string;
  rentWords: RegExp;
  saleWords: RegExp;
  fillerWords: RegExp;
  /** Local-language word → canonical English word to match against catalog labels. */
  propertyTypeSynonyms: Record<string, string>;
  titleCaseLocation: boolean;
}

// Add a language by adding an entry here — detection below picks it up automatically.
const LANGUAGE_PACKS: Record<VoiceLang, LanguagePack> = {
  en: {
    bcp47: 'en-US',
    rentWords: /\b(for rent|to rent|rent|lease|renting)\b/,
    saleWords: /\b(for sale|to buy|buy|sale|selling)\b/,
    fillerWords: /\b(a|an|the|for|to|with|in|at|near|located)\b/g,
    propertyTypeSynonyms: {},
    titleCaseLocation: true
  },
  ur: {
    bcp47: 'ur-PK',
    rentWords: /(کرائے پر|کرایہ پر|کرایہ|کرائے)/,
    saleWords: /(برائے فروخت|فروخت کے لیے|فروخت|بیچنا|بکاؤ)/,
    fillerWords: /(میں|کے لیے|کے|کی|کا|برائے|نزدیک|قریب|والا|والی|چاہیے|درکار)/g,
    propertyTypeSynonyms: {
      'گھر': 'house',
      'مکان': 'house',
      'فلیٹ': 'flat',
      'اپارٹمنٹ': 'apartment',
      'پلاٹ': 'plot',
      'زمین': 'land',
      'دکان': 'shop',
      'دفتر': 'office',
      'ولا': 'villa',
      'ویلا': 'villa',
      'کمرہ': 'room',
      'عمارت': 'building',
      'گودام': 'warehouse'
    },
    titleCaseLocation: false
  }
};

@Component({
  selector: 'app-search-panel',
  imports: [
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatAutocompleteModule,
    MatSelectModule,
    ReactiveFormsModule,
    SegmentedTabsComponent
  ],
  templateUrl: './search-panel.component.html',
  styleUrl: './search-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SearchPanelComponent {
  private readonly platformId      = inject(PLATFORM_ID);
  private readonly injector        = inject(Injector);
  private readonly cdr             = inject(ChangeDetectorRef);
  private readonly locationCatalog = inject(LocationCatalogService);
  private readonly filtersCatalog  = inject(FiltersCatalogService);

  readonly search = output<SearchPayload>();
  readonly locationSelected = output<string>();
  readonly catalogError = this.filtersCatalog.hasError;
  readonly priceRangesError = this.filtersCatalog.priceRangesError;

  retryCatalog(): void {
    this.filtersCatalog.loadCatalog();
    this.filtersCatalog.loadPriceRanges();
  }

  // ── Tab / mode ──────────────────────────────────────────────────────────

  readonly tabs: readonly SegmentedTabItem[] = [
    { id: 'buy', label: 'Buy' },
    { id: 'rent', label: 'Rent' }
  ];

  readonly activeTab = signal<SearchMode>('buy');

  // ── Location state ──────────────────────────────────────────────────────

  readonly locationName = signal('');

  readonly locationControl = new FormControl<string | GooglePlacePrediction>('', { nonNullable: true });
  readonly locationSuggestions = signal<GooglePlacePrediction[]>([]);

  // ── Filter state ────────────────────────────────────────────────────────

  readonly primaryType = signal('any');
  readonly subtype     = signal('any');
  readonly keyword     = signal('');
  readonly priceRange  = signal<PriceRange>({ min: null, max: null });
  readonly bedrooms    = signal('Any');
  readonly bathrooms   = signal('Any');
  readonly size        = signal('1,000+ sqft');

  // ── Static options ──────────────────────────────────────────────────────

  readonly propertyTypeOptions = this.filtersCatalog.propertyTypeOptions;

  readonly subtypeOptions = computed<readonly FilterOption[]>(() =>
    this.filtersCatalog.getSubtypeOptions(this.primaryType())
  );

  readonly bedroomOptions  = ['Any', '1+', '2+', '3+', '4+'];
  readonly bathroomOptions = ['Any', '1+', '2+', '3+'];
  readonly sizeOptions     = ['Any', '500+ sqft', '1,000+ sqft', '2,000+ sqft'];
  readonly showMoreFilters = signal(false);
  readonly showVoicePanel = signal(false);

  // ── Voice search ────────────────────────────────────────────────────────

  readonly isListening  = signal(false);
  readonly micSupported = signal(false);
  readonly micError     = signal('');
  readonly voiceLang    = signal<VoiceLang>(this.detectDefaultVoiceLang());
  readonly voiceHint    = computed(() =>
    this.isListening() ? 'Listening… speak now' : 'Tap to speak'
  );
  readonly priceRangeMode = computed<'buy' | 'rent'>(() =>
    this.activeTab() === 'rent' ? 'rent' : 'buy'
  );
  readonly priceRangeOptions = computed(() =>
    this.filtersCatalog.getPriceRangeForMode(this.priceRangeMode())
  );

  private recognition: SpeechRecognitionLike | null = null;

  // ── Display helpers (passed to [displayWith]) ───────────────────────────

  readonly displayLocation = (v: GooglePlacePrediction | string | null): string => {
    if (v == null || typeof v === 'string') return v ?? '';
    return v.structuredFormat.mainText.text;
  };

  readonly trackPrediction = (_: number, p: GooglePlacePrediction): string => p.placeId;

  // ─────────────────────────────────────────────────────────────────────────

  constructor() {
    this.filtersCatalog.loadCatalog();
    this.filtersCatalog.loadPriceRanges();
    this.setupSpeechRecognition();
    this.wireLocationControl();
    // Must run after browser render/hydration. Constructor during SSR skips geolocation,
    // and that skip never re-runs unless we schedule it for the client.
    afterNextRender(() => this.detectUserCity(), { injector: this.injector });
  }

  // ── Wiring ───────────────────────────────────────────────────────────────

  private wireLocationControl(): void {
    this.locationControl.valueChanges.pipe(
      startWith(this.locationControl.value),
      map(v => (typeof v === 'string' ? v : v.structuredFormat.mainText.text)),
      debounceTime(300),
      distinctUntilChanged(),
      tap(query => this.locationName.set(query.trim())),
      switchMap(query => {
        if (!query.trim()) {
          this.locationSuggestions.set([]);
          return of([]);
        }
        return this.locationCatalog.searchPlaces(query);
      }),
      takeUntilDestroyed()
    ).subscribe(predictions => {
      this.locationSuggestions.set(predictions)
      console.log('Predictions:', predictions);
    });
  }

  // ── Event handlers ───────────────────────────────────────────────────────

  setActiveTab(tab: string): void {
    if (tab !== 'buy' && tab !== 'rent' && tab !== 'sell') return;
    this.activeTab.set(tab);
    this.primaryType.set('any');
    this.subtype.set('any');
    this.priceRange.set({ min: null, max: null });
  }

  onPrimaryTypeSelected(value: string): void {
    this.primaryType.set(value);
    const validSubtypes = this.filtersCatalog.getSubtypeOptions(value);
    if (!validSubtypes.some(o => o.id === this.subtype())) {
      this.subtype.set('any');
    }
  }

  onSubtypeSelected(value: string): void {
    this.subtype.set(value);
    if (value && value !== 'any') {
      const categorySlug = this.filtersCatalog.categoryForSubtypeSlug(value);
      if (categorySlug) this.primaryType.set(categorySlug);
    }
  }

  onLocationSelected(event: MatAutocompleteSelectedEvent): void {
    const pred = event.option.value as GooglePlacePrediction;
    if (!pred?.placeId) return;
    this.locationName.set(pred.structuredFormat.mainText.text);
    this.locationSelected.emit(pred.structuredFormat.mainText.text);
  }

  onPriceRangeChange(range: PriceRange): void {
    this.priceRange.set(range);
  }

  onMinPriceSelected(value: number | null): void {
    this.priceRange.update(range => ({ ...range, min: value }));
  }

  onMaxPriceSelected(value: number | null): void {
    this.priceRange.update(range => ({ ...range, max: value }));
  }

  formatPrice(value: number): string {
    const symbol = this.filtersCatalog.priceRanges()?.symbol ?? 'PKR';
    return `${symbol} ${value.toLocaleString()}`;
  }
  toggleMoreFilters(): void {
    this.showMoreFilters.update(v => !v);
  }

  runSearch(): void {
    this.search.emit({
      mode:         this.activeTab(),
      keyword:      this.keyword(),
      primaryType:  this.primaryType(),
      subtype:      this.subtype(),
      locationName: this.locationName(),
      minPrice:     this.priceRange().min,
      maxPrice:     this.priceRange().max,
      placeId:       this.locationControl.value && typeof this.locationControl.value !== 'string'
        ? this.locationControl.value.placeId
        : null,
      bedrooms:     this.bedrooms(),
      bathrooms:    this.bathrooms(),
      size:         this.size()
    });
    console.log(this.search);
  }

  // ── Voice search ─────────────────────────────────────────────────────────

  startVoiceSearch(): void {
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
    if (this.isListening()) {
      this.recognition?.stop();
    }
    this.showVoicePanel.set(false);
  }

  private detectDefaultVoiceLang(): VoiceLang {
    if (!isPlatformBrowser(this.platformId)) return 'en';

    const locales = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const locale of locales) {
      const prefix = locale.toLowerCase().split('-')[0] as VoiceLang;
      if (prefix in LANGUAGE_PACKS) return prefix;
    }
    return 'en';
  }

  private detectUserCity(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.locationCatalog.reverseGeocode(coords.latitude, coords.longitude)
          .subscribe({
            next: (cityName) => {
              if (!cityName) return;
              this.locationName.set(cityName);
              this.locationControl.setValue(cityName, { emitEvent: false });
              this.locationCatalog.setSelectedCityName(cityName);
              this.cdr.markForCheck();
            },
            error: () => {
              // Keep the empty location field; user can type manually.
            },
          });
      },
      () => { /* permission denied or unavailable — stay silent */ },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  private setupSpeechRecognition(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const win = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };

    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) { this.micSupported.set(false); return; }

    this.micSupported.set(true);

    const recognition = new Ctor();
    recognition.continuous     = false;
    recognition.interimResults = true;
    recognition.lang           = LANGUAGE_PACKS[this.voiceLang()].bcp47;

    recognition.onstart = () => { this.isListening.set(true); this.micError.set(''); };
    recognition.onend   = () => {
      this.isListening.set(false);
      this.applyKeywordToFilters(this.keyword());
    };
    recognition.onerror = (e: SpeechRecognitionErrorLike) => {
      this.isListening.set(false);
      this.micError.set(
        e.error === 'not-allowed'
          ? 'Microphone permission was denied.'
          : 'Voice search could not be completed.'
      );
    };
    recognition.onresult = (e: SpeechRecognitionEventLike) => {
      let transcript = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        transcript += e.results[i][0].transcript;
      }
      const clean = transcript.trim();
      if (clean) {
        this.keyword.set(`"${clean}"`);
        // this.quickChips.update(chips =>
        //   chips.map(c => c.id === 'voice-enabled' ? { ...c, active: true } : c)
        // );
      }
    };

    this.recognition = recognition;
  }

  // ── Keyword parsing ─────────────────────────────────────────────────────
  // Splits a free-text query (typed or spoken) into the existing structured
  // filters — purpose, property type/subtype, location — so runSearch()
  // sends real filters instead of an opaque keyword string.

  private applyKeywordToFilters(raw: string): void {
    const pack = LANGUAGE_PACKS[this.voiceLang()];

    let remaining = ` ${raw.replace(/^"|"$/g, '').trim().toLowerCase()} `;
    if (!remaining.trim()) return;

    if (pack.rentWords.test(remaining)) {
      this.setActiveTab('rent');
      remaining = remaining.replace(pack.rentWords, ' ');
    } else if (pack.saleWords.test(remaining)) {
      this.setActiveTab('buy');
      remaining = remaining.replace(pack.saleWords, ' ');
    }

    // Translate local-language property-type words to their English catalog equivalent.
    for (const [local, canonical] of Object.entries(pack.propertyTypeSynonyms)) {
      if (remaining.includes(local)) {
        remaining = remaining.split(local).join(` ${canonical} `);
      }
    }

    const subtypeOptions = this.filtersCatalog
      .getSubtypeOptions('any')
      .filter(o => o.id !== 'any')
      .sort((a, b) => b.label.length - a.label.length);

    for (const option of subtypeOptions) {
      const needle = option.label.toLowerCase();
      if (remaining.includes(needle)) {
        this.onSubtypeSelected(option.id);
        remaining = remaining.split(needle).join(' ');
        break;
      }
    }

    const location = remaining.replace(pack.fillerWords, ' ').replace(/\s+/g, ' ').trim();

    if (location) {
      const formatted = pack.titleCaseLocation
        ? location.replace(/\b\w/g, c => c.toUpperCase())
        : location;
      this.locationName.set(formatted);
      this.locationControl.setValue(formatted, { emitEvent: false });
    }
  }
}
