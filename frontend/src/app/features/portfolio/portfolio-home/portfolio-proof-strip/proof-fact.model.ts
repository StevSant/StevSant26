/** One verifiable fact, with the page that backs it up. */
export interface ProofFact {
  value: string;
  detail: string;
  link: (string | number)[];
}
