import { CommonModule, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, PLATFORM_ID, OnChanges, OnDestroy, SimpleChanges, computed, inject, input, output, signal } from '@angular/core';
import { ListingItem } from '../../../../core/models/listing.models';
import { ListingCardComponent } from '../../../../shared/ui/listing-card/listing-card.component';
import { coordinateKey, validPropertyCoordinates, PropertyCoordinates } from '../../utils/coordinates.util';
import { environment } from '../../../../../environments/environment';

type LeafletModule = typeof import('leaflet');
type LeafletMap = import('leaflet').Map;
type LeafletMarker = import('leaflet').Marker;

interface MarkerGroup {
  key: string;
  coordinates: PropertyCoordinates;
  items: ListingItem[];
}

interface PreviewPosition {
  left: number;
  top: number;
}

export interface MapViewport {
  center: [number, number];
  zoom: number;
}

@Component({
  selector: 'app-listings-map',
  standalone: true,
  imports: [CommonModule, ListingCardComponent],
  templateUrl: './listings-map.component.html',
  styleUrl: './listings-map.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListingsMapComponent implements OnChanges, OnDestroy {
  readonly items = input.required<readonly ListingItem[]>();
  readonly hoveredId = input<string | null>(null);
  readonly selectedId = input<string | null>(null);
  readonly initialViewport = input<MapViewport | null>(null);

  readonly markerHovered = output<string>();
  readonly markerLeft = output<string>();
  readonly markerSelected = output<string>();
  readonly navigateToProperty = output<string>();
  readonly selectionCleared = output<void>();
  readonly viewportChanged = output<MapViewport>();

  readonly mapReady = signal(false);
  readonly mapError = signal(false);
  readonly selectedGroupIndex = signal(0);
  readonly activeGroup = signal<MarkerGroup | null>(null);
  readonly previewPosition = signal<PreviewPosition>({ left: 16, top: 16 });
  readonly validMarkerCount = signal(0);
  readonly coordinateSummary = computed(() => {
    const total = this.items().length;
    const valid = this.items().filter(item => this.itemCoordinates(item)).length;
    return `${valid} of ${total} properties on map`;
  });

  private readonly platformId = inject(PLATFORM_ID);
  private readonly host = inject(ElementRef<HTMLElement>);
  private leaflet?: LeafletModule;
  private map?: LeafletMap;
  private readonly markers = new Map<string, LeafletMarker>();
  private mapElement?: HTMLElement;

  async ngAfterViewInit(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;
    this.mapElement = (this.host.nativeElement as HTMLElement).querySelector('.listings-map__canvas') ?? undefined;
    if (!this.mapElement) return;

    try {
      this.leaflet = await import('leaflet');
      const L = this.leaflet;
      this.map = L.map(this.mapElement, { minZoom: environment.map.minZoom, maxZoom: environment.map.maxZoom, zoomControl: true, attributionControl: true });
      this.map.on('move zoom resize', () => {
        const group = this.activeGroup();
        if (group) this.positionPreview(group);
      });
      this.map.on('moveend zoomend', () => this.emitViewport());
      L.tileLayer(environment.map.tileUrl, {
        attribution: environment.map.tileAttribution,
        maxZoom: environment.map.maxZoom
      }).addTo(this.map);
      const initialViewport = this.initialViewport();
      this.map.setView(
        initialViewport?.center ?? environment.map.initialCenter,
        initialViewport?.zoom ?? environment.map.initialZoom
      );
      this.mapReady.set(true);
      this.reconcileMarkers();
      if (!initialViewport) this.positionForCurrentPage();
      requestAnimationFrame(() => this.map?.invalidateSize());
    } catch {
      this.mapError.set(true);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['items']) {
      this.reconcileMarkers();
    } else if (changes['hoveredId'] || changes['selectedId']) {
      this.refreshMarkerStyles();
    }

    const active = this.activeGroup();
    if (active && changes['selectedId'] && !active.items.some(item => item.id === this.selectedId())) {
      this.activeGroup.set(null);
    }
  }

  ngOnDestroy(): void {
    this.markers.forEach(marker => marker.remove());
    this.markers.clear();
    this.map?.remove();
    this.map = undefined;
  }

  selectPrevious(): void {
    const group = this.activeGroup();
    if (!group) return;
    this.selectedGroupIndex.update(index => (index - 1 + group.items.length) % group.items.length);
    this.selectCurrentGroupItem();
  }

  selectNext(): void {
    const group = this.activeGroup();
    if (!group) return;
    this.selectedGroupIndex.update(index => (index + 1) % group.items.length);
    this.selectCurrentGroupItem();
  }

  closePreview(): void {
    this.activeGroup.set(null);
    this.selectionCleared.emit();
  }

  itemCoordinates(item: ListingItem): PropertyCoordinates | null {
    return validPropertyCoordinates(item.latitude, item.longitude);
  }

  private reconcileMarkers(): void {
    if (!this.map || !this.leaflet) return;
    const groups = this.groupItems();
    this.validMarkerCount.set(groups.reduce((count, group) => count + group.items.length, 0));

    for (const [key, marker] of this.markers) {
      if (!groups.some(group => group.key === key)) {
        marker.remove();
        this.markers.delete(key);
      }
    }

    for (const group of groups) {
      const current = this.markers.get(group.key);
      const marker = current ?? this.createMarker(group);
      if (!current) this.markers.set(group.key, marker);
      marker.setIcon(this.markerIcon(group));
      marker.setZIndexOffset(this.isSelected(group) ? 1000 : this.isHovered(group) ? 500 : 0);
    }

  }

  private refreshMarkerStyles(): void {
    for (const [key, marker] of this.markers) {
      const group = this.groupItems().find(itemGroup => itemGroup.key === key);
      if (!group) continue;
      marker.setIcon(this.markerIcon(group));
      marker.setZIndexOffset(this.isSelected(group) ? 1000 : this.isHovered(group) ? 500 : 0);
    }

  }

  private positionForCurrentPage(): void {
    const groups = this.groupItems();
    if (!this.map || !this.leaflet || groups.length === 0) return;
    const latitudes = groups.map(group => group.coordinates.latitude);
    const longitudes = groups.map(group => group.coordinates.longitude);
    const latitudeSpan = Math.max(...latitudes) - Math.min(...latitudes);
    const longitudeSpan = Math.max(...longitudes) - Math.min(...longitudes);
    // Avoid zooming the first view out to a whole country because of a known
    // address/coordinate mismatch in the current dataset. Keep every marker,
    // but start around the median rather than discarding an outlier.
    if (latitudeSpan > 5 || longitudeSpan > 5) {
      const median = (values: number[]): number => {
        const sorted = [...values].sort((a, b) => a - b);
        return sorted[Math.floor(sorted.length / 2)];
      };
      this.map.setView([median(latitudes), median(longitudes)], groups.length === 1 ? 13 : 9);
      return;
    }
    const bounds = this.leaflet.latLngBounds(groups.map(group => [group.coordinates.latitude, group.coordinates.longitude] as [number, number]));
    this.map.fitBounds(bounds, { padding: [36, 36], maxZoom: groups.length === 1 ? 13 : 16 });
  }

  private createMarker(group: MarkerGroup): LeafletMarker {
    const L = this.leaflet!;
    const marker = L.marker([group.coordinates.latitude, group.coordinates.longitude], {
      keyboard: true,
      title: `${group.items.length} ${group.items.length === 1 ? 'property' : 'properties'} near ${group.items[0].address}`,
      icon: this.markerIcon(group)
    }).addTo(this.map!);

    marker.on('mouseover', () => {
      this.markerHovered.emit(group.items[0].id);
    });
    marker.on('mouseout', () => this.markerLeft.emit(group.items[0].id));
    marker.on('click keypress', () => {
      this.showGroupPreview(group);
      this.markerSelected.emit(group.items[0].id);
    });
    return marker;
  }

  private showGroupPreview(group: MarkerGroup): void {
    const selectedIndex = group.items.findIndex(item => item.id === this.selectedId());
    this.selectedGroupIndex.set(selectedIndex >= 0 ? selectedIndex : 0);
    this.activeGroup.set(group);
    this.positionPreview(group);
  }

  private positionPreview(group: MarkerGroup): void {
    if (!this.map) return;
    const point = this.map.latLngToContainerPoint([group.coordinates.latitude, group.coordinates.longitude]);
    const width = this.mapElement?.clientWidth ?? 0;
    const height = this.mapElement?.clientHeight ?? 0;
    const previewWidth = Math.min(304, Math.max(240, width - 32));
    const previewHeight = 330;
    const left = Math.min(Math.max(point.x + 18, 16), Math.max(16, width - previewWidth - 16));
    const top = Math.min(Math.max(point.y + 24, 16), Math.max(16, height - previewHeight - 16));
    this.previewPosition.set({ left, top });
  }

  private emitViewport(): void {
    if (!this.map) return;
    const center = this.map.getCenter();
    this.viewportChanged.emit({ center: [center.lat, center.lng], zoom: this.map.getZoom() });
  }

  private markerIcon(group: MarkerGroup): import('leaflet').DivIcon {
    const L = this.leaflet!;
    const selected = this.isSelected(group);
    const hovered = this.isHovered(group);
    const className = `listings-map__price-marker${selected ? ' listings-map__price-marker--selected' : ''}${hovered ? ' listings-map__price-marker--hovered' : ''}`;
    return L.divIcon({
      className: '',
      html: `<span class="${className}" aria-label="Property marker"><span class="material-symbols-outlined">push_pin</span></span>`,
      iconSize: undefined,
      iconAnchor: [0, 18]
    });
  }

  private groupItems(): MarkerGroup[] {
    const groups: MarkerGroup[] = [];
    const coordinateCounts = new Map<string, number>();
    const coordinateIndexes = new Map<string, number>();

    for (const item of this.items()) {
      const coordinates = this.itemCoordinates(item);
      if (!coordinates) continue;
      const key = coordinateKey(coordinates);
      coordinateCounts.set(key, (coordinateCounts.get(key) ?? 0) + 1);
    }

    for (const item of this.items()) {
      const coordinates = this.itemCoordinates(item);
      if (!coordinates) continue;
      const key = coordinateKey(coordinates);
      const count = coordinateCounts.get(key) ?? 1;
      const index = coordinateIndexes.get(key) ?? 0;
      coordinateIndexes.set(key, index + 1);

      const displayCoordinates = count > 1
        ? this.spreadDuplicateCoordinate(coordinates, index, count)
        : coordinates;

      groups.push({ key: `${key}:${item.id}`, coordinates: displayCoordinates, items: [item] });
    }
    return groups;
  }

  private spreadDuplicateCoordinate(
    coordinates: PropertyCoordinates,
    index: number,
    count: number
  ): PropertyCoordinates {
    const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
    const radius = 0.00028;
    const longitudeScale = Math.max(Math.cos(coordinates.latitude * Math.PI / 180), 0.25);

    return {
      latitude: coordinates.latitude + Math.cos(angle) * radius,
      longitude: coordinates.longitude + (Math.sin(angle) * radius) / longitudeScale
    };
  }

  private selectCurrentGroupItem(): void {
    const item = this.activeGroup()?.items[this.selectedGroupIndex()];
    if (item) this.markerSelected.emit(item.id);
  }

  private isHovered(group: MarkerGroup): boolean {
    return group.items.some(item => item.id === this.hoveredId());
  }

  private isSelected(group: MarkerGroup): boolean {
    return group.items.some(item => item.id === this.selectedId());
  }

}
