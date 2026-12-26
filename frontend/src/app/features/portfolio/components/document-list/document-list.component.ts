import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Document } from '@core/models';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioDataService } from '../../services/portfolio-data.service';

/** Certificates and other files attached to a role, competition or event. */
@Component({
  selector: 'app-document-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LineIconComponent, TranslatePipe],
  templateUrl: './document-list.component.html',
})
export class DocumentListComponent {
  protected data = inject(PortfolioDataService);
  documents = input.required<Document[]>();
}
