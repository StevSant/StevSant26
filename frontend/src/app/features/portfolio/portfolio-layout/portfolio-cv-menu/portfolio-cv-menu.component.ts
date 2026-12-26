import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LineIconComponent } from '@shared/components/line-icon';
import { DisclosureDirective } from '@shared/directives/disclosure.directive';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { CvService } from '../../services/cv.service';
import { PortfolioCvListComponent } from './portfolio-cv-list.component';

/** One click downloads the CV in the visitor's language. The arrow lists every version. */
@Component({
  selector: 'app-portfolio-cv-menu',
  imports: [
    DisclosureDirective,
    LineIconComponent,
    PortfolioCvListComponent,
    TrackInterestDirective,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-cv-menu.component.html',
  styleUrl: './portfolio-cv-menu.component.css',
})
export class PortfolioCvMenuComponent {
  protected readonly cv = inject(CvService);
}
