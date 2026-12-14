/**
 * Build-time learning content compiler.
 *
 * Scans content/learn/<course-dir>/ subdirectories, reads _meta.md for
 * course metadata and *.md files for articles, and emits public/learn.json.
 *
 * Bilingual content uses sidecar files:
 *   content/learn/
 *     ontology-fundamentals/
 *       _meta.md                              ← English course metadata
 *       _meta.zh.md                           ← optional Chinese metadata
 *       01-what-is-an-ontology.md             ← English article (source of truth)
 *       01-what-is-an-ontology.zh.md          ← optional Chinese article
 *
 * English files remain the source of truth for slug, order, type, icon,
 * embed, and reviewStatus. Chinese sidecars may repeat those fields, but the
 * compiler verifies they match exactly.
 *
 * Usage: npx tsx scripts/compile-learn.ts
 */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marked, type Tokens } from 'marked';
import type { LearnArticle, LearnCourse, LearnManifest } from '../src/types/learn.js';
import type { Localized } from '../src/i18n/localized.js';
import { sanitizeLearnHtml } from '../src/lib/learn/sanitizeHtml.js';

// ------------------------------------------------------------------
// Quiz block renderer — converts ```quiz fenced blocks to data divs
// ------------------------------------------------------------------

/** Parse a ```quiz code block into a JSON-serialisable quiz object.
 *
 * Syntax:
 *   Q: Question text here
 *   - Option A
 *   - Option B [correct]
 *   - Option C
 *   > Explanation shown after answering.
 */
interface QuizOption {
  text: string;
  correct: boolean;
}
interface QuizData {
  question: string;
  options: QuizOption[];
  explanation: string;
}

function parseQuizBlock(raw: string): QuizData {
  const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  let question = '';
  const options: QuizOption[] = [];
  const explanationLines: string[] = [];

  for (const line of lines) {
    if (line.startsWith('Q:')) {
      question = line.slice(2).trim();
    } else if (line.startsWith('- ')) {
      const isCorrect = line.endsWith('[correct]');
      const text = isCorrect ? line.slice(2, -9).trim() : line.slice(2).trim();
      options.push({ text, correct: isCorrect });
    } else if (line.startsWith('>')) {
      explanationLines.push(line.slice(1).trim());
    }
  }

  if (!question) throw new Error('Quiz block missing "Q:" question line');
  if (options.length < 2) throw new Error('Quiz block needs at least 2 options');
  if (!options.some((o) => o.correct)) throw new Error('Quiz block needs at least one [correct] option');

  return { question, options, explanation: explanationLines.join(' ') };
}

/** Custom marked renderer that converts ```quiz blocks into data divs */
const quizRenderer = {
  code(token: Tokens.Code): string | false {
    if (token.lang !== 'quiz') return false;
    const quiz = parseQuizBlock(token.text);
    // Encode as HTML-safe JSON in a data attribute
    const json = JSON.stringify(quiz).replace(/&/g, '&amp;').replace(/'/g, '&#39;').replace(/"/g, '&quot;');
    // Include visible fallback text so quiz is visible even before JS hydration
    const escapedQ = quiz.question.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    return `<div class="quiz-block" data-quiz="${json}"><p class="quiz-fallback">&#x2753; ${escapedQ}</p></div>\n`;
  },
};

marked.use({ renderer: quizRenderer });

const ROOT = join(import.meta.dirname, '..');
const DEFAULT_CONTENT_DIR = join(ROOT, 'content', 'learn');
const DEFAULT_OUTPUT_PATH = join(ROOT, 'public', 'learn.json');

const COURSE_META_FILE = '_meta.md';
const COURSE_META_ZH_FILE = '_meta.zh.md';
const ZH_SUFFIX = '.zh.md';

// ------------------------------------------------------------------
// Frontmatter parser (simple YAML-like key: value)
// ------------------------------------------------------------------

interface CourseFrontmatter {
  title: string;
  slug: string;
  description: string;
  type: 'path' | 'lab';
  icon: string;
}

function parseFrontmatter<T extends Record<string, string>>(
  content: string,
  filePath: string,
  requiredFields: readonly string[],
): { meta: T; body: string } {
  if (!content.startsWith('---')) {
    throw new Error(`${filePath}: missing frontmatter (must start with ---)`);
  }
  const endIdx = content.indexOf('---', 3);
  if (endIdx === -1) {
    throw new Error(`${filePath}: unclosed frontmatter block`);
  }
  const raw = content.slice(3, endIdx).trim();
  const body = content.slice(endIdx + 3).trim();

  const meta: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    let value = line.slice(colonIdx + 1).trim();
    // Strip surrounding quotes (YAML allows "..." or '...')
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    meta[key] = value;
  }

  for (const field of requiredFields) {
    if (!meta[field]) {
      throw new Error(`${filePath}: missing required frontmatter field "${field}"`);
    }
  }

  return { meta: meta as T, body };
}

/**
 * Normalize a shared field before comparison: blank optional fields mean
 * "absent", and order is compared numerically so `01` matches `1`.
 */
function normalizeSharedValue(field: string, raw: string | undefined): string | undefined {
  if (raw === undefined || raw === '') return undefined;
  if (field === 'order') {
    const parsed = parseInt(raw, 10);
    return isNaN(parsed) ? raw : String(parsed);
  }
  return raw;
}

/**
 * Chinese sidecars may repeat source-of-truth fields (slug, order, …).
 * When present they must match the English value.
 */
function assertSharedFieldsMatch(
  zhMeta: Record<string, string>,
  enValues: Record<string, string | undefined>,
  fields: readonly string[],
  zhPath: string,
): void {
  for (const field of fields) {
    if (!(field in zhMeta)) continue;
    const zhValue = normalizeSharedValue(field, zhMeta[field]);
    const enValue = normalizeSharedValue(field, enValues[field]);
    if (zhValue !== enValue) {
      const expected = enValue === undefined ? 'have no value in the English source' : `be "${enValue}"`;
      throw new Error(`${zhPath}: "${field}" must ${expected}`);
    }
  }
}

function countMatches(html: string, pattern: RegExp): number {
  return html.match(pattern)?.length ?? 0;
}

function compileMarkdownBody(body: string, filePath: string): string {
  const rawHtml = marked.parse(body, { async: false }) as string;
  const html = sanitizeLearnHtml(rawHtml);
  if (!html.trim()) {
    throw new Error(`${filePath}: compiled HTML is empty`);
  }
  return html;
}

interface ChineseArticleSidecar {
  title: string;
  description: string;
  html: string;
}

const ARTICLE_SHARED_FIELDS = ['slug', 'order', 'embed', 'reviewStatus'] as const;
const COURSE_SHARED_FIELDS = ['slug', 'type', 'icon'] as const;

function compileChineseArticleSidecar(
  zhPath: string,
  en: {
    html: string;
    values: Record<string, string | undefined>;
  },
): ChineseArticleSidecar {
  const content = readFileSync(zhPath, 'utf-8');
  const { meta, body } = parseFrontmatter<Record<string, string>>(
    content,
    zhPath,
    ['title', 'description'],
  );

  assertSharedFieldsMatch(meta, en.values, ARTICLE_SHARED_FIELDS, zhPath);

  if (!body) {
    throw new Error(`${zhPath}: Chinese body is empty`);
  }

  let html: string;
  try {
    html = compileMarkdownBody(body, zhPath);
  } catch (e) {
    // Markdown/quiz parse errors do not carry the file path; add it here.
    const message = (e as Error).message;
    throw new Error(
      message.startsWith(`${zhPath}:`) ? message : `${zhPath}: ${message}`,
    );
  }

  const enH2 = countMatches(en.html, /<h2\b/g);
  const zhH2 = countMatches(html, /<h2\b/g);
  if (enH2 !== zhH2) {
    throw new Error(
      `${zhPath}: expected ${enH2} <h2> heading(s) to match the English article, found ${zhH2}`,
    );
  }

  const enQuizzes = countMatches(en.html, /class="quiz-block"/g);
  const zhQuizzes = countMatches(html, /class="quiz-block"/g);
  if (enQuizzes !== zhQuizzes) {
    throw new Error(
      `${zhPath}: expected ${enQuizzes} quiz block(s) to match the English article, found ${zhQuizzes}`,
    );
  }

  return {
    title: meta['title'],
    description: meta['description'],
    html,
  };
}

// ------------------------------------------------------------------
// Main compiler
// ------------------------------------------------------------------

export interface CompileLearnOptions {
  /** Directory containing course subdirectories. Defaults to content/learn. */
  contentDir?: string;
  /** Suppress progress/error logging (used by tests). */
  quiet?: boolean;
}

const COURSE_REQUIRED = ['title', 'slug', 'description', 'type', 'icon'] as const;
const ARTICLE_REQUIRED = ['title', 'slug', 'description', 'order'] as const;

export function compileLearnContent(options: CompileLearnOptions = {}): LearnManifest {
  const contentDir = options.contentDir ?? DEFAULT_CONTENT_DIR;
  const errors: string[] = [];
  const log = (message: string) => {
    if (!options.quiet) console.log(message);
  };
  const fail = (message: string) => {
    errors.push(message);
    if (!options.quiet) console.error(message);
  };

  const courses: LearnCourse[] = [];

  if (!existsSync(contentDir)) {
    throw new Error(`Learn content directory not found: ${contentDir}`);
  }

  // Discover course directories
  const dirs = readdirSync(contentDir)
    .filter((d) => {
      const full = join(contentDir, d);
      return statSync(full).isDirectory();
    })
    .sort();

  for (const dirName of dirs) {
    const courseDir = join(contentDir, dirName);
    const metaPath = join(courseDir, COURSE_META_FILE);
    const metaZhPath = join(courseDir, COURSE_META_ZH_FILE);

    if (!existsSync(metaPath)) {
      fail(`✘ ${dirName}/: missing ${COURSE_META_FILE}`);
      continue;
    }

    // Parse English course metadata (source of truth)
    let courseMeta: CourseFrontmatter;
    let courseTitle: Localized<string>;
    let courseDescription: Localized<string>;
    try {
      const metaContent = readFileSync(metaPath, 'utf-8');
      const parsed = parseFrontmatter<Record<string, string>>(metaContent, metaPath, COURSE_REQUIRED);
      courseMeta = {
        title: parsed.meta['title'],
        slug: parsed.meta['slug'],
        description: parsed.meta['description'],
        type: parsed.meta['type'] as 'path' | 'lab',
        icon: parsed.meta['icon'],
      };
      if (courseMeta.type !== 'path' && courseMeta.type !== 'lab') {
        throw new Error(`${metaPath}: "type" must be "path" or "lab"`);
      }
      courseTitle = { en: courseMeta.title };
      courseDescription = { en: courseMeta.description };
    } catch (e) {
      fail(`✘ ${metaPath}: ${(e as Error).message}`);
      continue;
    }

    // Optional Chinese course metadata
    if (existsSync(metaZhPath)) {
      try {
        const zhContent = readFileSync(metaZhPath, 'utf-8');
        const { meta } = parseFrontmatter<Record<string, string>>(
          zhContent,
          metaZhPath,
          ['title', 'description'],
        );
        assertSharedFieldsMatch(
          meta,
          {
            slug: courseMeta.slug,
            type: courseMeta.type,
            icon: courseMeta.icon,
          },
          COURSE_SHARED_FIELDS,
          metaZhPath,
        );
        courseTitle = { en: courseMeta.title, zh: meta['title'] };
        courseDescription = { en: courseMeta.description, zh: meta['description'] };
      } catch (e) {
        fail(`✘ ${metaZhPath}: ${(e as Error).message}`);
      }
    }

    // Validate Chinese sidecars are not orphaned
    const courseFiles = readdirSync(courseDir);
    for (const file of courseFiles) {
      if (!file.endsWith(ZH_SUFFIX) || file === COURSE_META_ZH_FILE) continue;
      const baseFile = `${file.slice(0, -ZH_SUFFIX.length)}.md`;
      if (!courseFiles.includes(baseFile)) {
        fail(`✘ ${file}: Chinese sidecar has no English source (${baseFile})`);
      }
    }

    // Parse articles in this course
    const articles: LearnArticle[] = [];
    const seenSlugs = new Set<string>();
    const files = courseFiles
      .filter((f) => f.endsWith('.md') && f !== COURSE_META_FILE && !f.endsWith(ZH_SUFFIX))
      .sort();

    for (const file of files) {
      const filePath = join(courseDir, file);
      try {
        const content = readFileSync(filePath, 'utf-8');
        const { meta, body } = parseFrontmatter<Record<string, string>>(
          content,
          filePath,
          ARTICLE_REQUIRED,
        );
        const order = parseInt(meta['order'], 10);
        if (isNaN(order)) {
          throw new Error(`${filePath}: "order" must be a number`);
        }

        const slug = meta['slug'];
        if (seenSlugs.has(slug)) {
          throw new Error(`${filePath}: duplicate article slug "${slug}" in this course`);
        }
        seenSlugs.add(slug);

        const html = compileMarkdownBody(body, filePath);

        const articleTitle: Localized<string> = { en: meta['title'] };
        const articleDescription: Localized<string> = { en: meta['description'] };
        const articleHtml: Localized<string> = { en: html };

        const zhPath = join(courseDir, `${file.slice(0, -'.md'.length)}${ZH_SUFFIX}`);
        if (existsSync(zhPath)) {
          try {
            const zh = compileChineseArticleSidecar(zhPath, {
              html,
              values: {
                slug,
                order: String(order),
                embed: meta['embed'] || undefined,
                reviewStatus: meta['reviewStatus'] || undefined,
              },
            });
            articleTitle.zh = zh.title;
            articleDescription.zh = zh.description;
            articleHtml.zh = zh.html;
          } catch (e) {
            fail((e as Error).message);
          }
        }

        articles.push({
          slug,
          title: articleTitle,
          description: articleDescription,
          order,
          embed: meta['embed'] || undefined,
          reviewStatus: meta['reviewStatus'] || undefined,
          html: articleHtml,
        });

        log(`  ✔ ${courseMeta.slug}/${slug}`);
      } catch (e) {
        fail(`  ✘ ${file}: ${(e as Error).message}`);
      }
    }

    articles.sort((a, b) => a.order - b.order);

    courses.push({
      slug: courseMeta.slug,
      title: courseTitle,
      description: courseDescription,
      type: courseMeta.type,
      icon: courseMeta.icon,
      articles,
    });

    log(`✔ ${courseMeta.slug} (${articles.length} articles)`);
  }

  if (errors.length > 0) {
    throw new Error(
      `Learn content compilation failed with ${errors.length} error(s):\n${errors.join('\n')}`,
    );
  }

  return {
    generatedAt: new Date().toISOString(),
    courses,
  };
}

// ------------------------------------------------------------------
// Run
// ------------------------------------------------------------------

function isDirectInvocation(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return resolve(entry) === resolve(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

function run(): void {
  try {
    const manifest = compileLearnContent();
    const totalArticles = manifest.courses.reduce((sum, c) => sum + c.articles.length, 0);
    writeFileSync(DEFAULT_OUTPUT_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf-8');
    console.log(
      `\n✔ Wrote ${manifest.courses.length} courses (${totalArticles} articles) to ${DEFAULT_OUTPUT_PATH}`,
    );
  } catch (e) {
    console.error(`\n${(e as Error).message}`);
    process.exit(1);
  }
}

if (isDirectInvocation()) {
  run();
}
