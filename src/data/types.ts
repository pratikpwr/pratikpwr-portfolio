export type StatItem = {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  detail: string;
};

export type ArtKind = 'care' | 'pos' | 'kitchen' | 'farm' | 'patil' | 'nearme';

export type WorkItem = {
  id: string;
  title: string;
  org: string;
  href: string;
  cta: string;
  description: string;
  stack: string;
  /** Items with art show as cards. All other items show as rows. */
  art?: ArtKind;
};

export type SkillGroup = {
  name: string;
  items: string[];
};

export type ExperienceItem = {
  year: string;
  period: string;
  company: string;
  companyHref: string;
  role: string;
  summary: string;
  wins: Array<{ html: string }>;
};

export type MethodItem = {
  title: string;
  bodyHtml: string;
};

export type AboutMetaRow = {
  label: string;
  valueHtml: string;
};

export type ContactLink = {
  href: string;
  label: string;
  detail: string;
  external?: boolean;
};
