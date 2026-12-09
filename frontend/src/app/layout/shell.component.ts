import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="app-layout">
      <aside class="sidebar">
        <div class="sidebar-header">
          <span class="logo">🦷</span>
          <div>
            <strong>OdontoCare</strong>
            <small>Gestão Odontológica</small>
          </div>
        </div>

        <nav class="nav-links">
          <a routerLink="/dashboard" routerLinkActive="active">📊 Visão Geral</a>
          <a routerLink="/agenda" routerLinkActive="active">📅 Agenda</a>
          <a routerLink="/pacientes" routerLinkActive="active">👥 Pacientes & Prontuário</a>
          <a routerLink="/tratamentos" routerLinkActive="active">🩺 Tratamentos & Proced.</a>
          <a routerLink="/clinica-equipe" routerLinkActive="active">🏥 Clínicas & Dentistas</a>
          <a routerLink="/estoque" routerLinkActive="active">📦 Estoque & Alertas</a>
          <a *ngIf="auth.hasRole('ADMIN')" routerLink="/admin" routerLinkActive="active">🛡️ Auditoria & Usuários</a>
        </nav>

        <div class="sidebar-footer">
          <div class="user-info">
            <strong>{{ auth.user()?.nome }}</strong>
            <span class="badge badge-info">{{ auth.perfil() }}</span>
          </div>
          <button class="btn btn-secondary btn-sm" (click)="auth.logout()">Sair</button>
        </div>
      </aside>

      <main class="main-content">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .app-layout { display: flex; min-height: 100vh; }
    .sidebar {
      width: 250px;
      background: #0f172a;
      color: #f8fafc;
      display: flex;
      flex-direction: column;
      padding: 20px 14px;
      flex-shrink: 0;
    }
    .sidebar-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 8px 20px;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      .logo { font-size: 28px; }
      strong { display: block; font-size: 16px; }
      small { color: #94a3b8; font-size: 11px; }
    }
    .nav-links {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 18px;
      flex: 1;
      a {
        color: #cbd5e1;
        text-decoration: none;
        padding: 10px 12px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 500;
        transition: all 0.15s;
        &:hover { background: rgba(255,255,255,0.08); color: #fff; }
        &.active { background: var(--primary); color: #fff; font-weight: 600; }
      }
    }
    .sidebar-footer {
      border-top: 1px solid rgba(255,255,255,0.1);
      padding-top: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      .user-info {
        display: flex;
        flex-direction: column;
        gap: 4px;
        strong { font-size: 12px; }
      }
    }
    .main-content {
      flex: 1;
      padding: 24px 28px;
      overflow-y: auto;
      max-width: 100%;
    }
    @media (max-width: 768px) {
      .app-layout { flex-direction: column; }
      .sidebar { width: 100%; }
    }
  `]
})
export class ShellComponent {
  constructor(public auth: AuthService) {}
}
