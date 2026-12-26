import { LineIconName } from '@shared/components/line-icon';

/** Portfolio pages reached from the menus, relative to the layout route. */
export const PORTFOLIO_NAV_LINKS: readonly {
  path: string;
  labelKey: string;
  icon: LineIconName;
  /** Primary links stay visible on desktop, the rest go under "More". */
  isPrimary: boolean;
}[] = [
  { path: 'projects', labelKey: 'portfolio.nav.projects', icon: 'projects', isPrimary: true },
  { path: 'experience', labelKey: 'portfolio.nav.experience', icon: 'briefcase', isPrimary: true },
  { path: 'skills', labelKey: 'portfolio.nav.skills', icon: 'skills', isPrimary: true },
  { path: 'education', labelKey: 'portfolio.nav.education', icon: 'education', isPrimary: false },
  {
    path: 'competitions',
    labelKey: 'portfolio.nav.competitions',
    icon: 'sparkle',
    isPrimary: false,
  },
  { path: 'events', labelKey: 'portfolio.nav.events', icon: 'calendar', isPrimary: false },
];
