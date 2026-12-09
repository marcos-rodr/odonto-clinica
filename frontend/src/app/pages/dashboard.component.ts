import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="page-header">
      <h1>Visão Geral da Clínica</h1>
      <a routerLink="/agenda" class="btn btn-primary">+ Novo Agendamento</a>
    </div>

    <div class="stats-grid">
      <div class="card stat-card">
        <span class="stat-label">Pacientes Cadastrados</span>
        <strong class="stat-value">{{ totalPacientes }}</strong>
      </div>
      <div class="card stat-card">
        <span class="stat-label">Agendamentos Hoje</span>
        <strong class="stat-value">{{ agendamentosHoje.length }}</strong>
      </div>
      <div class="card stat-card">
        <span class="stat-label">Insumos em Estoque Baixo</span>
        <strong class="stat-value text-danger">{{ estoqueBaixo.length }}</strong>
      </div>
      <div class="card stat-card">
        <span class="stat-label">Lotes Próximos ao Vencimento</span>
        <strong class="stat-value text-warning">{{ lotesVencendo.length }}</strong>
      </div>
    </div>

    <div class="dash-grid">
      <div class="card">
        <h3>Agenda de Hoje</h3>
        <div *ngIf="agendamentosHoje.length === 0" class="empty">Nenhum agendamento para hoje.</div>
        <table *ngIf="agendamentosHoje.length > 0">
          <thead>
            <tr><th>Horário</th><th>Paciente</th><th>Dentista</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let a of agendamentosHoje">
              <td>{{ a.dataHoraInicio | date:'HH:mm' }} - {{ a.dataHoraFim | date:'HH:mm' }}</td>
              <td>{{ a.paciente?.nome }}</td>
              <td>{{ a.dentista?.nome }}</td>
              <td><span class="badge badge-info">{{ a.status }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card">
        <h3>Alertas de Estoque & Validade</h3>
        <div *ngIf="estoqueBaixo.length === 0 && lotesVencendo.length === 0" class="empty">
          Tudo em conformidade no estoque.
        </div>
        <div *ngFor="let item of estoqueBaixo" class="alert-item danger">
          <strong>Estoque Baixo:</strong> {{ item.nome }} ({{ item.quantidadeDisponivel }} / mín. {{ item.quantidadeMinima }} {{ item.unidadeMedida }})
        </div>
        <div *ngFor="let lote of lotesVencendo" class="alert-item warning">
          <strong>Vencimento Próximo:</strong> {{ lote.insumo?.nome }} — Lote #{{ lote.id }} vence em {{ lote.dataValidade | date:'dd/MM/yyyy' }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      margin-bottom: 20px;
    }
    .stat-card {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .stat-label { font-size: 12px; color: var(--muted); font-weight: 600; }
    .stat-value { font-size: 28px; font-weight: 700; color: var(--primary-dark); }
    .text-danger { color: var(--danger); }
    .text-warning { color: var(--warning); }
    .dash-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 20px; }
    h3 { margin-bottom: 14px; font-size: 16px; }
    .empty { color: var(--muted); font-size: 13px; padding: 12px 0; }
    .alert-item {
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 13px;
      margin-bottom: 8px;
      &.danger { background: var(--danger-bg); color: var(--danger); }
      &.warning { background: var(--warning-bg); color: var(--warning); }
    }
  `]
})
export class DashboardComponent implements OnInit {
  totalPacientes = 0;
  agendamentosHoje: any[] = [];
  estoqueBaixo: any[] = [];
  lotesVencendo: any[] = [];

  constructor(private api: ApiService) {}

  ngOnInit() {
    const hoje = new Date().toISOString().slice(0, 10);
    this.api.getPacientes().subscribe(list => this.totalPacientes = list.length);
    this.api.getAgendamentos(null, hoje).subscribe(list => this.agendamentosHoje = list);
    this.api.getEstoqueAgrupado().subscribe(list => this.estoqueBaixo = list.filter(i => i.estoqueBaixo));
    this.api.getLotesVencendo().subscribe(list => this.lotesVencendo = list);
  }
}
