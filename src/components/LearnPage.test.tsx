import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LearnPage } from './LearnPage';
import { useAppStore } from '../store/appStore';
import type { LearnManifest } from '../types/learn';

const en = <T,>(value: T) => ({ en: value });

/** Build a compiled quiz-block div, mirroring compile-learn.ts encoding. */
function quizBlock(
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string,
): string {
  const quiz = {
    question,
    options: options.map((text, index) => ({ text, correct: index === correctIndex })),
    explanation,
  };
  const encoded = JSON.stringify(quiz)
    .replace(/&/g, '&amp;')
    .replace(/'/g, '&#39;')
    .replace(/"/g, '&quot;');
  return `<div class="quiz-block" data-quiz="${encoded}"><p class="quiz-fallback">&#x2753; ${question}</p></div>`;
}

const manifestFixture: LearnManifest = {
  generatedAt: '2026-05-04T00:00:00.000Z',
  courses: [
    {
      slug: 'finance-path',
      title: en('Finance Path'),
      description: en('Finance learning path'),
      type: 'path',
      icon: '🏦',
      articles: [
        {
          slug: 'finance-overview',
          title: en('Finance Overview'),
          description: en('Start here'),
          order: 1,
          html: en('<p>Finance</p>'),
        },
      ],
    },
    {
      slug: 'ontology-fundamentals',
      title: en('Ontology Fundamentals'),
      description: en('Foundational concepts'),
      type: 'path',
      icon: '📘',
      articles: [
        {
          slug: 'what-is-ontology',
          title: en('What is an ontology?'),
          description: en('Basics'),
          order: 1,
          html: en('<p>Intro</p>'),
        },
      ],
    },
    {
      slug: 'healthcare-path',
      title: en('Healthcare Path'),
      description: en('Healthcare learning path'),
      type: 'path',
      icon: '🏥',
      articles: [
        {
          slug: 'healthcare-overview',
          title: en('Healthcare Overview'),
          description: en('Start here'),
          order: 1,
          html: en('<p>Healthcare</p>'),
        },
      ],
    },
  ],
};

const bilingualManifest: LearnManifest = {
  generatedAt: '2026-05-04T00:00:00.000Z',
  courses: [
    {
      slug: 'ontology-fundamentals',
      title: { en: 'Ontology Fundamentals', zh: '本体基础' },
      description: { en: 'Foundational concepts', zh: '基础概念' },
      type: 'path',
      icon: '📘',
      articles: [
        {
          slug: 'translated',
          title: { en: 'Translated article', zh: '已翻译文章' },
          description: { en: 'English description', zh: '中文描述' },
          order: 1,
          html: {
            en: '<h2>Section</h2><p>English body</p>',
            zh: '<h2>章节</h2><p>中文正文</p>'
              + quizBlock('中文问题？', ['是', '否'], 0, '因为。'),
          },
        },
        {
          slug: 'untranslated',
          title: { en: 'Untranslated article' },
          description: { en: 'English only' },
          order: 2,
          html: { en: '<h2>Section</h2><p>English body</p>' },
        },
      ],
    },
  ],
};

function mockManifest(manifest: LearnManifest) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    json: () => Promise.resolve(manifest),
  } as Response);
}

beforeEach(() => {
  useAppStore.getState().resetToDefault();
  act(() => useAppStore.getState().setLanguage('en'));
  window.location.hash = '';
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('LearnPage course ordering', () => {
  it('pins ontology fundamentals first while preserving order of other courses', async () => {
    mockManifest(manifestFixture);

    const { container } = render(<LearnPage route={{ page: 'learn' }} />);

    await waitFor(() => {
      expect(screen.getByText('Ontology Fundamentals')).toBeInTheDocument();
    });

    const titles = Array.from(container.querySelectorAll('.learn-card h2')).map((node) => node.textContent?.trim());
    expect(titles).toEqual(['Ontology Fundamentals', 'Finance Path', 'Healthcare Path']);
  });
});

describe('LearnPage language switching', () => {
  it('switches course metadata to Chinese from the learn page header', async () => {
    mockManifest(bilingualManifest);
    render(<LearnPage route={{ page: 'learn' }} />);

    await waitFor(() => {
      expect(screen.getByText('Ontology Fundamentals')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByRole('button', { name: '中文' }));

    expect(useAppStore.getState().language).toBe('zh');
    expect(screen.getByText('本体基础')).toBeInTheDocument();
    expect(screen.getByText('基础概念')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '中文' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('group', { name: '语言' })).toBeInTheDocument();
  });

  it('renders translated article content in Chinese', async () => {
    mockManifest(bilingualManifest);
    act(() => useAppStore.getState().setLanguage('zh'));
    const { container } = render(
      <LearnPage
        route={{
          page: 'learn',
          courseSlug: 'ontology-fundamentals',
          articleSlug: 'translated',
        }}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '已翻译文章' })).toBeInTheDocument();
    });

    expect(screen.getByText('中文正文')).toBeInTheDocument();
    expect(screen.getByText('章节')).toBeInTheDocument();
    expect(screen.getByText('中文问题？')).toBeInTheDocument();
    expect(screen.queryByText('英文原文')).not.toBeInTheDocument();
    expect(container.querySelector('.learn-article-content')).not.toHaveAttribute('lang');

    await userEvent.click(screen.getByRole('button', { name: /是/ }));
    expect(screen.getByText('正确！')).toBeInTheDocument();
  });

  it('shows the English fallback badge and marks the article language', async () => {
    mockManifest(bilingualManifest);
    act(() => useAppStore.getState().setLanguage('zh'));
    const { container } = render(
      <LearnPage
        route={{
          page: 'learn',
          courseSlug: 'ontology-fundamentals',
          articleSlug: 'untranslated',
        }}
      />,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Untranslated article' })).toBeInTheDocument();
    });

    expect(screen.getByText('英文原文')).toBeInTheDocument();
    expect(container.querySelector('.learn-article-content')).toHaveAttribute('lang', 'en');
  });
});

describe('LearnPage presentation localization', () => {
  it('clamps the slide index when switching to a translation with fewer slides', async () => {
    const manifest: LearnManifest = {
      generatedAt: '2026-05-04T00:00:00.000Z',
      courses: [
        {
          slug: 'ontology-fundamentals',
          title: en('Ontology Fundamentals'),
          description: en('Foundational concepts'),
          type: 'path',
          icon: '📘',
          articles: [
            {
              slug: 'translated',
              title: { en: 'Translated article', zh: '已翻译文章' },
              description: en('English description'),
              order: 1,
              html: {
                en: '<h2>One</h2><p>A</p><h2>Two</h2><p>B</p><h2>Three</h2><p>C</p>',
                zh: '<h2>一</h2><p>甲</p>',
              },
            },
          ],
        },
      ],
    };
    mockManifest(manifest);
    window.location.hash = '#/learn/ontology-fundamentals/translated?slide=4';

    render(
      <LearnPage
        route={{
          page: 'learn',
          courseSlug: 'ontology-fundamentals',
          articleSlug: 'translated',
        }}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('4 / 4')).toBeInTheDocument();
    });

    act(() => useAppStore.getState().setLanguage('zh'));

    await waitFor(() => {
      expect(screen.getByText('2 / 2')).toBeInTheDocument();
    });
  });
});

describe('LearnPage embed safety', () => {
  it('rejects encoded catalogue IDs before they reach an HTML sink', async () => {
    const maliciousManifest: LearnManifest = {
      generatedAt: '2026-05-04T00:00:00.000Z',
      courses: [
        {
          slug: 'security-course',
          title: en('Security Course'),
          description: en('Security regression coverage'),
          type: 'path',
          icon: '🔒',
          articles: [
            {
              slug: 'unsafe-embed',
              title: en('Unsafe Embed'),
              description: en('Encoded attribute payload'),
              order: 1,
              html: en('<ontology-embed id="&quot;><img src=x onerror=alert(document.domain)>"></ontology-embed>'),
            },
          ],
        },
      ],
    };

    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(maliciousManifest),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ generatedAt: '', count: 0, entries: [] }),
      } as Response);

    const { container } = render(
      <LearnPage
        route={{
          page: 'learn',
          courseSlug: 'security-course',
          articleSlug: 'unsafe-embed',
        }}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Invalid ontology reference')).toBeInTheDocument();
    });

    expect(container.querySelector('img')).toBeNull();
    expect(container.innerHTML).not.toContain('onerror');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
