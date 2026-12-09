import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-tratamentos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h1>Tratamentos, Procedimentos & Medicamentos</h1>
      <div style="display:flex; gap:8px;">
        <button class="btn" [class.btn-primary]="tab==='tratamentos'" [class.btn-secondary]="tab!=='tratamentos'" (click)="tab='tratamentos'">Tratamentos</button>
        <button class="btn" [class.btn-primary]="tab==='procedimentos'" [class.btn-secondary]="tab!=='procedimentos'" (click)="tab='procedimentos'">Procedimentos (30min)</button>
        <button class="btn" [class.btn-primary]="tab==='medicamentos'" [class.btn-secondary]="tab!=='medicamentos'" (click)="tab='medicamentos'">Medicamentos</button>
      </div>
    </div>

    <!-- TAB TRATAMENTOS -->
    <div *ngIf="tab === 'tratamentos'">
      <div style="margin-bottom: 12px; text-align:right;">
        <button class="btn btn-primary" (click)="abrirModalTratamento()">+ Novo Tratamento</button>
      </div>
      <div class="card table-wrap">
        <table>
          <thead>
            <tr><th>ID</th><th>Paciente</th><th>Descrição</th><th>Procedimentos</th><th>Duração Total</th><th>Medicamentos</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let t of tratamentos">
              <td>#{{ t.id }}</td>
              <td><strong>{{ t.paciente?.nome }}</strong></td>
              <td>{{ t.descricao || '-' }}</td>
              <td>
                <span *ngFor="let p of t.procedimentos" class="badge badge-info" style="margin-right:4px;">{{ p.nome }} ({{ p.quantidadePeriodos }}p)</span>
              </td>
              <td><strong>{{ t.duracaoMinutos }} min</strong> ({{ t.totalPeriodos }} períodos)</td>
              <td>
                <span *ngFor="let m of t.medicamentos" class="badge badge-warning" style="margin-right:4px;">{{ m.nome }}</span>
                <span *ngIf="!t.medicamentos?.length">-</span>
              </td>
              <td><span class="badge badge-success">{{ t.status }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TAB PROCEDIMENTOS -->
    <div *ngIf="tab === 'procedimentos'" class="card">
      <div class="form-grid" style="margin-bottom: 16px;">
        <div class="form-group"><label>Nome do Procedimento</label><input [(ngModel)]="novoProc.nome" placeholder="Ex: Restauração"></div>
        <div class="form-group"><label>Qtd. Períodos (1 período = 30 min)</label><input type="number" min="1" [(ngModel)]="novoProc.quantidadePeriodos"></div>
        <div class="form-group" style="justify-content:flex-end;"><button class="btn btn-primary" (click)="criarProcedimento()">Adicionar Procedimento</button></div>
      </div>
      <table>
        <thead><tr><th>ID</th><th>Nome</th><th>Períodos</th><th>Duração</th></tr></thead>
        <tbody>
          <tr *ngFor="let p of procedimentos">
            <td>#{{ p.id }}</td>
            <td><strong>{{ p.nome }}</strong></td>
            <td>{{ p.quantidadePeriodos }}</td>
            <td>{{ p.quantidadePeriodos * 30 }} min</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- TAB MEDICAMENTOS -->
    <div *ngIf="tab === 'medicamentos'" class="card">
      <p style="font-size:12px; color:var(--muted); margin-bottom:12px;">Cadastro independente dos insumos odontológicos (pertencente à farmácia).</p>
      <div class="form-grid" style="margin-bottom: 16px;">
        <div class="form-group"><label>Nome do Medicamento</label><input [(ngModel)]="novoMed.nome" placeholder="Ex: Paracetamol 750mg"></div>
        <div class="form-group" style="justify-content:flex-end;"><button class="btn btn-primary" (click)="criarMedicamento()">Adicionar Medicamento</button></div>
      </div>
      <table>
        <thead><tr><th>ID</th><th>Nome</th></tr></thead>
        <tbody>
          <tr *ngFor="let m of medicamentos"><td>#{{ m.id }}</td><td><strong>{{ m.nome }}</strong></td></tr>
        </tbody>
      </table>
    </div>

    <!-- MODAL NOVO TRATAMENTO -->
    <div *ngIf="showModal" class="modal-backdrop">
      <div class="modal-content">
        <h2>Novo Tratamento</h2>
        <div *ngIf="error" class="alert-error">{{ error }}</div>
        <div class="form-grid">
          <div class="form-group">
            <label>Paciente *</label>
            <select [(ngModel)]="tratForm.pacienteId">
              <option *ngFor="let p of pacientes" [ngValue]="p.id">{{ p.nome }}</option>
            </select>
          </div>
          <div class="form-group">
            <label>Data de Início *</label>
            <input type="date" [(ngModel)]="tratForm.dataInicio">
          </div>
        </div>
        <div class="form-group">
          <label>Descrição</label>
          <input [(ngModel)]="tratForm.descricao" placeholder="Plano de tratamento...">
        </div>
        <div class="form-group">
          <label>Procedimentos (selecione 1 ou mais) *</label>
          <div style="display:flex; flex-wrap:wrap; gap:10px; padding:8px; border:1px solid var(--border); border-radius:8px;">
            <label *ngFor="let p of procedimentos" style="display:flex; align-items:center; gap:5px; font-weight:400;">
              <input type="checkbox" [checked]="tratForm.procedimentoIds.includes(p.id)" (change)="toggleProc(p.id)">
              {{ p.nome }} ({{ p.quantidadePeriodos * 30 }}min)
            </label>
          </div>
        </div>
        <div class="form-group">
          <label>Medicamentos Associados (Opcional)</label>
          <div style="display:flex; flex-wrap:wrap; gap:10px; padding:8px; border:1px solid var(--border); border-radius:8px;">
            <label *ngFor="let m of medicamentos" style="display:flex; align-items:center; gap:5px; font-weight:400;">
              <input type="checkbox" [checked]="hasMed(m.id)" (change)="toggleMed(m.id)">
              {{ m.nome }}
            </label>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" (click)="showModal = false">Cancelar</button>
          <button class="btn btn-primary" (click)="salvarTratamento()">Salvar Tratamento</button>
        </div>
      </div>
    </div>
  `
})
export class TratamentosComponent implements OnInit {
  tab: 'tratamentos' | 'procedimentos' | 'medicamentos' = 'tratamentos';
  tratamentos: any[] = [];
  procedimentos: any[] = [];
  medicamentos: any[] = [];
  pacientes: any[] = [];

  novoProc = { nome: '', quantidadePeriodos: 1 };
  novoMed = { nome: '' };
  showModal = false;
  error = '';
  tratForm: any = { pacienteId: null, descricao: '', dataInicio: '', procedimentoIds: [], medicamentos: [] };

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.carregarTudo();
  }

  carregarTudo() {
    this.api.getTratamentos().subscribe(r => this.tratamentos = r);
    this.api.getProcedimentos().subscribe(r => this.procedimentos = r);
    this.api.getMedicamentos().subscribe(r => this.medicamentos = r);
    this.api.getPacientes().subscribe(r => this.pacientes = r);
  }

  criarProcedimento() {
    if (!this.novoProc.nome) return;
    this.api.createProcedimento(this.novoProc).subscribe(() => {
      this.novoProc = { nome: '', quantidadePeriodos: 1 };
      this.carregarTudo();
    });
  }

  criarMedicamento() {
    if (!this.novoMed.nome) return;
    this.api.createMedicamento(this.novoMed).subscribe(() => {
      this.novoMed = { nome: '' };
      this.carregarTudo();
    });
  }

  abrirModalTratamento() {
    this.error = '';
    this.tratForm = {
      pacienteId: this.pacientes[0]?.id ?? null,
      descricao: '',
      dataInicio: new Date().toISOString().slice(0, 10),
      procedimentoIds: [],
      medicamentos: []
    };
    this.showModal = true;
  }

  toggleProc(id: number) {
    const idx = this.tratForm.procedimentoIds.indexOf(id);
    if (idx >= 0) this.tratForm.procedimentoIds.splice(idx, 1);
    else this.tratForm.procedimentoIds.push(id);
  }

  hasMed(id: number) {
    return this.tratForm.medicamentos.some((m: any) => m.medicamentoId === id);
  }

  toggleMed(id: number) {
    const idx = this.tratForm.medicamentos.findIndex((m: any) => m.medicamentoId === id);
    if (idx >= 0) this.tratForm.medicamentos.splice(idx, 1);
    else this.tratForm.medicamentos.push({ medicamentoId: id, observacao: '' });
  }

  salvarTratamento() {
    this.error = '';
    this.api.createTratamento(this.tratForm).subscribe({
      next: () => { this.showModal = false; this.carregarTudo(); },
      error: err => this.error = err.error?.message || 'Erro ao criar tratamento'
    });
  }
}
