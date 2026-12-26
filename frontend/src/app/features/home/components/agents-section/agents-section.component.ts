import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AgentItem } from '@/core/models/agent.model';
import { AgentCardComponent } from '../../../../shared/ui/agent-card/agent-card.component';
import { SectionHeadingComponent } from '../../../../shared/ui/section-heading/section-heading.component';
import { CollectionFooterComponent } from '../../../../shared/ui/collection-footer/collection-footer.component';

@Component({
  selector: 'app-agents-section',
  imports: [AgentCardComponent, SectionHeadingComponent, CollectionFooterComponent],
  templateUrl: './agents-section.component.html',
  styleUrl: './agents-section.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AgentsSectionComponent {
  readonly items = input.required<readonly AgentItem[]>();
}
