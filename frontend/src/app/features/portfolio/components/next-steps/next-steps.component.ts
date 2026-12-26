import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LineIconComponent } from '@shared/components/line-icon';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { CvService } from '../../services/cv.service';
import { portfolioLink } from '../../utils';

/**
 * Closes a page with a way to get in touch. Project a "next" item into it to keep people reading;
 * without one the prompt takes the full width.
 */
@Component({
  selector: 'app-next-steps',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LineIconComponent, TrackInterestDirective, TranslatePipe],
  templateUrl: './next-steps.component.html',
  host: { class: 'mt-16 block border-t border-(--color-border-primary) pt-10 sm:mt-24 sm:pt-14' },
})
export class NextStepsComponent {
  protected cv = inject(CvService);
  protected readonly contactLink = portfolioLink('contact');
}
