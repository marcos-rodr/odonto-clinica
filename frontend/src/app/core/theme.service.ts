import { Injectable, effect, signal } from '@angular/core';

export type Tema = 'light' | 'dark';

const STORAGE_KEY = 'odonto_tema';

/**
 * Light/dark theme. The initial value is applied before Angular boots by the inline
 * script in index.html (avoids a flash of the wrong theme); this service keeps
 * <html data-theme> and localStorage in sync when the user toggles it.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly tema = signal<Tema>(temaInicial());

  constructor() {
    effect(() => {
      const tema = this.tema();
      document.documentElement.dataset['theme'] = tema;
      try { localStorage.setItem(STORAGE_KEY, tema); } catch { /* private mode: keep in memory only */ }
    });
  }

  alternar() {
    this.tema.update(t => (t === 'dark' ? 'light' : 'dark'));
  }
}

function temaInicial(): Tema {
  const atual = document.documentElement.dataset['theme'];
  if (atual === 'light' || atual === 'dark') return atual;
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (salvo === 'light' || salvo === 'dark') return salvo;
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
