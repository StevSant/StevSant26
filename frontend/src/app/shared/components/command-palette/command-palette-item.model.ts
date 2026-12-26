import { LineIconName } from '../line-icon';
import { CommandPaletteGroup } from './command-palette-group.type';

export interface CommandPaletteItem {
  /** Stable and unique, used to build DOM ids. */
  id: string;
  group: CommandPaletteGroup;
  label: string;
  icon: LineIconName;
  /** Secondary text on the right, such as a company or a language. */
  detail?: string;
  /** Related terms that also match and are shown when they do, such as the skills a project uses. */
  tags?: readonly string[];
  /** Terms that match without being shown: synonyms and the other language's wording. */
  keywords?: readonly string[];
  /** The terminal spelling of this item. Shown as a hint, and it matches too. */
  command: string;
  /** Listed before anything is typed. */
  suggested?: boolean;
  run: () => void | Promise<void>;
}
