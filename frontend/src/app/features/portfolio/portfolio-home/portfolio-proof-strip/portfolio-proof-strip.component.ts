import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LineIconComponent } from '@shared/components/line-icon';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { ProofFact } from './proof-fact.model';

/** Short row of facts right under the hero, each linking to its evidence. */
@Component({
  selector: 'app-portfolio-proof-strip',
  imports: [LineIconComponent, RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-proof-strip.component.html',
})
export class PortfolioProofStripComponent {
  readonly facts = input.required<ProofFact[]>();
}
