import { beforeEach, describe, expect, it, vi } from 'vitest';

async function loadAppStore() {
  vi.resetModules();
  return import('./appStore');
}

describe('app store language', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = '';
  });

  it('defaults to English when nothing is stored', async () => {
    const { useAppStore } = await loadAppStore();

    expect(useAppStore.getState().language).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('restores Chinese from localStorage on load', async () => {
    window.localStorage.setItem('language', 'zh');

    const { useAppStore } = await loadAppStore();

    expect(useAppStore.getState().language).toBe('zh');
    expect(document.documentElement.lang).toBe('zh-CN');
  });

  it('falls back to English for an unsupported stored value', async () => {
    window.localStorage.setItem('language', 'fr');

    const { useAppStore } = await loadAppStore();

    expect(useAppStore.getState().language).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('persists setLanguage and syncs <html lang>', async () => {
    const { useAppStore } = await loadAppStore();

    useAppStore.getState().setLanguage('zh');

    expect(useAppStore.getState().language).toBe('zh');
    expect(window.localStorage.getItem('language')).toBe('zh');
    expect(document.documentElement.lang).toBe('zh-CN');

    useAppStore.getState().setLanguage('en');

    expect(useAppStore.getState().language).toBe('en');
    expect(window.localStorage.getItem('language')).toBe('en');
    expect(document.documentElement.lang).toBe('en');
  });

  it('still switches in memory when persistence throws', async () => {
    const { useAppStore } = await loadAppStore();
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota exceeded');
      });
    try {
      useAppStore.getState().setLanguage('zh');
    } finally {
      setItem.mockRestore();
    }

    expect(useAppStore.getState().language).toBe('zh');
    expect(document.documentElement.lang).toBe('zh-CN');
  });
});
