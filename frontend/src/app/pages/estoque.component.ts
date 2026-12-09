import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { IconComponent } from '../shared/icon.component';

type SituacaoLote = 'valido' | 'vencendo' | 'vencido';

/** Units offered when registering a material; a fixed list avoids values like "20". */
const UNIDADES = [
  { valor: 'un', rotulo: 'un — unidade' },
  { valor: 'caixa', rotulo: 'caixa' },
  { valor: 'pacote', rotulo: 'pacote' },
  { valor: 'frasco', rotulo: 'frasco' },
  { valor: 'ampola', rotulo: 'ampola' },
  { valor: 'tubo', rotulo: 'tubo' },
  { valor: 'par', rotulo: 'par' },
  { valor: 'rolo', rotulo: 'rolo' },
  { valor: 'kit', rotulo: 'kit' },
  { valor: 'g', rotulo: 'g — grama' },
  { valor: 'kg', rotulo: 'kg — quilograma' },
  { valor: 'mg', rotulo: 'mg — miligrama' },
  { valor: 'ml', rotulo: 'ml — mililitro' },
  { valor: 'L', rotulo: 'L — litro' }
];

const ROTULO_SITUACAO: Record<SituacaoLote, string> = { valido: 'Válido', vencendo: 'Vence em breve', vencido: 'Vencido' };

const STATUS_ALERTA: Record<string, string> = { ENVIADO: 'Enviado', FALHOU: 'Falhou', PENDENTE: 'Pendente' };

@Component({
  selector: 'app-estoque',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="page-header">
      <div>
        <h1>Estoque de Insumos</h1>
        <p class="page-sub">Materiais controlados por lote, validade e quantidade mínima.</p>
      </div>
      <div class="seg" role="tablist" aria-label="Seções do estoque">
        <button role="tab" [class.active]="tab === 'estoque'" [attr.aria-selected]="tab === 'estoque'" (click)="tab = 'estoque'">
          Insumos e lotes
        </button>
        <button role="tab" [class.active]="tab === 'alertas'" [attr.aria-selected]="tab === 'alertas'" (click)="tab = 'alertas'">
          Alertas por e-mail
          <span *ngIf="alertasComFalha > 0" class="seg-count tabular">{{ alertasComFalha }}</span>
        </button>
      </div>
    </div>

    <!-- ============================ INSUMOS E LOTES ============================ -->
    <div *ngIf="tab === 'estoque'">
      <div class="toolbar">
        <div class="resumo" aria-label="Resumo do estoque">
          <div class="resumo-item">
            <span class="resumo-num tabular">{{ estoque.length }}</span> insumos
          </div>
          <div class="resumo-item" [class.resumo-perigo]="totalBaixo > 0">
            <span class="resumo-num tabular">{{ totalBaixo }}</span> abaixo do mínimo
          </div>
          <div class="resumo-item" [class.resumo-aviso]="totalVencendo > 0">
            <span class="resumo-num tabular">{{ totalVencendo }}</span> lotes vencendo
          </div>
          <div class="resumo-item" [class.resumo-perigo]="totalVencidos > 0">
            <span class="resumo-num tabular">{{ totalVencidos }}</span> lotes vencidos
          </div>
        </div>
        <button class="btn btn-primary" (click)="novoInsumo()">+ Novo insumo</button>
      </div>

      <p *ngIf="carregando" class="carregando">Carregando estoque…</p>
      <div *ngIf="!carregando && estoque.length === 0" class="empty-state">
        Nenhum insumo cadastrado. Clique em “+ Novo insumo” para começar.
      </div>

      <article *ngFor="let item of estoque" class="card insumo-card" [class.insumo-baixo]="item.estoqueBaixo">
        <header class="insumo-head">
          <div class="insumo-title">
            <h3>{{ item.nome }}</h3>
            <span class="badge" [ngClass]="item.estoqueBaixo ? 'badge-danger' : 'badge-success'">
              {{ item.estoqueBaixo ? 'Estoque baixo' : 'Estoque OK' }}
            </span>
          </div>
          <div class="insumo-actions">
            <button class="btn btn-secondary btn-sm" (click)="editarInsumo(item)">Editar</button>
            <button *ngIf="isAdmin" class="btn btn-danger-soft btn-sm" (click)="excluirInsumo(item)">Excluir</button>
          </div>
        </header>

        <div class="insumo-stats">
          <div class="stat">
            <span class="stat-label">Disponível</span>
            <span class="stat-value tabular" [class.stat-perigo]="item.estoqueBaixo">
              {{ item.quantidadeDisponivel | number:'1.0-3' }} <small>{{ item.unidadeMedida }}</small>
            </span>
          </div>
          <div class="stat">
            <span class="stat-label">Mínimo</span>
            <span class="stat-value tabular">{{ item.quantidadeMinima | number:'1.0-3' }} <small>{{ item.unidadeMedida }}</small></span>
          </div>
          <div class="stat">
            <span class="stat-label">Próximo vencimento</span>
            <span class="stat-value tabular" [class.stat-aviso]="item.proximoVencimento?.vencendo">
              {{ item.proximoVencimento ? (item.proximoVencimento.data | date:'dd/MM/yyyy') : '—' }}
            </span>
          </div>
        </div>
        <p *ngIf="item.estoqueBaixo" class="stat-dica">{{ item.dicaReposicao }}</p>

        <section class="lotes">
          <div class="lotes-head">
            <h4>Lotes</h4>
            <button class="btn btn-primary btn-sm" (click)="novoLote(item)">+ Registrar entrada</button>
          </div>

          <div *ngIf="item.lotes.length; else semLotes" class="table-wrap">
            <table class="lotes-table">
              <thead>
                <tr><th>Lote</th><th>Quantidade</th><th>Validade</th><th>Situação</th><th class="col-acoes">Ações</th></tr>
              </thead>
              <tbody>
                <tr *ngFor="let l of item.lotes" [class.lote-vencido]="l.situacao === 'vencido'">
                  <td>
                    <strong>#{{ l.id }}</strong>
                    <span class="sub" *ngIf="l.criadoEm">entrada em {{ l.criadoEm | date:'dd/MM/yyyy' }}</span>
                  </td>
                  <td class="tabular">{{ l.quantidadeDisponivel | number:'1.0-3' }} {{ item.unidadeMedida }}</td>
                  <td class="tabular">
                    {{ l.dataValidade | date:'dd/MM/yyyy' }}
                    <span class="sub">{{ l.textoValidade }}</span>
                  </td>
                  <td>
                    <span class="badge" [ngClass]="{
                      'badge-success': l.situacao === 'valido',
                      'badge-warning': l.situacao === 'vencendo',
                      'badge-danger': l.situacao === 'vencido'
                    }">{{ l.rotulo }}</span>
                    <span class="sub">{{ l.textoAviso }}</span>
                  </td>
                  <td class="col-acoes">
                    <button class="btn btn-secondary btn-sm" (click)="editarLote(item, l)">Editar</button>
                    <button *ngIf="isAdmin" class="btn btn-danger-soft btn-sm" (click)="excluirLote(item, l)">Excluir</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p *ngIf="item.temVencido" class="lotes-nota">Lotes vencidos não entram no total disponível.</p>

          <ng-template #semLotes>
            <div class="empty-state">
              Nenhum lote registrado. Registre uma entrada para que a quantidade conte no estoque disponível.
            </div>
          </ng-template>
        </section>
      </article>
    </div>

    <!-- ============================ ALERTAS ============================ -->
    <div *ngIf="tab === 'alertas'">
      <p class="explica">
        Quando um insumo fica igual ou abaixo do mínimo, cada destinatário ativo recebe um e-mail
        (no máximo um a cada 24 h por insumo e destinatário).
      </p>

      <div *ngIf="isAdmin" class="card" style="margin-bottom:16px;">
        <h3 class="card-title">Destinatários dos alertas</h3>
        <div class="dest-form">
          <div class="form-group">
            <label for="dest-email">Adicionar e-mail</label>
            <input id="dest-email" type="email" [(ngModel)]="novoDest.email" placeholder="responsavel@clinica.com" (keyup.enter)="adicionarDest()">
          </div>
          <button class="btn btn-primary" (click)="adicionarDest()">Adicionar</button>
        </div>
        <div class="chips">
          <span *ngFor="let d of destinatarios" class="chip">
            {{ d.email }}
            <button class="chip-x" (click)="removerDest(d)" [attr.aria-label]="'Remover ' + d.email"><app-icon name="x" [size]="14" [stroke]="2.25" /></button>
          </span>
          <span *ngIf="destinatarios.length === 0" class="carregando">Nenhum destinatário cadastrado.</span>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <h3 class="card-title">Histórico de alertas</h3>
          <button class="btn btn-secondary btn-sm" (click)="verificarAgora()">Verificar estoque agora</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Data/Hora</th><th>Insumo</th><th>Destinatário</th><th>Disponível / Mínimo</th><th>Status</th><th>Tentativas</th><th></th></tr>
            </thead>
            <tbody>
              <tr *ngFor="let al of alertas">
                <td class="tabular">{{ al.dataHora | date:'dd/MM/yyyy HH:mm' }}</td>
                <td><strong>{{ al.insumo?.nome }}</strong></td>
                <td>{{ al.destinatario?.email }}</td>
                <td class="tabular">
                  {{ al.quantidadeDisponivel | number:'1.0-3' }} / {{ al.quantidadeMinima | number:'1.0-3' }} {{ al.insumo?.unidadeMedida }}
                </td>
                <td>
                  <span class="badge"
                    [class.badge-success]="al.status === 'ENVIADO'"
                    [class.badge-danger]="al.status === 'FALHOU'"
                    [class.badge-warning]="al.status === 'PENDENTE'">{{ statusAlerta[al.status] || al.status }}</span>
                </td>
                <td class="tabular">{{ al.tentativas }}</td>
                <td>
                  <button *ngIf="al.status !== 'ENVIADO'" class="btn btn-primary btn-sm" (click)="reenviar(al.id)">Reenviar</button>
                </td>
              </tr>
              <tr *ngIf="alertas.length === 0">
                <td colspan="7" class="carregando" style="text-align:center;">Nenhum alerta gerado até agora.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- ============================ MODAL INSUMO ============================ -->
    <div *ngIf="insumoModalAberto" class="modal-backdrop">
      <div class="modal-content modal-sm" role="dialog" aria-modal="true" aria-labelledby="insumo-titulo">
        <h2 id="insumo-titulo">{{ insumoForm.id ? 'Editar insumo' : 'Novo insumo' }}</h2>
        <div *ngIf="insumoErro" class="alert-error">{{ insumoErro }}</div>

        <div class="form-group">
          <label for="ins-nome">Nome do material *</label>
          <input id="ins-nome" [(ngModel)]="insumoForm.nome" placeholder="Ex.: Resina composta A2">
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label for="ins-un">Unidade de medida *</label>
            <select id="ins-un" [(ngModel)]="insumoForm.unidadeMedida">
              <option *ngIf="unidadeOriginalForaDaLista" [ngValue]="unidadeOriginal">{{ unidadeOriginal }} (atual — revise)</option>
              <option *ngFor="let u of unidades" [ngValue]="u.valor">{{ u.rotulo }}</option>
            </select>
          </div>
          <div class="form-group">
            <label for="ins-min">Quantidade mínima *</label>
            <input id="ins-min" type="number" min="0" step="any" [(ngModel)]="insumoForm.quantidadeMinima">
          </div>
        </div>
        <p class="form-hint">
          Quando o disponível ficar igual ou abaixo do mínimo, o insumo aparece como “Estoque baixo”
          e os destinatários recebem um alerta por e-mail.
        </p>

        <div class="modal-actions">
          <button class="btn btn-secondary" (click)="fecharModais()">Cancelar</button>
          <button class="btn btn-primary" [disabled]="salvando" (click)="salvarInsumo()">
            {{ salvando ? 'Salvando…' : (insumoForm.id ? 'Salvar alterações' : 'Cadastrar insumo') }}
          </button>
        </div>
      </div>
    </div>

    <!-- ============================ MODAL LOTE ============================ -->
    <div *ngIf="loteModalAberto" class="modal-backdrop">
      <div class="modal-content modal-sm" role="dialog" aria-modal="true" aria-labelledby="lote-titulo">
        <h2 id="lote-titulo">{{ loteForm.id ? 'Editar lote #' + loteForm.id : 'Registrar entrada de lote' }}</h2>
        <p class="modal-sub">{{ loteInsumo?.nome }}</p>
        <div *ngIf="loteErro" class="alert-error">{{ loteErro }}</div>

        <div class="form-grid">
          <div class="form-group">
            <label for="lote-qtd">Quantidade ({{ loteInsumo?.unidadeMedida }}) *</label>
            <input id="lote-qtd" type="number" min="0" step="any" [(ngModel)]="loteForm.quantidadeDisponivel">
          </div>
          <div class="form-group">
            <label for="lote-val">Data de validade *</label>
            <input id="lote-val" type="date" [(ngModel)]="loteForm.dataValidade">
          </div>
        </div>
        <div class="form-group">
          <label for="lote-prazo">Avisar quantos dias antes do vencimento</label>
          <input id="lote-prazo" type="number" min="0" step="1" [(ngModel)]="loteForm.prazoAvisoDias">
        </div>
        <p *ngIf="previaAviso" class="form-hint">{{ previaAviso }}</p>
        <p *ngIf="loteForm.dataValidade && loteForm.dataValidade < hoje" class="form-warn">
          Essa validade já passou: o lote ficará como “Vencido” e não contará no estoque disponível.
        </p>

        <div class="modal-actions">
          <button class="btn btn-secondary" (click)="fecharModais()">Cancelar</button>
          <button class="btn btn-primary" [disabled]="salvando" (click)="salvarLote()">
            {{ salvando ? 'Salvando…' : (loteForm.id ? 'Salvar alterações' : 'Registrar entrada') }}
          </button>
        </div>
      </div>
    </div>

    <div *ngIf="toast" class="toast" [class.toast-erro]="toast.tipo === 'erro'" role="status" aria-live="polite">
      {{ toast.texto }}
    </div>
  `,
  styles: [`
    .page-sub { color: var(--muted); font-size: 13px; margin-top: 2px; }

    .seg { display: inline-flex; gap: 4px; padding: 4px; background: var(--surface-3); border-radius: 10px; }
    .seg button {
      display: inline-flex; align-items: center; gap: 6px;
      min-height: 36px; padding: 6px 14px; border: 0; border-radius: 7px;
      background: transparent; color: var(--muted); font: inherit; font-size: 13px; font-weight: 600;
      cursor: pointer; transition: background-color .15s ease, color .15s ease;
    }
    .seg button.active { background: var(--surface); color: var(--text); box-shadow: var(--shadow-1), 0 0 0 1px var(--border); }
    .seg-count { background: var(--danger); color: var(--surface); border-radius: 999px; font-size: 11px; padding: 0 7px; line-height: 18px; }

    .toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
    .resumo { display: flex; gap: 8px; flex-wrap: wrap; }
    .resumo-item {
      display: flex; align-items: baseline; gap: 6px; padding: 8px 12px;
      background: var(--surface); border-radius: 10px; font-size: 13px; color: var(--muted);
      box-shadow: 0 0 0 1px var(--border);
    }
    .resumo-num { font-size: 18px; font-weight: 700; color: var(--text); }
    .resumo-perigo .resumo-num { color: var(--danger); }
    .resumo-aviso .resumo-num { color: var(--warning); }

    .carregando { color: var(--muted); font-size: 13px; }

    .insumo-card { margin-bottom: 14px; }
    .insumo-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
    .insumo-title { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .insumo-title h3 { font-size: 16px; font-weight: 700; }
    .insumo-actions { display: flex; gap: 6px; }

    .insumo-stats { display: flex; flex-wrap: wrap; gap: 32px; margin-top: 14px; }
    .stat { display: flex; flex-direction: column; gap: 2px; }
    .stat-label { font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--muted); }
    .stat-value { font-size: 20px; font-weight: 700; line-height: 1.2; }
    .stat-value small { font-size: 13px; font-weight: 500; color: var(--muted); }
    .stat-perigo { color: var(--danger); }
    .stat-aviso { color: var(--warning); }
    .stat-dica { margin-top: 6px; font-size: 12.5px; color: var(--danger); }

    .lotes { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border); }
    .lotes-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .lotes-head h4 { font-size: 12px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--muted); }
    .lotes-table th, .lotes-table td { padding: 10px 12px; vertical-align: top; }
    .lote-vencido td { color: var(--muted); }
    .sub { display: block; margin-top: 2px; font-size: 11.5px; color: var(--muted); }
    .col-acoes { text-align: right; white-space: nowrap; }
    .col-acoes .btn + .btn { margin-left: 6px; }
    .lotes-nota { margin-top: 8px; font-size: 12px; color: var(--muted); }

    .explica { margin-bottom: 14px; font-size: 13px; color: var(--muted); max-width: 720px; text-wrap: pretty; }
    .card-title { font-size: 15px; font-weight: 700; margin-bottom: 12px; }
    .card-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 12px; }
    .card-head .card-title { margin-bottom: 0; }
    .dest-form { display: flex; gap: 10px; align-items: flex-end; flex-wrap: wrap; }
    .dest-form .form-group { flex: 1; min-width: 240px; }
    .dest-form .btn { margin-bottom: 12px; }
    .chips { display: flex; gap: 8px; flex-wrap: wrap; }
    .chip { display: inline-flex; align-items: center; gap: 4px; padding: 4px 4px 4px 12px; border-radius: 999px; background: var(--info-bg); color: var(--info); font-size: 12px; font-weight: 600; }
    .chip-x { display: inline-grid; place-items: center; width: 24px; height: 24px; border: 0; border-radius: 999px; background: transparent; color: inherit; cursor: pointer; }
    .chip-x:hover { background: var(--surface); }

    .modal-sm { max-width: 540px; }
    .modal-sub { margin: -10px 0 14px; color: var(--muted); }
    .form-hint { margin: -2px 0 4px; font-size: 12px; color: var(--muted); text-wrap: pretty; }
    .form-warn { margin-top: 6px; padding: 8px 12px; border-radius: 8px; background: var(--warning-bg); color: var(--warning); font-size: 12.5px; }
  `]
})
export class EstoqueComponent implements OnInit, OnDestroy {
  tab: 'estoque' | 'alertas' = 'estoque';
  estoque: any[] = [];
  alertas: any[] = [];
  destinatarios: any[] = [];
  carregando = true;

  totalBaixo = 0;
  totalVencendo = 0;
  totalVencidos = 0;
  alertasComFalha = 0;

  readonly unidades = UNIDADES;
  readonly statusAlerta = STATUS_ALERTA;
  readonly hoje = isoHoje();

  insumoModalAberto = false;
  insumoForm: { id: number | null; nome: string; unidadeMedida: string; quantidadeMinima: number | null } = this.insumoVazio();
  unidadeOriginal = '';
  insumoErro = '';

  loteModalAberto = false;
  loteInsumo: any = null;
  loteForm: { id: number | null; quantidadeDisponivel: number | null; dataValidade: string; prazoAvisoDias: number | null } = this.loteVazio();
  loteErro = '';

  salvando = false;
  novoDest = { email: '', ativo: true };
  toast: { texto: string; tipo: 'sucesso' | 'erro' } | null = null;
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor(private api: ApiService, public auth: AuthService) {}

  get isAdmin() { return this.auth.hasRole('ADMIN'); }

  get unidadeOriginalForaDaLista() {
    return !!this.unidadeOriginal && !UNIDADES.some(u => u.valor === this.unidadeOriginal);
  }

  get previaAviso(): string {
    const { dataValidade, prazoAvisoDias } = this.loteForm;
    if (!dataValidade || dataValidade < this.hoje) return '';
    const prazo = prazoAvisoDias ?? 20;
    const aviso = new Date(parseIso(dataValidade).getTime() - prazo * 86_400_000);
    return `O lote passa a “Vence em breve” em ${formatarData(aviso)} (${prazo} ${prazo === 1 ? 'dia' : 'dias'} antes da validade).`;
  }

  ngOnInit() { this.carregar(); }

  ngOnDestroy() { clearTimeout(this.toastTimer); }

  @HostListener('document:keydown.escape')
  fecharModais() {
    if (this.salvando) return;
    this.insumoModalAberto = false;
    this.loteModalAberto = false;
  }

  carregar() {
    this.api.getEstoqueAgrupado().subscribe({
      next: r => {
        this.estoque = r.map(item => this.prepararInsumo(item));
        this.totalBaixo = this.estoque.filter(i => i.estoqueBaixo).length;
        const lotes = this.estoque.flatMap(i => i.lotes);
        this.totalVencendo = lotes.filter(l => l.situacao === 'vencendo').length;
        this.totalVencidos = lotes.filter(l => l.situacao === 'vencido').length;
        this.carregando = false;
      },
      error: err => { this.carregando = false; this.mostrarErro(err, 'Não foi possível carregar o estoque'); }
    });
    this.api.getAlertas().subscribe(r => {
      this.alertas = r;
      this.alertasComFalha = r.filter(a => a.status === 'FALHOU').length;
    });
    if (this.isAdmin) {
      this.api.getDestinatarios().subscribe(r => this.destinatarios = r);
    }
  }

  // ---------------------------------------------------------------- insumos

  novoInsumo() {
    this.insumoForm = this.insumoVazio();
    this.unidadeOriginal = '';
    this.insumoErro = '';
    this.insumoModalAberto = true;
  }

  editarInsumo(item: any) {
    this.insumoForm = {
      id: item.insumoId,
      nome: item.nome,
      unidadeMedida: item.unidadeMedida,
      quantidadeMinima: item.quantidadeMinima
    };
    this.unidadeOriginal = item.unidadeMedida;
    this.insumoErro = '';
    this.insumoModalAberto = true;
  }

  salvarInsumo() {
    const f = this.insumoForm;
    if (!f.nome?.trim()) { this.insumoErro = 'Informe o nome do material.'; return; }
    if (!f.unidadeMedida) { this.insumoErro = 'Escolha a unidade de medida.'; return; }
    if (f.quantidadeMinima == null || f.quantidadeMinima < 0) { this.insumoErro = 'A quantidade mínima deve ser zero ou maior.'; return; }

    const dados = { nome: f.nome.trim(), unidadeMedida: f.unidadeMedida, quantidadeMinima: f.quantidadeMinima };
    const req = f.id ? this.api.updateInsumo(f.id, dados) : this.api.createInsumo(dados);
    this.salvando = true;
    req.subscribe({
      next: () => {
        this.salvando = false;
        this.insumoModalAberto = false;
        this.mostrarSucesso(f.id ? 'Insumo atualizado.' : 'Insumo cadastrado.');
        this.carregar();
      },
      error: err => { this.salvando = false; this.insumoErro = mensagemErro(err, 'Não foi possível salvar o insumo.'); }
    });
  }

  excluirInsumo(item: any) {
    const n = item.lotes.length;
    const detalhe = n > 0 ? `\n\nIsso também remove ${n} lote(s) e o histórico de alertas deste insumo.` : '';
    if (!confirm(`Excluir o insumo "${item.nome}"?${detalhe}\n\nEsta ação não pode ser desfeita.`)) return;
    this.api.deleteInsumo(item.insumoId).subscribe({
      next: () => { this.mostrarSucesso(`Insumo "${item.nome}" excluído.`); this.carregar(); },
      error: err => this.mostrarErro(err, 'Não foi possível excluir o insumo.')
    });
  }

  // ---------------------------------------------------------------- lotes

  novoLote(item: any) {
    this.loteInsumo = item;
    this.loteForm = this.loteVazio();
    this.loteErro = '';
    this.loteModalAberto = true;
  }

  editarLote(item: any, lote: any) {
    this.loteInsumo = item;
    this.loteForm = {
      id: lote.id,
      quantidadeDisponivel: lote.quantidadeDisponivel,
      dataValidade: lote.dataValidade,
      prazoAvisoDias: lote.prazoAvisoDias
    };
    this.loteErro = '';
    this.loteModalAberto = true;
  }

  salvarLote() {
    const f = this.loteForm;
    const qtd = f.quantidadeDisponivel;
    if (qtd == null || qtd < 0 || (!f.id && qtd === 0)) {
      this.loteErro = f.id ? 'A quantidade deve ser zero ou maior.' : 'Informe uma quantidade maior que zero.';
      return;
    }
    if (!f.dataValidade) { this.loteErro = 'Informe a data de validade.'; return; }
    const prazo = f.prazoAvisoDias ?? 20;
    if (prazo < 0 || !Number.isInteger(prazo)) { this.loteErro = 'O prazo de aviso deve ser um número inteiro de dias.'; return; }

    const dados = { quantidadeDisponivel: qtd, dataValidade: f.dataValidade, prazoAvisoDias: prazo };
    const req = f.id ? this.api.updateLote(f.id, dados) : this.api.addLote(this.loteInsumo.insumoId, dados);
    this.salvando = true;
    req.subscribe({
      next: () => {
        this.salvando = false;
        this.loteModalAberto = false;
        this.mostrarSucesso(f.id ? `Lote #${f.id} atualizado.` : 'Entrada de lote registrada.');
        this.carregar();
      },
      error: err => { this.salvando = false; this.loteErro = mensagemErro(err, 'Não foi possível salvar o lote.'); }
    });
  }

  excluirLote(item: any, lote: any) {
    const qtd = formatarNumero(lote.quantidadeDisponivel);
    if (!confirm(`Excluir o lote #${lote.id} de "${item.nome}" (${qtd} ${item.unidadeMedida})?\n\nEsta ação não pode ser desfeita.`)) return;
    this.api.deleteLote(lote.id).subscribe({
      next: () => { this.mostrarSucesso(`Lote #${lote.id} excluído.`); this.carregar(); },
      error: err => this.mostrarErro(err, 'Não foi possível excluir o lote.')
    });
  }

  // ---------------------------------------------------------------- alertas

  adicionarDest() {
    if (!this.novoDest.email?.trim()) return;
    this.api.addDestinatario(this.novoDest).subscribe({
      next: () => { this.novoDest = { email: '', ativo: true }; this.mostrarSucesso('Destinatário adicionado.'); this.carregar(); },
      error: err => this.mostrarErro(err, 'Não foi possível adicionar o destinatário.')
    });
  }

  removerDest(d: any) {
    if (!confirm(`Remover ${d.email} dos destinatários de alerta?`)) return;
    this.api.deleteDestinatario(d.id).subscribe({
      next: () => { this.mostrarSucesso('Destinatário removido.'); this.carregar(); },
      error: err => this.mostrarErro(err, 'Não foi possível remover o destinatário.')
    });
  }

  verificarAgora() {
    this.api.verificarAlertas().subscribe({
      next: () => { this.mostrarSucesso('Verificação de estoque concluída.'); this.carregar(); },
      error: err => this.mostrarErro(err, 'Não foi possível verificar o estoque.')
    });
  }

  reenviar(id: number) {
    this.api.reenviarAlerta(id).subscribe({
      next: a => {
        if (a?.status === 'ENVIADO') this.mostrarSucesso('Alerta reenviado.');
        else this.toastMsg('O envio falhou novamente. Verifique o servidor de e-mail.', 'erro');
        this.carregar();
      },
      error: err => this.mostrarErro(err, 'Não foi possível reenviar o alerta.')
    });
  }

  // ---------------------------------------------------------------- helpers

  private prepararInsumo(item: any) {
    const lotes = (item.lotes ?? []).map((l: any) => {
      const situacao = situacaoDoLote(l, this.hoje);
      return {
        ...l,
        situacao,
        rotulo: ROTULO_SITUACAO[situacao],
        textoValidade: textoValidade(l.dataValidade),
        textoAviso: textoAviso(l, situacao)
      };
    });
    const falta = Number(item.quantidadeMinima) - Number(item.quantidadeDisponivel);
    const dicaReposicao = falta > 0
      ? `Faltam ${formatarNumero(falta)} ${item.unidadeMedida} para atingir o mínimo. Registre uma entrada de lote.`
      : 'O disponível está exatamente no mínimo. Registre uma entrada de lote.';
    const validos = lotes.filter((l: any) => l.situacao !== 'vencido');
    const proximo = validos.length
      ? validos.reduce((a: any, b: any) => (b.dataValidade < a.dataValidade ? b : a))
      : null;
    return {
      ...item,
      lotes,
      dicaReposicao,
      temVencido: lotes.some((l: any) => l.situacao === 'vencido'),
      proximoVencimento: proximo ? { data: proximo.dataValidade, vencendo: proximo.situacao === 'vencendo' } : null
    };
  }

  private insumoVazio() {
    return { id: null, nome: '', unidadeMedida: 'un', quantidadeMinima: 5 as number | null };
  }

  private loteVazio() {
    return { id: null, quantidadeDisponivel: null as number | null, dataValidade: '', prazoAvisoDias: 20 as number | null };
  }

  private mostrarSucesso(texto: string) { this.toastMsg(texto, 'sucesso'); }

  private mostrarErro(err: any, padrao: string) { this.toastMsg(mensagemErro(err, padrao), 'erro'); }

  private toastMsg(texto: string, tipo: 'sucesso' | 'erro') {
    clearTimeout(this.toastTimer);
    this.toast = { texto, tipo };
    this.toastTimer = setTimeout(() => this.toast = null, tipo === 'erro' ? 6000 : 3500);
  }
}

// ------------------------------------------------------------------ pure helpers

function isoHoje(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatarData(d: Date): string {
  return d.toLocaleDateString('pt-BR');
}

function formatarNumero(n: number | string): string {
  return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
}

function diasAte(iso: string): number {
  return Math.round((parseIso(iso).getTime() - parseIso(isoHoje()).getTime()) / 86_400_000);
}

function situacaoDoLote(lote: any, hoje: string): SituacaoLote {
  if (lote.dataValidade < hoje) return 'vencido';
  if (lote.dataAviso && lote.dataAviso <= hoje) return 'vencendo';
  return 'valido';
}

function textoValidade(iso: string): string {
  const d = diasAte(iso);
  if (d === -1) return 'venceu ontem';
  if (d < 0) return `venceu há ${-d} dias`;
  if (d === 0) return 'vence hoje';
  if (d === 1) return 'vence amanhã';
  if (d < 60) return `em ${d} dias`;
  return `em ~${Math.round(d / 30)} meses`;
}

function textoAviso(lote: any, situacao: SituacaoLote): string {
  if (situacao === 'vencido') return 'não conta no disponível';
  if (!lote.dataAviso) return '';
  const data = formatarData(parseIso(lote.dataAviso));
  return situacao === 'vencendo' ? `alerta desde ${data}` : `alerta a partir de ${data}`;
}

function mensagemErro(err: any, padrao: string): string {
  if (err?.status === 403) return 'Seu perfil não tem permissão para esta ação.';
  return err?.error?.message || padrao;
}
