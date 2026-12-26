/** A project prepared for the home showcase, already in the visitor's language. */
export interface ShowcaseProject {
  id: number;
  title: string;
  description: string;
  demoUrl: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  /** Placement and competition, for projects born in one. Empty otherwise. */
  award: string;
  skills: string[];
}
