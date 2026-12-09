import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-page">
      <div class="login-card card">
        <div class="brand">
          <div class="logo">🦷</div>
          <h1>OdontoCare</h1>
          <p>Sistema de Gestão para Clínica Odontológica</p>
        </div>

        <div *ngIf="error" class="alert-error">{{ error }}</div>

        <form (ngSubmit)="entrar()">
          <div class="form-group">
            <label>E-mail</label>
            <input type="email" [(ngModel)]="email" name="email" required placeholder="seu@email.com">
          </div>
          <div class="form-group">
            <label>Senha</label>
            <input type="password" [(ngModel)]="senha" name="senha" required placeholder="••••••">
          </div>
          <button type="submit" class="btn btn-primary full-btn" [disabled]="loading">
            {{ loading ? 'Entrando...' : 'Entrar no Sistema' }}
          </button>
        </form>

        <div class="demo-box">
          <span>Acesso rápido (demonstração):</span>
          <div class="demo-btns">
            <button type="button" class="btn btn-secondary btn-sm" (click)="fill('admin@clinica.com')">Admin</button>
            <button type="button" class="btn btn-secondary btn-sm" (click)="fill('mariana@clinica.com')">Dentista</button>
            <button type="button" class="btn btn-secondary btn-sm" (click)="fill('recepcao@clinica.com')">Recepção</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #0f766e 0%, #0d9488 50%, #14b8a6 100%);
      padding: 16px;
    }
    .login-card { width: 100%; max-width: 400px; padding: 32px; }
    .brand { text-align: center; margin-bottom: 24px; }
    .logo { font-size: 40px; margin-bottom: 6px; }
    h1 { font-size: 24px; color: var(--text); }
    p { color: var(--muted); font-size: 13px; }
    .full-btn { width: 100%; justify-content: center; padding: 11px; margin-top: 8px; }
    .demo-box { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--border); text-align: center; font-size: 12px; color: var(--muted); }
    .demo-btns { display: flex; gap: 8px; justify-content: center; margin-top: 8px; }
  `]
})
export class LoginComponent {
  email = '';
  senha = '';
  error = '';
  loading = false;

  constructor(private auth: AuthService, private router: Router) {}

  fill(email: string) {
    this.email = email;
    this.senha = '123456';
  }

  entrar() {
    this.error = '';
    this.loading = true;
    this.auth.login(this.email, this.senha).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: err => {
        this.error = err.error?.message || 'Credenciais inválidas';
        this.loading = false;
      }
    });
  }
}
