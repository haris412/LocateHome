import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';

import { AgentFilters } from '@/core/models/agent.model';
import { AgentsService } from '../../services/agents.service';
import { FilterShellComponent } from '../../../../shared/ui/filter-shell/filter-shell.component';
import { LocationSearchFieldComponent } from '../../../../shared/ui/location-search-field/location-search-field.component';

@Component({
  selector: 'app-agents-filters',
  standalone: true,
  imports: [
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
    FilterShellComponent,
    LocationSearchFieldComponent
  ],
  templateUrl: './agents-filters.component.html',
  styleUrl: './agents-filters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgentsFiltersComponent {
  private readonly agentsService   = inject(AgentsService);

  readonly filtersChange = output<AgentFilters>();

  readonly filters     = signal<AgentFilters>({ location: null, agency: null, rating: null });
  readonly agencies    = signal<string[]>([]);
  readonly ratings     = [4, 4.5, 4.7, 4.8];

  constructor() {
    // Load agencies from API once
    this.agentsService
      .getAgencies()
      .pipe(takeUntilDestroyed())
      .subscribe((names) => this.agencies.set(names));

  }

  onLocationSearch(value: string): void {
    const location = value.trim() || null;
    if (this.filters().location === location) return;
    this.filters.update((f) => ({ ...f, location }));
    this.emitFilters();
  }

  updateFilter(key: keyof AgentFilters, value: string | number | null): void {
    this.filters.update((f) => ({ ...f, [key]: value }));
    this.emitFilters();
  }

  private emitFilters(): void {
    this.filtersChange.emit(this.filters());
  }
}
