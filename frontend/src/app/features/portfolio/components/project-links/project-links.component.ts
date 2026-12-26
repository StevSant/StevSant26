import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Project } from '@core/models';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { projectDemoLabelKey, projectUrlLabelKey } from '../../utils';

/** Links to a project's running demo or recording, and to its code. */
@Component({
  selector: 'app-project-links',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LineIconComponent, TranslatePipe],
  templateUrl: './project-links.component.html',
  host: { '[class.hidden]': '!project().url && !project().demo_url' },
})
export class ProjectLinksComponent {
  project = input.required<Project>();
  /** Project title, so repeated "View code" links stay distinguishable to screen readers. */
  projectTitle = input.required<string>();
  appearance = input<'button' | 'text'>('text');

  protected readonly demoLabelKey = projectDemoLabelKey;
  protected readonly urlLabelKey = projectUrlLabelKey;
}
