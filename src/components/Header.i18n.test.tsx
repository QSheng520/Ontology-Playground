import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppStore } from '../store/appStore';
import { Header } from './Header';

const callbacks = {
  onAboutClick: vi.fn(),
  onHelpClick: vi.fn(),
  onDataSourcesClick: vi.fn(),
  onImportExportClick: vi.fn(),
  onGalleryClick: vi.fn(),
  onDesignerClick: vi.fn(),
  onLearnClick: vi.fn(),
  onSummaryClick: vi.fn(),
};

describe('Header language switch', () => {
  beforeEach(() => {
    useAppStore.getState().resetToDefault();
    act(() => useAppStore.getState().setLanguage('en'));
    window.location.hash = '';
  });

  it('renders the EN/中文 toggle with EN active by default', () => {
    render(<Header {...callbacks} />);

    expect(screen.getByRole('group', { name: 'Language' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: '中文' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'About' })).toBeInTheDocument();
  });

  it('switches the UI to Chinese immediately and persists the choice', async () => {
    render(<Header {...callbacks} />);

    await userEvent.click(screen.getByRole('button', { name: '中文' }));

    expect(useAppStore.getState().language).toBe('zh');
    expect(window.localStorage.getItem('language')).toBe('zh');
    expect(document.documentElement.lang).toBe('zh-CN');
    expect(screen.getByRole('group', { name: '语言' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '关于' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '中文' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('switches back to English', async () => {
    render(<Header {...callbacks} />);
    await userEvent.click(screen.getByRole('button', { name: '中文' }));

    await userEvent.click(screen.getByRole('button', { name: 'EN' }));

    expect(useAppStore.getState().language).toBe('en');
    expect(window.localStorage.getItem('language')).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByRole('button', { name: 'About' })).toBeInTheDocument();
  });
});
