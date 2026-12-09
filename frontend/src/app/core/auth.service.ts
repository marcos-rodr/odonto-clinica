import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';

export interface UserSession {
  token: string;
  id: number;
  nome: string;
  email: string;
  perfil: 'ADMIN' | 'DENTISTA' | 'RECEPCIONISTA' | string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly STORAGE_KEY = 'odonto_session';
  private sessionSignal = signal<UserSession | null>(this.loadSession());

  user = computed(() => this.sessionSignal());
  isAuthenticated = computed(() => !!this.sessionSignal()?.token);
  perfil = computed(() => this.sessionSignal()?.perfil ?? '');

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, senha: string) {
    return this.http.post<UserSession>('/api/auth/login', { email, senha }).pipe(
      tap(res => {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(res));
        this.sessionSignal.set(res);
      })
    );
  }

  logout() {
    this.http.post('/api/auth/logout', {}).subscribe({ error: () => {} });
    localStorage.removeItem(this.STORAGE_KEY);
    this.sessionSignal.set(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    return this.sessionSignal()?.token ?? null;
  }

  hasRole(...roles: string[]): boolean {
    return roles.includes(this.perfil());
  }

  private loadSession(): UserSession | null {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
