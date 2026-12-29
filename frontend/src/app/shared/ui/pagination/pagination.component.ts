import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

type PageToken = number | '…';

@Component({
  selector: 'app-pagination',
  imports: [MatIconModule],
  templateUrl: './pagination.component.html',
  styleUrl: './pagination.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaginationComponent {
  readonly page = input.required<number>();        // 1-based
  readonly pageCount = input.required<number>();   // total pages (>= 1)
  readonly ariaLabel = input<string>('Pagination');
  readonly total = input<number | null>(null);
  readonly pageSize = input<number | null>(null);
  readonly resultLabel = input('results');
  readonly resultLabelSingular = input<string | null>(null);
  readonly showResultRange = input(false);

  readonly pageChange = output<number>();

  readonly safeCount = computed(() => positiveInteger(this.pageCount()));
  readonly safePage = computed(() => clamp(positiveInteger(this.page()), 1, this.safeCount()));

  readonly canPrev = computed(() => this.safePage() > 1);
  readonly canNext = computed(() => this.safePage() < this.safeCount());
  readonly hasResults = computed(() => (this.total() ?? 0) > 0);
  readonly hasRange = computed(() => this.showResultRange() && this.total() !== null && this.hasResults());
  readonly isVisible = computed(() =>
    this.total() === null
      ? this.safeCount() > 1
      : this.hasResults() && (this.safeCount() > 1 || this.hasRange())
  );
  readonly resultRange = computed(() => {
    const total = this.total();
    const size = positiveInteger(this.pageSize() ?? 0, 0);
    if (total === null || total <= 0 || size <= 0) return '';
    const start = (this.safePage() - 1) * size + 1;
    const end = Math.min(this.safePage() * size, total);
    const noun = total === 1 && this.resultLabelSingular() ? this.resultLabelSingular() : this.resultLabel();
    return start === 1 && end === total
      ? `Showing all ${total} ${noun}`
      : `Showing ${start}-${end} of ${total} ${noun}`;
  });

  readonly tokens = computed<PageToken[]>(() => {
    const current = this.safePage();
    const total = this.safeCount();

    // small totals: show all pages
    if (total <= 7) return range(1, total);

    // window around current + first/last
    const windowStart = Math.max(2, current - 1);
    const windowEnd = Math.min(total - 1, current + 1);

    const out: PageToken[] = [1];

    if (windowStart > 2) out.push('…');

    for (let p = windowStart; p <= windowEnd; p++) out.push(p);

    if (windowEnd < total - 1) out.push('…');

    out.push(total);
    return out;
  });

  readonly compactTokens = computed<PageToken[]>(() => {
    const current = this.safePage();
    const total = this.safeCount();

    if (total <= 4) return range(1, total);
    if (current <= 2) return [1, 2, '…', total];
    if (current >= total - 1) return [1, '…', total - 1, total];
    return [1, '…', current, '…', total];
  });

  goTo(target: number) {
    const next = clamp(target, 1, this.safeCount());
    if (next !== this.safePage()) this.pageChange.emit(next);
  }

  prev() {
    if (this.canPrev()) this.goTo(this.safePage() - 1);
  }

  next() {
    if (this.canNext()) this.goTo(this.safePage() + 1);
  }

  isActive(token: PageToken): boolean {
    return typeof token === 'number' && token === this.safePage();
  }

  isEllipsis(token: PageToken): boolean {
    return typeof token !== 'number';
  }

  goToToken(token: PageToken): void {
    if (typeof token === 'number') this.goTo(token);
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

function positiveInteger(value: number, fallback = 1): number {
  return Number.isFinite(value) ? Math.max(1, Math.floor(value)) : fallback;
}

function range(start: number, end: number): number[] {
  const out: number[] = [];
  for (let i = start; i <= end; i++) out.push(i);
  return out;
}
