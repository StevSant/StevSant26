import { TraceGroup } from './trace-group.model';
import { TraceSpan } from './trace-span.model';

export interface CareerTrace {
  rows: (Omit<TraceGroup, 'entries'> & { spans: TraceSpan[] })[];
  /** January of each year, for the axis. */
  years: { label: number; start: number }[];
}
