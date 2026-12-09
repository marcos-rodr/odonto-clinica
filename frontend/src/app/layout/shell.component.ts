import { Component, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ThemeService } from '../core/theme.service';
import { IconComponent, IconName } from '../shared/icon.component';

interface NavLink { rota: string; rotulo: string; icone: IconName; somenteAdmin?: boolean; }

const PERFIS: Record<string, string> = { ADMIN: 'Administrador', DENTISTA: 'Dentista', RECEPCIONISTA: 'Recepção' };

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <div class="app-layout">
      <aside class="sidebar">
        <a routerLink="/dashboard" class="wordmark" aria-label="OdontoCare — Visão geral">
          <strong>OdontoCare</strong>
          <small>Gestão odontológica</small>
        </a>

        <nav class="nav-links" aria-label="Navegação principal">
          <ng-container *ngFor="let l of links">
            <a *ngIf="!l.somenteAdmin || auth.hasRole('ADMIN')" [routerLink]="l.rota" routerLinkActive="active"
               #rla="routerLinkActive" [attr.aria-current]="rla.isActive ? 'page' : null">
              <app-icon [name]="l.icone" [size]="18" />
              <span>{{ l.rotulo }}</span>
            </a>
          </ng-container>
        </nav>

        <div class="sidebar-footer">
          <div class="user">
            <span class="avatar" aria-hidden="true">{{ iniciais() }}</span>
            <div class="user-info">
              <strong>{{ auth.user()?.nome }}</strong>
              <span>{{ perfilLegivel() }}</span>
            </div>
          </div>
          <div class="footer-actions">
            <button class="btn-icon" type="button" (click)="tema.alternar()"
              [attr.aria-label]="tema.tema() === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'"
              [title]="tema.tema() === 'dark' ? 'Tema claro' : 'Tema escuro'">
              <app-icon [name]="tema.tema() === 'dark' ? 'sun' : 'moon'" [size]="18" />
            </button>
            <button class="btn-icon" type="button" (click)="auth.logout()" aria-label="Sair" title="Sair">
              <app-icon name="log-out" [size]="18" />
            </button>
          </div>
        </div>
      </aside>

      <main class="main-content">
        <div class="main-inner">
          <router-outlet></router-outlet>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .app-layout { display: flex; min-height: 100vh; }

    .sidebar {
      position: sticky; top: 0; height: 100vh;
      display: flex; flex-direction: column; flex-shrink: 0;
      width: 248px; padding: 22px 14px 16px;
      background: var(--sidebar-bg); color: var(--sidebar-text);
    }

    .wordmark {
      display: flex; flex-direction: column; gap: 1px;
      padding: 0 10px 20px; color: inherit; text-decoration: none;
      box-shadow: inset 0 -1px 0 var(--sidebar-line);
    }
    .wordmark strong { font-family: var(--font-display); font-size: 21px; font-weight: 600; letter-spacing: -0.02em; color: #fff; }
    .wordmark small { font-size: 11.5px; color: var(--sidebar-muted); }

    .nav-links { display: flex; flex-direction: column; gap: 2px; flex: 1; margin-top: 16px; }
    .nav-links a {
      display: flex; align-items: center; gap: 10px;
      min-height: 40px; padding: 8px 10px; border-radius: 8px;
      color: var(--sidebar-text); text-decoration: none; font-size: 13.5px; font-weight: 500;
      transition: background-color .15s ease, color .15s ease;
    }
    .nav-links a app-icon { opacity: .75; transition: opacity .15s ease; }
    .nav-links a:hover { background: var(--sidebar-hover); color: #fff; }
    .nav-links a:hover app-icon { opacity: 1; }
    .nav-links a.active { background: var(--primary); color: var(--on-primary); font-weight: 600; }
    .nav-links a.active app-icon { opacity: 1; }
    .nav-links a:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }

    .sidebar-footer {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 14px 4px 0; box-shadow: inset 0 1px 0 var(--sidebar-line);
    }
    .user { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .avatar {
      display: grid; place-items: center; flex-shrink: 0;
      width: 34px; height: 34px; border-radius: 999px;
      background: var(--primary-soft); color: var(--primary-dark);
      font-size: 12px; font-weight: 700; letter-spacing: .02em;
    }
    .user-info { display: flex; flex-direction: column; min-width: 0; }
    .user-info strong { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 12.5px; line-height: 1.3; color: #fff; }
    .user-info span { font-size: 11.5px; color: var(--sidebar-muted); }
    .footer-actions { display: flex; gap: 2px; }
    .footer-actions .btn-icon { color: var(--sidebar-muted); }
    .footer-actions .btn-icon:hover { background: var(--sidebar-hover); color: #fff; }

    .main-content { flex: 1; min-width: 0; padding: 28px 32px 40px; }
    .main-inner { max-width: 1360px; margin: 0 auto; }

    @media (max-width: 860px) {
      .app-layout { flex-direction: column; }
      .sidebar { position: sticky; z-index: 50; width: 100%; height: auto; padding: 12px 12px 8px; }
      .wordmark { padding: 0 4px 10px; flex-direction: row; align-items: baseline; gap: 8px; box-shadow: none; }
      .wordmark strong { font-size: 18px; }
      .nav-links { flex-direction: row; overflow-x: auto; margin-top: 0; padding-bottom: 4px; }
      .nav-links a { white-space: nowrap; }
      .sidebar-footer { position: absolute; top: 8px; right: 12px; padding: 0; box-shadow: none; }
      .user { display: none; }
      .main-content { padding: 20px 16px 32px; }
    }
  `]
})
export class ShellComponent {
  readonly links: NavLink[] = [
    { rota: '/dashboard', rotulo: 'Visão geral', icone: 'layout-dashboard' },
    { rota: '/agenda', rotulo: 'Agenda', icone: 'calendar-days' },
    { rota: '/pacientes', rotulo: 'Pacientes e prontuários', icone: 'users' },
    { rota: '/tratamentos', rotulo: 'Tratamentos', icone: 'stethoscope' },
    { rota: '/clinica-equipe', rotulo: 'Clínicas e dentistas', icone: 'building-2' },
    { rota: '/estoque', rotulo: 'Estoque e alertas', icone: 'package' },
    { rota: '/admin', rotulo: 'Auditoria e usuários', icone: 'shield-check', somenteAdmin: true }
  ];

  readonly iniciais = computed(() => {
    const partes = (this.auth.user()?.nome ?? '').replace(/^(Dra?\.?)\s+/i, '').trim().split(/\s+/);
    return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
  });

  readonly perfilLegivel = computed(() => PERFIS[this.auth.perfil()] ?? this.auth.perfil());

  constructor(public auth: AuthService, public tema: ThemeService) {}
}
