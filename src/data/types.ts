export type ArtKind = 'care' | 'pos' | 'kitchen' | 'farm' | 'patil' | 'nearme';

export type WorkItem = {
  id: string;
  title: string;
  org: string;
  href: string;
  cta: string;
  description: string;
  stack: string;
  /** Drawn art, for the projects that get their own screen. */
  art?: ArtKind;
};
