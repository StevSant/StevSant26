import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SkillUsage } from '@core/models';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { DetailFact } from '../../utils';
import { SkillTagsComponent } from '../skill-tags/skill-tags.component';

/** Opening of every detail page: what it is and its result on the left, the facts on the right. */
@Component({
  selector: 'app-detail-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LineIconComponent, SkillTagsComponent, TranslatePipe],
  templateUrl: './detail-header.component.html',
  host: { class: 'block page-band' },
})
export class DetailHeaderComponent {
  backLink = input.required<(string | number)[]>();
  backLabel = input.required<string>();
  heading = input.required<string>();
  /** Company or organiser, under the title. */
  subheading = input('');
  logoUrl = input<string | null>(null);
  outcome = input('');
  lede = input('');
  facts = input<DetailFact[]>([]);
  usages = input<SkillUsage[]>([]);
}
