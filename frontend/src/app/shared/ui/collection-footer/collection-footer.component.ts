import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-collection-footer',
  imports: [MatIconModule, RouterLink],
  templateUrl: './collection-footer.component.html',
  styleUrl: './collection-footer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CollectionFooterComponent {
  readonly label = input.required<string>();
  readonly href = input.required<string>();
  readonly queryParams = input<Record<string, string | number | boolean | null> | undefined>(undefined);
}
