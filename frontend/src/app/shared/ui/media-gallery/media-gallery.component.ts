import { ChangeDetectionStrategy, Component, EventEmitter, HostListener, computed, input, Output } from '@angular/core';
import { MediaGalleryOverlayComponent } from '../media-gallery-overlay/media-gallery-overlay.component';
import { MatIconModule } from '@angular/material/icon';
import { SemanticBadgeComponent } from '../semantic-badge/semantic-badge.component';

@Component({
  selector: 'app-media-gallery',
  standalone: true,
  imports: [MediaGalleryOverlayComponent, MatIconModule, SemanticBadgeComponent],
  templateUrl: './media-gallery.component.html',
  styleUrl: './media-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MediaGalleryComponent {
  readonly gallery = input.required<any>();
  /** API listing title — used for image `alt` text */
  readonly listingTitle = input<string>('');
  @Output() readonly openGallery = new EventEmitter<void>();
  @Output() readonly playVideo = new EventEmitter<void>();

  /** Ordered URLs from `gallery.images`, or `[primaryImage]` when the list is empty. */
  readonly displayImages = computed(() => {
    const g = this.gallery();
    const imgs = g.images as string[] | undefined;
    if (imgs?.length) {
      return imgs;
    }
    return g.primaryImage ? [g.primaryImage] : [];
  });

  readonly hasMultipleImages = computed(() => this.displayImages().length > 1);

  /** Photos after the first three thumbnails (primary + two side tiles). */
  readonly extraPhotoCount = computed(() => Math.max(0, this.displayImages().length - 3));

  isOverlayOpen = false;
  selectedIndex = 0;
  private touchStartX: number | null = null;

  openOverlay(index: number): void {
    this.selectedIndex = index;
    this.isOverlayOpen = true;
  }

  closeOverlay(): void {
    this.isOverlayOpen = false;
  }

  showPrevious(): void {
    const count = this.displayImages().length;
    if (count < 2) return;
    this.selectedIndex = (this.selectedIndex - 1 + count) % count;
  }

  showNext(): void {
    const count = this.displayImages().length;
    if (count < 2) return;
    this.selectedIndex = (this.selectedIndex + 1) % count;
  }

  onTouchStart(event: TouchEvent): void {
    this.touchStartX = event.changedTouches[0]?.clientX ?? null;
  }

  onTouchEnd(event: TouchEvent): void {
    if (this.touchStartX === null) return;
    const endX = event.changedTouches[0]?.clientX ?? this.touchStartX;
    const deltaX = endX - this.touchStartX;
    this.touchStartX = null;
    if (Math.abs(deltaX) < 40) return;
    deltaX > 0 ? this.showPrevious() : this.showNext();
  }

  @HostListener('keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.showPrevious();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.showNext();
    }
  }
}
