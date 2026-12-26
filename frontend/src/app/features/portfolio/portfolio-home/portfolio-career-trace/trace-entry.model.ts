import { TraceSpanKind } from './trace-span-kind.type';

/** Something dated, before it is placed on the time axis. */
export interface TraceEntry {
  key: string;
  kind: TraceSpanKind;
  label: string;
  /** Dates in words, for the tooltip and screen readers. */
  period: string;
  link: (string | number)[];
  startDate: string | null;
  /** Null for something still going on. */
  endDate: string | null;
  /** A single day (a project, an award) instead of a stretch of time. */
  isMoment?: boolean;
  /** Short text always shown beside the mark. */
  caption?: string;
}
