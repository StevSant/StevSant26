import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Experience } from '@core/models';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioDataService } from '../../services/portfolio-data.service';
import { portfolioLink } from '../../utils';

/** Every role held at one company, newest first, with the one on screen marked. */
@Component({
  selector: 'app-company-roles',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './company-roles.component.html',
  host: { class: 'block' },
})
export class CompanyRolesComponent {
  protected data = inject(PortfolioDataService);

  roles = input.required<Experience[]>();
  currentId = input.required<number>();

  protected linkTo(role: Experience): (string | number)[] {
    return portfolioLink('experience', role.id);
  }
}
