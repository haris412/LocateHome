import { ChangeDetectionStrategy, Component } from '@angular/core';

import { InfoChipComponent } from '../../../../shared/ui/info-chip/info-chip.component';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-valuation-section',
  standalone: true,
  imports: [
    InfoChipComponent,
    MatIconModule
  ],
  templateUrl: './valuation-section.component.html',
  styleUrl: './valuation-section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ValuationSectionComponent {
  readonly stats = [
    { label: 'Valuations generated', value: '12,400+', icon: 'query_stats', iconClass: 'icon-financial' },
    { label: 'Avg. turnaround', value: 'Under 2 min', icon: 'schedule', iconClass: 'icon-calendar' },
    { label: 'Regions covered', value: 'Multi-market', icon: 'location_on', iconClass: 'icon-location' }
  ];

}
