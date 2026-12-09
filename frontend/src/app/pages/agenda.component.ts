import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h1>Agenda de Atendimentos</h1>
      <button class="btn btn-primary" (click)="abrirModal()">+ Novo Agendamento</button>
    </div>

    <div class="card" style="margin-bottom: 16px;">
      <div class="form-grid">
        <div class="form-group">
          <label>Clínica</label>
          <select [(ngModel)]="filtroClinicaId" (change)="carregar()">
            <option [ngValue]="null">Todas as Clínicas</option>
            <option *ngFor="let c of clinicas" [ngValue]="c.id">{{ c.nome }}</option>
          </select>
        </div>
        <div class="form-group">
          <label>Data</label>
          <input type="date" [(ngModel)]="filtroData" (change)="carregar()">
        </div>
        <div class="form-group" style="justify-content: flex-end;">
          <button class="btn btn-secondary" (click)="limparFiltros()">Limpar Filtros</button>
        </div>
      </div>
    </div>

    <div class="card table-wrap">
      <table>
        <thead>
          <tr>
            <th>Início</th>
            <th>Término</th>
            <th>Clínica</th>
            <th>Paciente</th>
            <th>Dentista</th>
            <th>Tratamento</th>
            <th>Status</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let a of agendamentos">
            <td>{{ a.dataHoraInicio | date:'dd/MM/yyyy HH:mm' }}</td>
            <td>{{ a.dataHoraFim | date:'HH:mm' }}</td>
            <td>{{ a.clinica?.nome }}</td>
            <td><strong>{{ a.paciente?.nome }}</strong></td>
            <td>{{ a.dentista?.nome }}</td>
            <td>#{{ a.tratamento?.id }} {{ a.tratamento?.descricao }}</td>
            <td>
              <span class="badge"
                [class.badge-info]="a.status === 'AGENDADO'"
                [class.badge-success]="a.status === 'REALIZADO'"
                [class.badge-danger]="a.status === 'CANCELADO'">
                {{ a.status }}
              </span>
            </td>
            <td style="display:flex; gap:6px;">
              <button *ngIf="a.status === 'AGENDADO'" class="btn btn-primary btn-sm" (click)="realizar(a.id)">Realizar</button>
              <button *ngIf="a.status === 'AGENDADO'" class="btn btn-danger btn-sm" (click)="cancelar(a.id)">Cancelar</button>
            </td>
          </tr>
          <tr *ngIf="agendamentos.length === 0">
            <td colspan="8" style="text-align:center; color: var(--muted);">Nenhum agendamento encontrado.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div *ngIf="showModal" class="modal-backdrop">
      <div class="modal-content">
        <h2>Novo Agendamento</h2>
        <div *ngIf="error" class="alert-error">{{ error }}</div>

        <div class="form-grid">
          <div class="form-group">
            <label>Paciente *</label>
            <select [(ngModel)]="form.pacienteId" (change)="carregarTratamentosPaciente()">
              <option [ngValue]="null">Selecione...</option>
              <option *ngFor="let p of pacientes" [ngValue]="p.id">{{ p.nome }} ({{ p.cpf }})</option>
            </select>
          </div>
          <div class="form-group">
            <label>Tratamento *</label>
            <select [(ngModel)]="form.tratamentoId">
              <option [ngValue]="null">Selecione...</option>
              <option *ngFor="let t of tratamentosPaciente" [ngValue]="t.id">
                #{{ t.id }} - {{ t.descricao || 'Tratamento' }} ({{ t.duracaoMinutos }} min)
              </option>
            </select>
          </div>
          <div class="form-group">
            <label>Clínica (07h às 20h) *</label>
            <select [(ngModel)]="form.clinicaId">
              <option *ngFor="let c of clinicas" [ngValue]="c.id">{{ c.nome }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>Dentista *</label>
            <select [(ngModel)]="form.dentistaId">
              <option *ngFor="let d of dentistas" [ngValue]="d.id">{{ d.nome }} ({{ d.especialidade?.nome }})</option>
            </select>
          </div>
          <div class="form-group">
            <label>Data e Hora de Início *</label>
            <input type="datetime-local" [(ngModel)]="form.dataHoraInicio">
          </div>
        </div>

        <label style="display:flex; align-items:center; gap:8px; font-size:13px; margin-top:8px;">
          <input type="checkbox" [(ngModel)]="form.permitirConflitoRecursoDiferente">
          Permitir horário simultâneo (cadeira/sala odontológica diferente disponível)
        </label>

        <div class="modal-actions">
          <button class="btn btn-secondary" (click)="showModal = false">Cancelar</button>
          <button class="btn btn-primary" (click)="salvar()">Confirmar Agendamento</button>
        </div>
      </div>
    </div>
  `
})
export class AgendaComponent implements OnInit {
  agendamentos: any[] = [];
  clinicas: any[] = [];
  dentistas: any[] = [];
  pacientes: any[] = [];
  tratamentosPaciente: any[] = [];

  filtroClinicaId: number | null = null;
  filtroData = '';
  showModal = false;
  error = '';
  form: any = {};

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getClinicas().subscribe(res => this.clinicas = res);
    this.api.getDentistas().subscribe(res => this.dentistas = res);
    this.api.getPacientes().subscribe(res => this.pacientes = res);
    this.carregar();
  }

  carregar() {
    this.api.getAgendamentos(this.filtroClinicaId, this.filtroData || undefined)
      .subscribe(res => this.agendamentos = res);
  }

  limparFiltros() {
    this.filtroClinicaId = null;
    this.filtroData = '';
    this.carregar();
  }

  abrirModal() {
    this.error = '';
    this.form = {
      clinicaId: this.clinicas[0]?.id ?? null,
      dentistaId: this.dentistas[0]?.id ?? null,
      pacienteId: null,
      tratamentoId: null,
      dataHoraInicio: '',
      permitirConflitoRecursoDiferente: false
    };
    this.tratamentosPaciente = [];
    this.showModal = true;
  }

  carregarTratamentosPaciente() {
    if (!this.form.pacienteId) {
      this.tratamentosPaciente = [];
      return;
    }
    this.api.getTratamentos(this.form.pacienteId).subscribe(res => {
      this.tratamentosPaciente = res;
      this.form.tratamentoId = res[0]?.id ?? null;
    });
  }

  salvar() {
    this.error = '';
    this.api.createAgendamento(this.form).subscribe({
      next: () => { this.showModal = false; this.carregar(); },
      error: err => this.error = err.error?.message || 'Erro ao agendar atendimento'
    });
  }

  cancelar(id: number) {
    this.api.cancelarAgendamento(id).subscribe(() => this.carregar());
  }

  realizar(id: number) {
    this.api.realizarAgendamento(id).subscribe(() => this.carregar());
  }
}
