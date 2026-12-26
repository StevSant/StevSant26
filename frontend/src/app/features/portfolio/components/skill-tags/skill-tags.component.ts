import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { SkillUsage } from '@core/models';
import { SkillIconComponent } from '@shared/components/skill-icon/skill-icon.component';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioDataService } from '../../services/portfolio-data.service';

/** The skills behind a project or role, as a quiet inline list. */
@Component({
  selector: 'app-skill-tags',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SkillIconComponent, TranslatePipe],
  templateUrl: './skill-tags.component.html',
  host: { '[class.hidden]': 'usages().length === 0' },
})
export class SkillTagsComponent {
  protected data = inject(PortfolioDataService);

  usages = input.required<SkillUsage[]>();
  /** Show at most this many, with a count of the rest. 0 shows all. */
  max = input(0);

  protected visible = computed(() =>
    this.max() > 0 ? this.usages().slice(0, this.max()) : this.usages(),
  );
  protected hiddenCount = computed(() => this.usages().length - this.visible().length);
}
