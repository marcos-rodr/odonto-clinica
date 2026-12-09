import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiService } from '../core/api.service';
import { IconComponent, IconName } from '../shared/icon.component';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-pacientes',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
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
      <div class="modal-content pront" role="dialog" aria-modal="true" aria-labelledby="pront-titulo">
        <header class="pront-head">
          <div>
            <p class="pront-kicker">Prontuário nº {{ prontuario?.id ?? '…' }}</p>
            <h2 id="pront-titulo">{{ pacienteSelecionado?.nome }}</h2>
            <p class="pront-meta tabular">
              CPF {{ pacienteSelecionado?.cpf }}
              <ng-container *ngIf="idadePaciente !== null"> · {{ idadePaciente }} anos</ng-container>
              <ng-container *ngIf="pacienteSelecionado?.convenio"> · {{ pacienteSelecionado.convenio }}</ng-container>
            </p>
          </div>
          <button class="btn-icon" type="button" (click)="fecharProntuario()" aria-label="Fechar prontuário"><app-icon name="x" [size]="20" /></button>
        </header>

        <div *ngIf="pacienteSelecionado?.condicoesEspecificas; else semCondicoes" class="pront-condicoes" role="note">
          <strong>Atenção: condições específicas</strong>
          <span>{{ pacienteSelecionado.condicoesEspecificas }}</span>
        </div>
        <ng-template #semCondicoes>
          <p class="pront-sem-condicoes">Nenhuma condição específica informada (alergias, gravidez, medicação contínua…).</p>
        </ng-template>

        <div *ngIf="erroProntuario" class="alert-error" role="alert">{{ erroProntuario }}</div>

        <div class="pront-tabs" role="tablist" aria-label="Seções do prontuário">
          <button role="tab" [class.active]="abaProntuario === 'evolucao'" [attr.aria-selected]="abaProntuario === 'evolucao'" (click)="abaProntuario = 'evolucao'">
            Evolução clínica <span class="pront-count tabular">{{ registros.length }}</span>
          </button>
          <button role="tab" [class.active]="abaProntuario === 'anexos'" [attr.aria-selected]="abaProntuario === 'anexos'" (click)="abaProntuario = 'anexos'">
            Anexos <span class="pront-count tabular">{{ anexos.length }}</span>
          </button>
        </div>

        <!-- Evolução clínica -->
        <section *ngIf="abaProntuario === 'evolucao'" role="tabpanel">
          <div class="novo-reg">
            <label for="reg-desc" class="novo-reg-label">Novo registro clínico</label>
            <textarea id="reg-desc" rows="3" [(ngModel)]="novoReg.descricao"
              placeholder="Descreva a evolução, a anamnese ou o procedimento realizado…"></textarea>
            <div class="novo-reg-vinculos">
              <div class="form-group">
                <label for="reg-proc">Procedimento realizado <span class="opcional">(opcional)</span></label>
                <select id="reg-proc" [(ngModel)]="novoReg.procedimentoId">
                  <option [ngValue]="null">Nenhum</option>
                  <option *ngFor="let pr of procedimentos" [ngValue]="pr.id">{{ pr.nome }}</option>
                </select>
              </div>
              <div class="form-group">
                <label for="reg-trat">Tratamento relacionado <span class="opcional">(opcional)</span></label>
                <select id="reg-trat" [(ngModel)]="novoReg.tratamentoId">
                  <option [ngValue]="null">Nenhum</option>
                  <option *ngFor="let tr of tratamentosPaciente" [ngValue]="tr.id">#{{ tr.id }} · {{ tr.descricao || 'Tratamento' }}</option>
                </select>
              </div>
            </div>
            <div class="novo-reg-acoes">
              <button class="btn btn-primary" [disabled]="!novoReg.descricao?.trim() || salvandoRegistro" (click)="adicionarRegistro()">
                {{ salvandoRegistro ? 'Salvando…' : 'Salvar registro' }}
              </button>
            </div>
          </div>

          <p *ngIf="carregandoProntuario" class="pront-carregando">Carregando histórico…</p>
          <ol *ngIf="!carregandoProntuario && registros.length" class="timeline" aria-label="Histórico de registros clínicos">
            <li *ngFor="let r of registros" class="timeline-item">
              <div class="timeline-data tabular">
                <strong>{{ r.dataRegistro | date:'dd/MM/yyyy' }}</strong>
                <span>{{ r.dataRegistro | date:'HH:mm' }}</span>
              </div>
              <div class="timeline-corpo">
                <div *ngIf="r.procedimento || r.tratamento" class="timeline-tags">
                  <span *ngIf="r.procedimento" class="badge badge-info">{{ r.procedimento.nome }}</span>
                  <span *ngIf="r.tratamento" class="badge badge-neutral">
                    Tratamento #{{ r.tratamento.id }}{{ r.tratamento.descricao ? ' · ' + r.tratamento.descricao : '' }}
                  </span>
                </div>
                <p>{{ r.descricao }}</p>
              </div>
            </li>
          </ol>
          <div *ngIf="!carregandoProntuario && !registros.length" class="empty-state">
            Nenhum registro clínico ainda. Use o campo acima para registrar a primeira evolução.
          </div>
        </section>

        <!-- Anexos -->
        <section *ngIf="abaProntuario === 'anexos'" role="tabpanel">
          <label class="upload" [class.upload-ocupado]="enviandoAnexo">
            <input type="file" class="visually-hidden" accept="image/*,application/pdf,.dcm"
              [disabled]="enviandoAnexo" (change)="uploadArquivo($event)">
            <span class="upload-titulo">{{ enviandoAnexo ? 'Enviando arquivo…' : 'Selecionar arquivo para anexar' }}</span>
            <span class="upload-dica">Imagens, PDF ou raio-X · até {{ limiteAnexoMb }} MB</span>
          </label>

          <ul *ngIf="anexos.length" class="anexos">
            <li *ngFor="let a of anexos" class="anexo">
              <span class="anexo-icone"><app-icon [name]="iconeAnexo(a)" [size]="20" /></span>
              <div class="anexo-info">
                <strong [title]="a.nomeArquivo">{{ a.nomeArquivo }}</strong>
                <span class="tabular">enviado em {{ a.dataUpload | date:'dd/MM/yyyy HH:mm' }}</span>
              </div>
              <div class="anexo-acoes">
                <button class="btn btn-secondary btn-sm" (click)="baixarAnexo(a)">Baixar</button>
                <button class="btn btn-danger-soft btn-sm" (click)="excluirAnexo(a)">Excluir</button>
              </div>
            </li>
          </ul>
          <div *ngIf="!carregandoProntuario && !anexos.length" class="empty-state">
            Nenhum arquivo anexado a este prontuário.
          </div>
        </section>

        <div class="modal-actions">
          <button class="btn btn-secondary" (click)="fecharProntuario()">Fechar</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .search-row { display: flex; gap: 10px; }
    .search-input { flex: 1; padding: 9px 12px; border: 1px solid var(--border); border-radius: 8px; }
    .actions-cell { display: flex; gap: 6px; flex-wrap: wrap; }

    /* ---- Prontuário ---- */
    .pront { max-width: 760px; }
    .pront-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 14px; }
    .pront-head h2 { margin-bottom: 2px; font-size: 20px; }
    .pront-kicker { font-size: 11px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--primary-dark); }
    .pront-meta { font-size: 13px; color: var(--muted); }
    .pront-condicoes {
      display: flex; flex-direction: column; gap: 2px; margin-bottom: 14px; padding: 10px 14px;
      border-radius: 10px; background: var(--warning-bg); color: var(--warning); font-size: 13px;
    }
    .pront-sem-condicoes { margin-bottom: 14px; font-size: 12.5px; color: var(--muted); }

    .pront-tabs { display: flex; gap: 4px; margin-bottom: 16px; box-shadow: inset 0 -1px 0 var(--border); }
    .pront-tabs button {
      display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 8px 12px;
      border: 0; background: transparent; font: inherit; font-size: 13.5px; font-weight: 600;
      color: var(--muted); cursor: pointer; box-shadow: inset 0 -2px 0 transparent;
      transition: color .15s ease, box-shadow .15s ease;
    }
    .pront-tabs button.active { color: var(--primary-dark); box-shadow: inset 0 -2px 0 var(--primary); }
    .pront-count { min-width: 20px; padding: 0 6px; border-radius: 999px; background: var(--neutral-bg); color: var(--neutral); font-size: 11px; line-height: 18px; text-align: center; }

    .novo-reg { margin-bottom: 18px; padding: 14px; border-radius: 12px; background: var(--surface-2); box-shadow: 0 0 0 1px var(--border); }
    .novo-reg-label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 700; }
    .novo-reg textarea {
      width: 100%; padding: 10px 12px; border: 1px solid var(--border); border-radius: 8px;
      background: var(--surface); color: var(--text); font: inherit; resize: vertical;
    }
    .novo-reg textarea:focus { outline: none; border-color: var(--primary); box-shadow: 0 0 0 3px var(--focus-ring); }
    .novo-reg-vinculos { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin-top: 10px; }
    .novo-reg-vinculos .form-group { margin-bottom: 0; }
    .opcional { font-weight: 400; }
    .novo-reg-acoes { display: flex; justify-content: flex-end; margin-top: 12px; }

    .pront-carregando { color: var(--muted); font-size: 13px; }
    .timeline { list-style: none; display: flex; flex-direction: column; gap: 10px; }
    .timeline-item { display: grid; grid-template-columns: 92px 1fr; gap: 14px; padding: 12px 14px; border-radius: 10px; box-shadow: 0 0 0 1px var(--border); }
    .timeline-data { display: flex; flex-direction: column; font-size: 12px; color: var(--muted); }
    .timeline-data strong { font-size: 13px; color: var(--text); }
    .timeline-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
    .timeline-corpo p { white-space: pre-wrap; overflow-wrap: anywhere; }

    .upload {
      display: flex; flex-direction: column; align-items: center; gap: 2px; margin-bottom: 14px; padding: 18px;
      border: 1.5px dashed var(--border-strong); border-radius: 12px; background: var(--surface-2); text-align: center; cursor: pointer;
      transition: border-color .15s ease, background-color .15s ease;
    }
    .upload:hover, .upload:focus-within { border-color: var(--primary); background: var(--primary-soft); }
    .upload-ocupado { cursor: progress; opacity: .7; }
    .upload-titulo { font-weight: 600; color: var(--primary-dark); }
    .upload-dica { font-size: 12px; color: var(--muted); }
    .anexos { list-style: none; display: flex; flex-direction: column; gap: 8px; }
    .anexo { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 10px; box-shadow: 0 0 0 1px var(--border); }
    .anexo-icone { display: inline-flex; color: var(--muted); }
    .anexo-info { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .anexo-info strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .anexo-info span { font-size: 12px; color: var(--muted); }
    .anexo-acoes { display: flex; gap: 6px; }

    @media (max-width: 560px) {
      .timeline-item { grid-template-columns: 1fr; gap: 4px; }
      .anexo { flex-wrap: wrap; }
    }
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
  abaProntuario: 'evolucao' | 'anexos' = 'evolucao';
  carregandoProntuario = false;
  salvandoRegistro = false;
  enviandoAnexo = false;
  erroProntuario = '';
  readonly limiteAnexoMb = 20;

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

  get idadePaciente(): number | null {
    const nasc = this.pacienteSelecionado?.dataNascimento;
    if (!nasc) return null;
    const [ano, mes, dia] = String(nasc).split('-').map(Number);
    const hoje = new Date();
    let idade = hoje.getFullYear() - ano;
    if (hoje.getMonth() + 1 < mes || (hoje.getMonth() + 1 === mes && hoje.getDate() < dia)) idade--;
    return idade;
  }

  @HostListener('document:keydown.escape')
  aoPressionarEsc() {
    if (this.showProntuario && !this.salvandoRegistro && !this.enviandoAnexo) this.fecharProntuario();
  }

  abrirProntuario(p: any) {
    this.pacienteSelecionado = p;
    this.prontuario = null;
    this.registros = [];
    this.anexos = [];
    this.tratamentosPaciente = [];
    this.novoReg = { procedimentoId: null, tratamentoId: null, descricao: '' };
    this.abaProntuario = 'evolucao';
    this.erroProntuario = '';
    this.carregandoProntuario = true;
    this.showProntuario = true;

    this.api.getProcedimentos().subscribe(res => this.procedimentos = res);
    this.api.getTratamentos(p.id).subscribe(res => this.tratamentosPaciente = res);
    this.api.getProntuarioPorPaciente(p.id).subscribe({
      next: pr => { this.prontuario = pr; this.carregarDadosProntuario(); },
      error: err => {
        this.carregandoProntuario = false;
        this.erroProntuario = err.error?.message || 'Não foi possível abrir o prontuário.';
      }
    });
  }

  fecharProntuario() {
    if (this.novoReg.descricao?.trim() && !confirm('Há um registro clínico não salvo. Deseja descartá-lo?')) return;
    this.showProntuario = false;
  }

  carregarDadosProntuario() {
    const id = this.prontuario.id;
    forkJoin({
      registros: this.api.getRegistrosClinicos(id),
      anexos: this.api.getAnexos(id)
    }).subscribe({
      next: ({ registros, anexos }) => {
        if (this.prontuario?.id !== id) return; // another patient was opened meanwhile
        this.registros = registros;
        this.anexos = anexos;
        this.carregandoProntuario = false;
      },
      error: err => {
        this.carregandoProntuario = false;
        this.erroProntuario = err.error?.message || 'Não foi possível carregar o prontuário.';
      }
    });
  }

  adicionarRegistro() {
    const descricao = this.novoReg.descricao?.trim();
    if (!descricao || this.salvandoRegistro) return;
    this.salvandoRegistro = true;
    this.erroProntuario = '';
    this.api.addRegistroClinico(this.prontuario.id, { ...this.novoReg, descricao }).subscribe({
      next: () => {
        this.salvandoRegistro = false;
        this.novoReg = { procedimentoId: null, tratamentoId: null, descricao: '' };
        this.carregarDadosProntuario();
      },
      error: err => {
        this.salvandoRegistro = false;
        this.erroProntuario = err.error?.message || 'Não foi possível salvar o registro clínico.';
      }
    });
  }

  uploadArquivo(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = ''; // allows re-selecting the same file later
    if (!file) return;
    if (file.size > this.limiteAnexoMb * 1024 * 1024) {
      const mb = (file.size / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
      this.erroProntuario = `"${file.name}" tem ${mb} MB; o limite é ${this.limiteAnexoMb} MB.`;
      return;
    }
    this.enviandoAnexo = true;
    this.erroProntuario = '';
    this.api.uploadAnexo(this.prontuario.id, file).subscribe({
      next: () => { this.enviandoAnexo = false; this.carregarDadosProntuario(); },
      error: err => {
        this.enviandoAnexo = false;
        this.erroProntuario = err.error?.message || 'Não foi possível enviar o arquivo.';
      }
    });
  }

  iconeAnexo(a: any): IconName {
    const tipo: string = a.tipoArquivo || '';
    if (tipo.startsWith('image/')) return 'file-image';
    if (tipo === 'application/pdf') return 'file-text';
    return 'paperclip';
  }

  baixarAnexo(a: any) {
    this.api.downloadAnexo(a.id).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = a.nomeArquivo;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: () => this.erroProntuario = `Não foi possível baixar "${a.nomeArquivo}".`
    });
  }

  excluirAnexo(a: any) {
    if (!confirm(`Excluir o anexo "${a.nomeArquivo}"?\n\nEsta ação não pode ser desfeita.`)) return;
    this.api.deleteAnexo(a.id).subscribe({
      next: () => this.carregarDadosProntuario(),
      error: err => this.erroProntuario = err.error?.message || 'Não foi possível excluir o anexo.'
    });
  }
}
