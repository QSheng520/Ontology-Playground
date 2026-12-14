import { afterEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { compileLearnContent } from './compile-learn';

const EN_META = [
  '---',
  'title: Course',
  'slug: course',
  'description: English course description',
  'type: path',
  'icon: 📚',
  '---',
  '',
].join('\n');

const ZH_META = [
  '---',
  'title: 课程',
  'description: 中文课程描述',
  '---',
  '',
].join('\n');

const EN_ARTICLE = [
  '---',
  'title: Article',
  'slug: article',
  'description: English article description',
  'order: 1',
  'embed: official/cosmic-coffee',
  'reviewStatus: under-human-review',
  '---',
  '',
  '## Section',
  '',
  'English body.',
  '',
  '```quiz',
  'Q: English question?',
  '- Yes [correct]',
  '- No',
  '> Because.',
  '```',
  '',
].join('\n');

const ZH_ARTICLE = [
  '---',
  'title: 文章',
  'description: 中文文章描述',
  '---',
  '',
  '## 章节',
  '',
  '中文正文。',
  '',
  '```quiz',
  'Q: 中文问题？',
  '- 是 [correct]',
  '- 否',
  '> 因为。',
  '```',
  '',
].join('\n');

const tempDirs: string[] = [];

function makeContent(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'learn-compile-'));
  tempDirs.push(root);
  for (const [relativePath, content] of Object.entries(files)) {
    const fullPath = join(root, relativePath);
    mkdirSync(dirname(fullPath), { recursive: true });
    writeFileSync(fullPath, content, 'utf-8');
  }
  return root;
}

function compile(files: Record<string, string>) {
  return compileLearnContent({ contentDir: makeContent(files), quiet: true });
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe('compile-learn localized output', () => {
  it('emits English-only localized values when no Chinese sidecar exists', () => {
    const manifest = compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
    });

    const course = manifest.courses[0];
    expect(course.title).toEqual({ en: 'Course' });
    expect(course.description).toEqual({ en: 'English course description' });
    expect(course.articles[0].title).toEqual({ en: 'Article' });
    expect(course.articles[0].description).toEqual({ en: 'English article description' });
    expect(Object.keys(course.articles[0].html)).toEqual(['en']);
  });

  it('adds zh values when a Chinese article sidecar exists', () => {
    const manifest = compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': ZH_ARTICLE,
    });

    const article = manifest.courses[0].articles[0];
    expect(article.title).toEqual({ en: 'Article', zh: '文章' });
    expect(article.description).toEqual({
      en: 'English article description',
      zh: '中文文章描述',
    });
    expect(article.html.zh).toContain('中文正文');
    expect(article.html.zh).toContain('data-quiz');
  });

  it('adds zh course metadata without changing slug, type, or icon', () => {
    const manifest = compile({
      'course/_meta.md': EN_META,
      'course/_meta.zh.md': ZH_META,
      'course/01-article.md': EN_ARTICLE,
    });

    const course = manifest.courses[0];
    expect(course.title).toEqual({ en: 'Course', zh: '课程' });
    expect(course.description).toEqual({
      en: 'English course description',
      zh: '中文课程描述',
    });
    expect(course.slug).toBe('course');
    expect(course.type).toBe('path');
    expect(course.icon).toBe('📚');
  });

  it('rejects Chinese course metadata whose source-of-truth fields differ', () => {
    const mismatched = ZH_META.replace('---\n', '---\ntype: lab\n');
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/_meta.zh.md': mismatched,
      'course/01-article.md': EN_ARTICLE,
    })).toThrow(/"type" must be "path"/);
  });

  it('rejects Chinese course metadata missing title or description', () => {
    const missingTitle = [
      '---',
      'description: 中文课程描述',
      '---',
      '',
    ].join('\n');
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/_meta.zh.md': missingTitle,
      'course/01-article.md': EN_ARTICLE,
    })).toThrow(/missing required frontmatter field "title"/);
  });

  it('inherits order, embed, and reviewStatus from the English article', () => {
    const manifest = compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': ZH_ARTICLE,
    });

    const article = manifest.courses[0].articles[0];
    expect(article.order).toBe(1);
    expect(article.embed).toBe('official/cosmic-coffee');
    expect(article.reviewStatus).toBe('under-human-review');
  });

  it('rejects an orphaned Chinese sidecar', () => {
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/02-missing.zh.md': ZH_ARTICLE,
    })).toThrow(/no English source|02-missing\.md/);
  });

  it('rejects a Chinese sidecar whose slug differs from the English source', () => {
    const mismatched = ZH_ARTICLE.replace(
      '---\n',
      '---\nslug: other\n',
    );
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': mismatched,
    })).toThrow(/"slug" must be "article"/);
  });

  it('rejects a Chinese sidecar whose order differs from the English source', () => {
    const mismatched = ZH_ARTICLE.replace(
      '---\n',
      '---\norder: 2\n',
    );
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': mismatched,
    })).toThrow(/"order" must be "1"/);
  });

  it('accepts numerically equal order and blank optional fields', () => {
    const english = EN_ARTICLE
      .replace('embed: official/cosmic-coffee\n', '')
      .replace('reviewStatus: under-human-review\n', '');
    const chinese = ZH_ARTICLE.replace(
      '---\n',
      '---\norder: 01\nembed:\nreviewStatus:\n',
    );

    const manifest = compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': english,
      'course/01-article.zh.md': chinese,
    });

    const article = manifest.courses[0].articles[0];
    expect(article.title.zh).toBe('文章');
    expect(article.order).toBe(1);
    expect(article.embed).toBeUndefined();
    expect(article.reviewStatus).toBeUndefined();
  });

  it('rejects a Chinese sidecar whose embed differs from the English source', () => {
    const mismatched = ZH_ARTICLE.replace(
      '---\n',
      '---\nembed: official/other\n',
    );
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': mismatched,
    })).toThrow(/"embed" must be/);
  });

  it('rejects a Chinese sidecar whose reviewStatus differs from the English source', () => {
    const mismatched = ZH_ARTICLE.replace(
      '---\n',
      '---\nreviewStatus: approved\n',
    );
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': mismatched,
    })).toThrow(/"reviewStatus" must be/);
  });

  it('rejects a Chinese sidecar missing title or description', () => {
    const missingDescription = [
      '---',
      'title: 文章',
      '---',
      '',
      '## 章节',
      '',
      '中文正文。',
      '',
    ].join('\n');
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': missingDescription,
    })).toThrow(/missing required frontmatter field "description"/);
  });

  it('rejects an empty Chinese body', () => {
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': [
        '---',
        'title: 文章',
        'description: 描述',
        '---',
        '',
      ].join('\n'),
    })).toThrow(/Chinese body is empty/);
  });

  it('rejects mismatched quiz counts', () => {
    const twoQuizzes = [
      '---',
      'title: 文章',
      'description: 描述',
      '---',
      '',
      '## 章节',
      '',
      '中文正文。',
      '',
      '```quiz',
      'Q: 问题一？',
      '- 是 [correct]',
      '- 否',
      '> 因为。',
      '```',
      '',
      '```quiz',
      'Q: 问题二？',
      '- 是 [correct]',
      '- 否',
      '> 因为。',
      '```',
      '',
    ].join('\n');
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': twoQuizzes,
    })).toThrow(/expected 1 quiz block/);
  });

  it('rejects mismatched h2 heading counts', () => {
    const extraHeading = ZH_ARTICLE.replace(
      '中文正文。',
      '中文正文。\n\n## 另一个章节\n\n更多正文。',
    );
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': extraHeading,
    })).toThrow(/expected 1 <h2> heading/);
  });

  it('sanitizes Chinese article HTML like English content', () => {
    const unsafe = ZH_ARTICLE.replace(
      '中文正文。',
      '<script>alert(1)</script>\n\n中文正文。',
    );
    const manifest = compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': unsafe,
    });

    const zhHtml = manifest.courses[0].articles[0].html.zh ?? '';
    expect(zhHtml).not.toMatch(/<script\b/i);
    expect(zhHtml).not.toMatch(/\son\w+\s*=/i);
  });

  it('attributes malformed Chinese quiz errors to the sidecar path', () => {
    const malformed = ZH_ARTICLE.replace('- 是 [correct]\n- 否', '- 是\n- 否');
    expect(() => compile({
      'course/_meta.md': EN_META,
      'course/01-article.md': EN_ARTICLE,
      'course/01-article.zh.md': malformed,
    })).toThrow(/01-article\.zh\.md.*Quiz block needs at least one \[correct\] option/);
  });
});
