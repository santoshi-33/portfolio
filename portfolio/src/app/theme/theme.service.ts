import { Injectable, signal } from '@angular/core';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'portfolio_theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly _theme = signal<Theme>('dark');

  theme() {
    return this._theme();
  }

  init() {
    const saved = (localStorage.getItem(STORAGE_KEY) as Theme | null) ?? null;
    const prefersLight = window.matchMedia?.('(prefers-color-scheme: light)')?.matches ?? false;
    const initial: Theme = saved ?? (prefersLight ? 'light' : 'dark');
    this.set(initial);
  }

  toggle() {
    this.set(this._theme() === 'dark' ? 'light' : 'dark');
  }

  private set(t: Theme) {
    this._theme.set(t);
    document.documentElement.dataset['theme'] = t;
    localStorage.setItem(STORAGE_KEY, t);
  }
}

