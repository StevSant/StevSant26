import { LineIconName } from '@shared/components/line-icon';
import { TraceEntry } from './trace-entry.model';

/** Entries sharing one row of the career trace. */
export interface TraceGroup {
  icon: LineIconName;
  label: string;
  detail: string;
  entries: TraceEntry[];
}
