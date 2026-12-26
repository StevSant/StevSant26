import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommandPaletteComponent } from '@shared/components/command-palette';
import { PaletteState } from './palette-state.service';
import { PortfolioCommands } from './portfolio-commands.service';

@Component({
  selector: 'app-portfolio-palette',
  imports: [CommandPaletteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Provided here so the commands resolve links against the layout's route.
  providers: [PortfolioCommands],
  template: ` <app-command-palette [items]="commands.items()" [isOpen]="state.isOpen" /> `,
})
export class PortfolioPaletteComponent {
  protected readonly state = inject(PaletteState);
  protected readonly commands = inject(PortfolioCommands);
}
