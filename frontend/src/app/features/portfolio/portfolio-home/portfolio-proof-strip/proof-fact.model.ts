import { LineIconName } from '@shared/components/line-icon';

/** One verifiable fact, with the page that backs it up. */
export interface ProofFact {
  icon: LineIconName;
  value: string;
  detail: string;
  link: (string | number)[];
}
