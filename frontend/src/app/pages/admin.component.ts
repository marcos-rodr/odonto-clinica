import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h1>Auditoria, Usuários & Backup</h1>
      <div style="display:flex; gap:8px;">
        <button class="btn" [class.btn-primary]="tab==='historico'" [class.btn-secondary]="tab!=='historico'" (click)="tab='historico'">Histórico de Alterações</button>
        <button class="btn" [class.btn-primary]="tab==='usuarios'" [class.btn-secondary]="tab!=='usuarios'" (click)="tab='usuarios'">Usuários & Perfis</button>
        <button class="btn btn-secondary" (click)="gerarBackup()">💾 Gerar Backup Agora</button>
      </div>
    </div>

    <div *ngIf="msg" class="alert-success">{{ msg }}</div>

    <!-- HISTÓRICO (Somente Leitura) -->
    <div *ngIf="tab === 'historico'" class="card table-wrap">
      <p style="font-size:12px; color:var(--muted); margin-bottom:12px;">
        Registros preservados para auditoria (RF-56 / RNF-09) — não podem ser alterados ou excluídos.
      </p>
      <table>
        <thead><tr><th>Data/Hora</th><th>Usuário</th><th>Tabela</th><th>Reg. ID</th><th>Ação</th><th>Descrição</th></tr></thead>
        <tbody>
          <tr *ngFor="let h of historico">
            <td>{{ h.dataHora | date:'dd/MM/yyyy HH:mm:ss' }}</td>
            <td>{{ h.usuario?.nome || 'Sistema' }}</td>
            <td><code>{{ h.tabelaAfetada }}</code></td>
            <td>#{{ h.registroId }}</td>
            <td>
              <span class="badge"
                [class.badge-success]="h.tipoAcao === 'INSERT'"
                [class.badge-info]="h.tipoAcao === 'UPDATE'"
                [class.badge-danger]="h.tipoAcao === 'DELETE'">
                {{ h.tipoAcao }}
              </span>
            </td>
            <td>{{ h.descricao }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- USUÁRIOS -->
    <div *ngIf="tab === 'usuarios'" class="card">
      <div class="form-grid" style="margin-bottom:16px;">
        <div class="form-group"><label>Nome *</label><input [(ngModel)]="novoUser.nome"></div>
        <div class="form-group"><label>E-mail *</label><input type="email" [(ngModel)]="novoUser.email"></div>
        <div class="form-group"><label>Senha *</label><input type="password" [(ngModel)]="novoUser.senha"></div>
        <div class="form-group">
          <label>Perfil *</label>
          <select [(ngModel)]="novoUser.perfilId">
            <option *ngFor="let p of perfis" [ngValue]="p.id">{{ p.nome }}</option>
          </select>
        </div>
        <div class="form-group" style="justify-content:flex-end;"><button class="btn btn-primary" (click)="criarUsuario()">+ Criar Usuário</button></div>
      </div>

      <table>
        <thead><tr><th>ID</th><th>Nome</th><th>E-mail</th><th>Perfil</th><th>Status</th><th>Ação</th></tr></thead>
        <tbody>
          <tr *ngFor="let u of usuarios">
            <td>#{{ u.id }}</td>
            <td><strong>{{ u.nome }}</strong></td>
            <td>{{ u.email }}</td>
            <td><span class="badge badge-info">{{ u.perfil?.nome }}</span></td>
            <td><span class="badge" [class.badge-success]="u.ativo" [class.badge-danger]="!u.ativo">{{ u.ativo ? 'Ativo' : 'Inativo' }}</span></td>
            <td><button class="btn btn-secondary btn-sm" (click)="toggleUser(u.id)">{{ u.ativo ? 'Desativar' : 'Ativar' }}</button></td>
          </tr>
        </tbody>
      </table>
    </div>
  `
})
export class AdminComponent implements OnInit {
  tab: 'historico' | 'usuarios' = 'historico';
  historico: any[] = [];
  usuarios: any[] = [];
  perfis: any[] = [];
  msg = '';
  novoUser: any = { nome: '', email: '', senha: '', perfilId: null, ativo: true };

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.api.getHistorico().subscribe(r => this.historico = r);
    this.api.getUsuarios().subscribe(r => this.usuarios = r);
    this.api.getPerfis().subscribe(r => {
      this.perfis = r;
      if (!this.novoUser.perfilId && r.length > 0) this.novoUser.perfilId = r[0].id;
    });
  }

  criarUsuario() {
    this.api.createUsuario(this.novoUser).subscribe(() => {
      this.novoUser = { nome: '', email: '', senha: '', perfilId: this.perfis[0]?.id ?? null, ativo: true };
      this.carregar();
    });
  }

  toggleUser(id: number) {
    this.api.toggleUsuario(id).subscribe(() => this.carregar());
  }

  gerarBackup() {
    this.api.gerarBackup().subscribe(res => {
      this.msg = `${res.message}: ${res.arquivo}`;
    });
  }
}
