import { CommandPaletteGroup } from './command-palette-group.type';
import { CommandPaletteItem } from './command-palette-item.model';

export interface CommandPaletteSection {
  group: CommandPaletteGroup;
  items: CommandPaletteItem[];
}
