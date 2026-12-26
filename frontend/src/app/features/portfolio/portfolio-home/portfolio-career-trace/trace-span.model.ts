import { TraceEntry } from './trace-entry.model';

/** An entry placed on the axis. Positions are percentages of its width. */
export interface TraceSpan extends TraceEntry {
  start: number;
  size: number;
}
