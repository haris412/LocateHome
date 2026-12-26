import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { catchError, finalize, map, switchMap, tap } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ListingDetailShellComponent } from '../../components/listing-detail-shell/listing-detail-shell.component';
import { ListingsService } from '../../services/listings.service';
import { mapApiPropertyToDetailView } from '../../utils/map-api-property-to-detail-vm';
import { PropertyDetailViewModel } from '../../../../core/models/property-detail.vm';
import { AppointmentOverlayService } from '../../../../shared/services/appointment-overlay.service';
import { SavedPropertiesService } from '../../../../core/services/saved-properties.service';
import { ShareService } from '../../../../core/services/share.service';
import { RecentlyViewedService } from '../../../../core/services/recently-viewed.service';
import { ListingItem } from '../../../../core/models/listing.models';

@Component({
  selector: 'app-listing-detail-page',
  standalone: true,
  imports: [ListingDetailShellComponent],
  templateUrl: './listing-detail-page.component.html',
  styleUrl: './listing-detail-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListingDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly listingsService = inject(ListingsService);
  private readonly appointmentOverlay = inject(AppointmentOverlayService);
  private readonly savedService          = inject(SavedPropertiesService);
  private readonly shareService          = inject(ShareService);
  private readonly recentlyViewedService = inject(RecentlyViewedService);

  readonly detail        = signal<PropertyDetailViewModel | null>(null);
  readonly detailLoading = signal(false);
  readonly detailError = signal<string | null>(null);
  readonly resetInquiryForm = signal(0);

  /** Reactively true when the current property is in the saved list */
  readonly isSaved = computed(() => this.savedService.isSaved(this.detail()?.id ?? ''));

  constructor() {
    this.route.paramMap
      .pipe(
        map(p => p.get('id')?.trim() ?? ''),
        tap(() => {
          this.detailLoading.set(true);
          this.detailError.set(null);
        }),
        switchMap(id => {
          if (!id) {
            this.detailLoading.set(false);
            return of({ vm: null as PropertyDetailViewModel | null, err: 'Missing listing id.' });
          }
          return this.listingsService.getPropertyById(id).pipe(
            switchMap(api => {
              if (!api) {
                return of({
                  vm: null as PropertyDetailViewModel | null,
                  err: 'Could not load this property.' as string | null
                });
              }

              try {
                const vm = mapApiPropertyToDetailView(api);
                return this.listingsService.getSimilarListings(api).pipe(
                  map(items => ({
                    vm: {
                      ...vm,
                      nearby: {
                        title: 'Similar Properties',
                        items
                      }
                    },
                    err: null as string | null
                  })),
                  catchError(() => of({
                    vm: {
                      ...vm,
                      nearby: {
                        title: 'Similar Properties',
                        items: []
                      }
                    },
                    err: null as string | null
                  }))
                );
              } catch {
                return of({
                  vm: null as PropertyDetailViewModel | null,
                  err: 'Could not load this property.' as string | null
                });
              }
            }),
            catchError(() => of({
              vm: null as PropertyDetailViewModel | null,
              err: 'Could not load this property.' as string | null
            })),
            finalize(() => this.detailLoading.set(false))
          );
        }),
        takeUntilDestroyed()
      )
      .subscribe({
        next: ({ vm, err }) => {
          this.detail.set(vm);
          this.detailError.set(err);

          if (vm) {
            this.recentlyViewedService.add(this.detailToListingItem(vm));
          } else {
            this.appointmentOverlay.close();
          }
        },
        error: () => {
          this.detailLoading.set(false);
          this.detail.set(null);
          this.detailError.set('Could not load this property.');
          this.appointmentOverlay.close();
        }
      });
  }

  onBack(): void {
    history.back();
  }

  onShare(): void {
    const detail = this.detail();
    if (!detail) return;
    this.shareService.sharePropertyOnWhatsApp(detail);
  }

  onSave(): void {
    const vm = this.detail();
    if (!vm) return;
    this.savedService.toggle(this.detailToListingItem(vm));
  }

  /**
   * Converts a PropertyDetailViewModel (detail page shape) into the
   * ListingItem shape used by cards and carousels for display.
   */
  private detailToListingItem(vm: PropertyDetailViewModel): ListingItem {
    const stat = (label: string) => vm.stats.find(s => s.label === label)?.value ?? '';
    return {
      id:           vm.id,
      title:        vm.listingTitle,
      address:      vm.addressLine,
      price:        vm.price,
      badge:        vm.gallery.hotTag || vm.purpose,
      badgeVariant: vm.gallery.hotTag ? 'hot' : vm.purpose === 'For Rent' ? 'rent' : 'sale',
      imageUrl:     vm.gallery.primaryImage,
      beds:         Number(stat('Bedrooms')),
      baths:        Number(stat('Bathrooms')),
      area:         stat('Living area'),
      rent:         vm.purpose === 'For Rent'
    };
  }

  onOpenGallery(): void {
    console.log('open gallery');
  }

  onPlayVideo(): void {
    console.log('play video');
  }

  onViewAllVideos(): void {
    console.log('view all videos');
  }

  onVideoSelected(videoId: string): void {
    console.log('video selected', videoId);
  }

  onNearbyFavoriteToggled(id: string): void {
    console.log('favorite toggled', id);
  }

}
