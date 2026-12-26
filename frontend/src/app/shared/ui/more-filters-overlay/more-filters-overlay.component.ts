import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  effect,
  input,
  output,
  signal
} from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import {
  EMPTY_MORE_FILTERS,
  MoreFiltersFormValue,
  MoreFiltersOverlayData,
  MoreFiltersOverlayResult
} from '../../../core/models/filter.models';

@Component({
  selector: 'app-more-filters-overlay',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule
  ],
  templateUrl: './more-filters-overlay.component.html',
  styleUrl: './more-filters-overlay.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MoreFiltersOverlayComponent {
  readonly data = input.required<MoreFiltersOverlayData>();
  readonly closed = output<void>();
  readonly applied = output<MoreFiltersOverlayResult>();

  readonly form = new FormGroup({
    minArea: new FormControl('', { nonNullable: true }),
    maxArea: new FormControl('', { nonNullable: true }),
    bedrooms: new FormControl('any', { nonNullable: true }),
    bathrooms: new FormControl('any', { nonNullable: true }),
    purpose: new FormControl('any', { nonNullable: true }),
    furnishing: new FormControl('any', { nonNullable: true }),
    amenity: new FormControl('', { nonNullable: true }),
    feature: new FormControl('', { nonNullable: true }),
    verifiedOnly: new FormControl(false, { nonNullable: true }),
    withPhotos: new FormControl(false, { nonNullable: true })
  });

  readonly formValue = signal<MoreFiltersFormValue>({ ...EMPTY_MORE_FILTERS });
  readonly filterCount = computed(() => {
    const filters = this.formValue();
    let count = 0;
    if (filters.minArea || filters.maxArea) count += 1;
    if (filters.bedrooms !== 'any') count += 1;
    if (filters.bathrooms !== 'any') count += 1;
    if (filters.purpose !== 'any') count += 1;
    if (filters.furnishing !== 'any') count += 1;
    if (filters.amenity) count += 1;
    if (filters.feature) count += 1;
    if (filters.verifiedOnly) count += 1;
    if (filters.withPhotos) count += 1;
    return count;
  });

  constructor() {
    effect(() => {
      const data = this.data();
      this.form.reset(data.filters, { emitEvent: false });
      this.formValue.set({ ...data.filters });
    });

    this.form.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.formValue.set(this.form.getRawValue());
      });
  }

  @HostListener('document:keydown.escape')
  close(): void {
    this.closed.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if ((event.target as HTMLElement).classList.contains('more-filters-overlay')) {
      this.close();
    }
  }

  reset(): void {
    this.form.reset(EMPTY_MORE_FILTERS);
  }

  apply(): void {
    this.applied.emit({ filters: this.form.getRawValue() });
  }
}
