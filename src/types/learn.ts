import type { Localized } from '../i18n/localized';

/** A single learning article compiled from Markdown at build time. */
export interface LearnArticle {
  slug: string;
  order: number;
  /** Catalogue ontology ID to embed, e.g. "official/cosmic-coffee" */
  embed?: string;
  /** Human review status, e.g. "under-human-review" */
  reviewStatus?: string;
  title: Localized<string>;
  description: Localized<string>;
  /** HTML content rendered from Markdown, per language */
  html: Localized<string>;
}

/** A course groups related articles into a learning path or hands-on lab. */
export interface LearnCourse {
  slug: string;
  type: 'path' | 'lab';
  icon: string;
  title: Localized<string>;
  description: Localized<string>;
  articles: LearnArticle[];
}

/** The full learn manifest emitted by compile-learn.ts */
export interface LearnManifest {
  generatedAt: string;
  courses: LearnCourse[];
}
