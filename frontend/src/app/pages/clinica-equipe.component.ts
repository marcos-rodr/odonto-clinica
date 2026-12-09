import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-clinica-equipe',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h1>Clínicas, Dentistas & Especialidades</h1>
      <div style="display:flex; gap:8px;">
        <button class="btn" [class.btn-primary]="tab==='dentistas'" [class.btn-secondary]="tab!=='dentistas'" (click)="tab='dentistas'">Dentistas</button>
        <button class="btn" [class.btn-primary]="tab==='especialidades'" [class.btn-secondary]="tab!=='especialidades'" (click)="tab='especialidades'">Especialidades</button>
        <button class="btn" [class.btn-primary]="tab==='clinicas'" [class.btn-secondary]="tab!=='clinicas'" (click)="tab='clinicas'">Clínicas</button>
      </div>
    </div>

    <div *ngIf="error" class="alert-error">{{ error }}</div>

    <!-- DENTISTAS -->
    <div *ngIf="tab === 'dentistas'" class="card">
      <div class="form-grid" style="margin-bottom:14px;">
        <div class="form-group"><label>Nome *</label><input [(ngModel)]="novoDentista.nome"></div>
        <div class="form-group"><label>CRO *</label><input [(ngModel)]="novoDentista.cro" placeholder="CRO-MA-0000"></div>
        <div class="form-group"><label>CPF *</label><input [(ngModel)]="novoDentista.cpf" placeholder="000.000.000-00"></div>
        <div class="form-group"><label>Telefone</label><input [(ngModel)]="novoDentista.telefone"></div>
        <div class="form-group">
          <label>Especialidade *</label>
          <select [(ngModel)]="novoDentista.especialidadeId">
            <option *ngFor="let e of especialidades" [ngValue]="e.id">{{ e.nome }}</option>
          </select>
        </div>
        <div class="form-group" style="justify-content:flex-end;">
          <button class="btn btn-primary" (click)="criarDentista()">+ Cadastrar Dentista</button>
        </div>
      </div>
      <table>
        <thead><tr><th>Nome</th><th>CRO</th><th>CPF</th><th>Telefone</th><th>Especialidade</th></tr></thead>
        <tbody>
          <tr *ngFor="let d of dentistas">
            <td><strong>{{ d.nome }}</strong></td>
            <td>{{ d.cro }}</td>
            <td>{{ d.cpf }}</td>
            <td>{{ d.telefone || '-' }}</td>
            <td><span class="badge badge-info">{{ d.especialidade?.nome }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- ESPECIALIDADES -->
    <div *ngIf="tab === 'especialidades'" class="card">
      <div *ngIf="auth.hasRole('ADMIN')" class="form-grid" style="margin-bottom:14px;">
        <div class="form-group"><label>Nova Especialidade</label><input [(ngModel)]="novaEsp.nome"></div>
        <div class="form-group" style="justify-content:flex-end;"><button class="btn btn-primary" (click)="criarEspecialidade()">Adicionar</button></div>
      </div>
      <table>
        <thead><tr><th>ID</th><th>Nome</th></tr></thead>
        <tbody>
          <tr *ngFor="let e of especialidades"><td>#{{ e.id }}</td><td><strong>{{ e.nome }}</strong></td></tr>
        </tbody>
      </table>
    </div>

    <!-- CLÍNICAS -->
    <div *ngIf="tab === 'clinicas'" class="card">
      <div *ngIf="auth.hasRole('ADMIN')" class="form-grid" style="margin-bottom:14px;">
        <div class="form-group"><label>Nome da Clínica</label><input [(ngModel)]="novaClinica.nome"></div>
        <div class="form-group"><label>Endereço</label><input [(ngModel)]="novaClinica.endereco"></div>
        <div class="form-group"><label>Abertura</label><input type="time" [(ngModel)]="novaClinica.horarioAbertura"></div>
        <div class="form-group"><label>Fechamento</label><input type="time" [(ngModel)]="novaClinica.horarioFechamento"></div>
        <div class="form-group" style="justify-content:flex-end;"><button class="btn btn-primary" (click)="criarClinica()">Adicionar Clínica</button></div>
      </div>
      <table>
        <thead><tr><th>ID</th><th>Nome</th><th>Endereço</th><th>Horário de Funcionamento</th></tr></thead>
        <tbody>
          <tr *ngFor="let c of clinicas">
            <td>#{{ c.id }}</td>
            <td><strong>{{ c.nome }}</strong></td>
            <td>{{ c.endereco }}</td>
            <td>{{ c.horarioAbertura }} às {{ c.horarioFechamento }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `
})
export class ClinicaEquipeComponent implements OnInit {
  tab: 'dentistas' | 'especialidades' | 'clinicas' = 'dentistas';
  dentistas: any[] = [];
  especialidades: any[] = [];
  clinicas: any[] = [];
  error = '';

  novoDentista: any = { nome: '', cro: '', cpf: '', telefone: '', especialidadeId: null };
  novaEsp = { nome: '' };
  novaClinica = { nome: '', endereco: '', horarioAbertura: '07:00', horarioFechamento: '20:00' };

  constructor(private api: ApiService, public auth: AuthService) {}

  ngOnInit() { this.carregar(); }

  carregar() {
    this.api.getDentistas().subscribe(r => this.dentistas = r);
    this.api.getEspecialidades().subscribe(r => {
      this.especialidades = r;
      if (!this.novoDentista.especialidadeId && r.length > 0) this.novoDentista.especialidadeId = r[0].id;
    });
    this.api.getClinicas().subscribe(r => this.clinicas = r);
  }

  criarDentista() {
    this.error = '';
    this.api.createDentista(this.novoDentista).subscribe({
      next: () => { this.novoDentista = { nome: '', cro: '', cpf: '', telefone: '', especialidadeId: this.especialidades[0]?.id ?? null }; this.carregar(); },
      error: err => this.error = err.error?.message || 'Erro ao cadastrar dentista'
    });
  }

  criarEspecialidade() {
    this.error = '';
    this.api.createEspecialidade(this.novaEsp).subscribe({
      next: () => { this.novaEsp = { nome: '' }; this.carregar(); },
      error: err => this.error = err.error?.message || 'Erro ao cadastrar especialidade'
    });
  }

  criarClinica() {
    this.error = '';
    this.api.createClinica(this.novaClinica).subscribe({
      next: () => { this.novaClinica = { nome: '', endereco: '', horarioAbertura: '07:00', horarioFechamento: '20:00' }; this.carregar(); },
      error: err => this.error = err.error?.message || 'Erro ao cadastrar clínica'
    });
  }
}
