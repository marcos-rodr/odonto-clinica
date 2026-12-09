import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-pacientes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h1>Pacientes & Prontuários</h1>
      <button class="btn btn-primary" (click)="abrirModalNovo()">+ Novo Paciente</button>
    </div>

    <div class="card" style="margin-bottom: 16px;">
      <div class="search-row">
        <input type="text" [(ngModel)]="busca" (keyup.enter)="carregar()" placeholder="Pesquisar por nome ou CPF..." class="search-input">
        <button class="btn btn-secondary" (click)="carregar()">Buscar</button>
      </div>
    </div>

    <div class="card table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nome</th>
            <th>CPF</th>
            <th>Nascimento</th>
            <th>Celular</th>
            <th>Convênio</th>
            <th>Condições Específicas</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngFor="let p of pacientes">
            <td><strong>{{ p.nome }}</strong></td>
            <td>{{ p.cpf }}</td>
            <td>{{ p.dataNascimento | date:'dd/MM/yyyy' }}</td>
            <td>{{ p.celular || '-' }}</td>
            <td>{{ p.convenio || '-' }}</td>
            <td>{{ p.condicoesEspecificas || '-' }}</td>
            <td class="actions-cell">
              <button *ngIf="auth.hasRole('ADMIN', 'DENTISTA')" class="btn btn-primary btn-sm" (click)="abrirProntuario(p)">Prontuário</button>
              <button class="btn btn-secondary btn-sm" (click)="editar(p)">Editar</button>
              <button *ngIf="auth.hasRole('ADMIN')" class="btn btn-danger btn-sm" (click)="excluir(p.id)">Excluir</button>
            </td>
          </tr>
          <tr *ngIf="pacientes.length === 0">
            <td colspan="7" style="text-align:center; color: var(--muted);">Nenhum paciente encontrado.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal Cadastro / Edição Paciente -->
    <div *ngIf="showModal" class="modal-backdrop">
      <div class="modal-content">
        <h2>{{ form.id ? 'Editar Paciente' : 'Novo Paciente' }}</h2>
        <div *ngIf="error" class="alert-error">{{ error }}</div>
        <div class="form-grid">
          <div class="form-group"><label>Nome *</label><input [(ngModel)]="form.nome" required></div>
          <div class="form-group"><label>CPF *</label><input [(ngModel)]="form.cpf" placeholder="000.000.000-00" required></div>
          <div class="form-group"><label>Data de Nascimento *</label><input type="date" [(ngModel)]="form.dataNascimento" required></div>
          <div class="form-group">
            <label>Gênero</label>
            <select [(ngModel)]="form.genero">
              <option value="">Selecione</option>
              <option value="Feminino">Feminino</option>
              <option value="Masculino">Masculino</option>
              <option value="Outro">Outro</option>
            </select>
          </div>
          <div class="form-group"><label>E-mail</label><input type="email" [(ngModel)]="form.email"></div>
          <div class="form-group"><label>Celular</label><input [(ngModel)]="form.celular"></div>
          <div class="form-group"><label>Convênio (Opcional)</label><input [(ngModel)]="form.convenio"></div>
          <div class="form-group"><label>Endereço</label><input [(ngModel)]="form.endereco"></div>
        </div>
        <div class="form-group">
          <label>Condições Específicas (Alergias, gravidez, etc. - Opcional)</label>
          <textarea rows="2" [(ngModel)]="form.condicoesEspecificas"></textarea>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" (click)="showModal = false">Cancelar</button>
          <button class="btn btn-primary" (click)="salvar()">Salvar</button>
        </div>
      </div>
    </div>

    <!-- Modal Prontuário -->
    <div *ngIf="showProntuario" class="modal-backdrop">
      <div class="modal-content" style="max-width: 820px;">
        <h2>Prontuário #{{ prontuario?.id }} — {{ pacienteSelecionado?.nome }}</h2>
        <p style="font-size: 12px; color: var(--muted); margin-bottom: 14px;">
          Condições específicas: <strong>{{ pacienteSelecionado?.condicoesEspecificas || 'Nenhuma informada' }}</strong>
        </p>

        <div class="card" style="margin-bottom: 16px; background: #f8fafc;">
          <h4 style="margin-bottom: 10px;">Novo Registro Clínico</h4>
          <div class="form-grid">
            <div class="form-group">
              <label>Procedimento (Opcional)</label>
              <select [(ngModel)]="novoReg.procedimentoId">
                <option [ngValue]="null">Nenhum</option>
                <option *ngFor="let pr of procedimentos" [ngValue]="pr.id">{{ pr.nome }}</option>
              </select>
            </div>
            <div class="form-group">
              <label>Tratamento (Opcional)</label>
              <select [(ngModel)]="novoReg.tratamentoId">
                <option [ngValue]="null">Nenhum</option>
                <option *ngFor="let tr of tratamentosPaciente" [ngValue]="tr.id">#{{ tr.id }} - {{ tr.descricao || 'Tratamento' }}</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Descrição Clínica *</label>
            <textarea rows="2" [(ngModel)]="novoReg.descricao" placeholder="Descreva a evolução, anamnese ou procedimento realizado..."></textarea>
          </div>
          <button class="btn btn-primary btn-sm" (click)="adicionarRegistro()">Adicionar Registro</button>
        </div>

        <h4 style="margin-bottom: 8px;">Registros Clínicos</h4>
        <div *ngFor="let r of registros" class="reg-item">
          <div class="reg-head">
            <span>{{ r.dataRegistro | date:'dd/MM/yyyy HH:mm' }}</span>
            <span *ngIf="r.procedimento" class="badge badge-info">{{ r.procedimento.nome }}</span>
          </div>
          <p>{{ r.descricao }}</p>
        </div>
        <div *ngIf="registros.length === 0" style="color: var(--muted); font-size: 13px; margin-bottom: 14px;">Sem registros clínicos.</div>

        <h4 style="margin: 16px 0 8px;">Anexos (Imagens, PDFs, Raio-X)</h4>
        <div style="display:flex; gap:10px; align-items:center; margin-bottom: 10px;">
          <input type="file" (change)="uploadArquivo($event)">
        </div>
        <div *ngFor="let a of anexos" class="anexo-row">
          <span>📎 {{ a.nomeArquivo }} ({{ a.dataUpload | date:'dd/MM/yyyy' }})</span>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-secondary btn-sm" (click)="baixarAnexo(a)">Baixar</button>
            <button class="btn btn-danger btn-sm" (click)="excluirAnexo(a.id)">Excluir</button>
          </div>
        </div>

        <div class="modal-actions">
          <button class="btn btn-secondary" (click)="showProntuario = false">Fechar</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .search-row { display: flex; gap: 10px; }
    .search-input { flex: 1; padding: 9px 12px; border: 1px solid var(--border); border-radius: 8px; }
    .actions-cell { display: flex; gap: 6px; flex-wrap: wrap; }
    .reg-item { border: 1px solid var(--border); border-radius: 8px; padding: 10px 12px; margin-bottom: 8px; }
    .reg-head { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); margin-bottom: 4px; }
    .anexo-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; border: 1px solid var(--border); border-radius: 8px; margin-bottom: 6px; }
  `]
})
export class PacientesComponent implements OnInit {
  pacientes: any[] = [];
  busca = '';
  showModal = false;
  form: any = {};
  error = '';

  showProntuario = false;
  pacienteSelecionado: any = null;
  prontuario: any = null;
  registros: any[] = [];
  anexos: any[] = [];
  procedimentos: any[] = [];
  tratamentosPaciente: any[] = [];
  novoReg: any = { procedimentoId: null, tratamentoId: null, descricao: '' };

  constructor(private api: ApiService, public auth: AuthService) {}

  ngOnInit() {
    this.carregar();
  }

  carregar() {
    this.api.getPacientes(this.busca).subscribe(res => this.pacientes = res);
  }

  abrirModalNovo() {
    this.form = {};
    this.error = '';
    this.showModal = true;
  }

  editar(p: any) {
    this.form = { ...p };
    this.error = '';
    this.showModal = true;
  }

  salvar() {
    this.error = '';
    const obs = this.form.id
      ? this.api.updatePaciente(this.form.id, this.form)
      : this.api.createPaciente(this.form);
    obs.subscribe({
      next: () => { this.showModal = false; this.carregar(); },
      error: err => this.error = err.error?.message || 'Erro ao salvar paciente'
    });
  }

  excluir(id: number) {
    if (confirm('Deseja realmente excluir este paciente?')) {
      this.api.deletePaciente(id).subscribe(() => this.carregar());
    }
  }

  abrirProntuario(p: any) {
    this.pacienteSelecionado = p;
    this.showProntuario = true;
    this.api.getProcedimentos().subscribe(res => this.procedimentos = res);
    this.api.getTratamentos(p.id).subscribe(res => this.tratamentosPaciente = res);
    this.api.getProntuarioPorPaciente(p.id).subscribe(pr => {
      this.prontuario = pr;
      this.carregarDadosProntuario();
    });
  }

  carregarDadosProntuario() {
    this.api.getRegistrosClinicos(this.prontuario.id).subscribe(res => this.registros = res);
    this.api.getAnexos(this.prontuario.id).subscribe(res => this.anexos = res);
  }

  adicionarRegistro() {
    if (!this.novoReg.descricao?.trim()) return;
    this.api.addRegistroClinico(this.prontuario.id, this.novoReg).subscribe(() => {
      this.novoReg = { procedimentoId: null, tratamentoId: null, descricao: '' };
      this.carregarDadosProntuario();
    });
  }

  uploadArquivo(event: any) {
    const file = event.target.files?.[0];
    if (!file) return;
    this.api.uploadAnexo(this.prontuario.id, file).subscribe(() => {
      this.carregarDadosProntuario();
      event.target.value = '';
    });
  }

  baixarAnexo(a: any) {
    this.api.downloadAnexo(a.id).subscribe(blob => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = a.nomeArquivo;
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  excluirAnexo(id: number) {
    this.api.deleteAnexo(id).subscribe(() => this.carregarDadosProntuario());
  }
}
