/** A public profile or chat where the owner can be reached. */
export interface ContactChannel {
  name: string;
  /** Handle or number, shown so visitors know where the link goes. */
  handle: string;
  url: string;
}
