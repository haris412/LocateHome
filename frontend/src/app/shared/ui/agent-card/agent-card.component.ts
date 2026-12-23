import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { AgentItem } from '../../../core/models/agent.model';
import { MatIcon } from "@angular/material/icon";
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-agent-card',
  templateUrl: './agent-card.component.html',
  styleUrl: './agent-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIcon, MatTooltipModule, RouterLink]
})
export class AgentCardComponent {
  readonly item = input.required<AgentItem>();
  readonly presentation = input<'default' | 'home'>('default');
  readonly avatarFailed = signal(false);
  readonly agencyLogoFailed = signal(false);

  onAvatarError(): void {
    this.avatarFailed.set(true);
  }

  onAgencyLogoError(): void {
    this.agencyLogoFailed.set(true);
  }
}
