import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { CvService } from '../../services/cv.service';

/** Every CV with its language, each one to open or to download. */
@Component({
  selector: 'app-portfolio-cv-list',
  imports: [LineIconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-cv-list.component.html',
  styleUrl: './portfolio-cv-list.component.css',
})
export class PortfolioCvListComponent {
  protected readonly cv = inject(CvService);
  readonly selected = output<void>();
}
