/** One line of the facts list at the top of a detail page. */
export interface DetailFact {
  labelKey: string;
  value: string;
  link?: (string | number)[];
}
