import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-estoque',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-header">
      <h1>Estoque de Insumos & Alertas</h1>
      <div style="display:flex; gap:8px;">
        <button class="btn" [class.btn-primary]="tab==='estoque'" [class.btn-secondary]="tab!=='estoque'" (click)="tab='estoque'">Estoque Agrupado & Lotes</button>
        <button class="btn" [class.btn-primary]="tab==='alertas'" [class.btn-secondary]="tab!=='alertas'" (click)="tab='alertas'">Alertas & E-mails</button>
      </div>
    </div>

    <div *ngIf="tab === 'estoque'">
      <div class="card" style="margin-bottom: 16px;">
        <h4 style="margin-bottom:10px;">Cadastrar Novo Insumo</h4>
        <div class="form-grid">
          <div class="form-group"><label>Nome do Material *</label><input [(ngModel)]="novoInsumo.nome"></div>
          <div class="form-group"><label>Unidade (g, ml, caixa, un) *</label><input [(ngModel)]="novoInsumo.unidadeMedida"></div>
          <div class="form-group"><label>Qtd. Mínima *</label><input type="number" step="0.001" [(ngModel)]="novoInsumo.quantidadeMinima"></div>
          <div class="form-group" style="justify-content:flex-end;"><button class="btn btn-primary" (click)="criarInsumo()">+ Cadastrar Insumo</button></div>
        </div>
      </div>

      <div *ngFor="let item of estoque" class="card" style="margin-bottom: 14px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px;">
          <div>
            <strong style="font-size:16px;">{{ item.nome }}</strong>
            <span class="badge" [class.badge-danger]="item.estoqueBaixo" [class.badge-success]="!item.estoqueBaixo" style="margin-left:10px;">
              {{ item.estoqueBaixo ? 'ESTOQUE BAIXO' : 'NORMAL' }}
            </span>
            <div style="font-size:12px; color:var(--muted); margin-top:4px;">
              Disponível (lotes válidos): <strong>{{ item.quantidadeDisponivel }} {{ item.unidadeMedida }}</strong> |
              Mínimo configurado: <strong>{{ item.quantidadeMinima }} {{ item.unidadeMedida }}</strong>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" (click)="abrirModalLote(item)">+ Adicionar Lote</button>
        </div>

        <table *ngIf="item.lotes?.length">
          <thead><tr><th>Lote</th><th>Quantidade</th><th>Validade</th><th>Data de Aviso</th><th>Ações</th></tr></thead>
          <tbody>
            <tr *ngFor="let l of item.lotes">
              <td>#{{ l.id }}</td>
              <td>{{ l.quantidadeDisponivel }} {{ item.unidadeMedida }}</td>
              <td>{{ l.dataValidade | date:'dd/MM/yyyy' }}</td>
              <td>{{ l.dataAviso | date:'dd/MM/yyyy' }} ({{ l.prazoAvisoDias }}d antes)</td>
              <td>
                <button class="btn btn-secondary btn-sm" (click)="ajustarQuantidade(l)">Ajustar Qtd.</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- TAB ALERTAS -->
    <div *ngIf="tab === 'alertas'">
      <div *ngIf="auth.hasRole('ADMIN')" class="card" style="margin-bottom:16px;">
        <h4 style="margin-bottom:10px;">Destinatários de E-mail para Alertas</h4>
        <div class="form-grid">
          <div class="form-group"><label>E-mail *</label><input type="email" [(ngModel)]="novoDest.email" placeholder="responsavel@clinica.com"></div>
          <div class="form-group" style="justify-content:flex-end;"><button class="btn btn-primary" (click)="adicionarDest()">Adicionar Destinatário</button></div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <span *ngFor="let d of destinatarios" class="badge badge-info">
            {{ d.email }}
            <button (click)="removerDest(d.id)" style="border:none; background:none; cursor:pointer; margin-left:4px;">✕</button>
          </span>
        </div>
      </div>

      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h3>Histórico de Alertas Enviados</h3>
          <button class="btn btn-secondary btn-sm" (click)="verificarAgora()">Verificar Estoque Agora</button>
        </div>
        <table>
          <thead><tr><th>Data/Hora</th><th>Insumo</th><th>Destinatário</th><th>Disp. / Mín.</th><th>Status</th><th>Tentativas</th><th>Ação</th></tr></thead>
          <tbody>
            <tr *ngFor="let al of alertas">
              <td>{{ al.dataHora | date:'dd/MM/yyyy HH:mm' }}</td>
              <td><strong>{{ al.insumo?.nome }}</strong></td>
              <td>{{ al.destinatario?.email }}</td>
              <td>{{ al.quantidadeDisponivel }} / {{ al.quantidadeMinima }}</td>
              <td>
                <span class="badge"
                  [class.badge-success]="al.status === 'ENVIADO'"
                  [class.badge-danger]="al.status === 'FALHOU'"
                  [class.badge-warning]="al.status === 'PENDENTE'">
                  {{ al.status }}
                </span>
              </td>
              <td>{{ al.tentativas }}</td>
              <td>
                <button *ngIf="al.status !== 'ENVIADO'" class="btn btn-primary btn-sm" (click)="reenviar(al.id)">Reenviar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL LOTE -->
    <div *ngIf="showModalLote" class="modal-backdrop">
      <div class="modal-content">
        <h2>Novo Lote — {{ insumoSelecionado?.nome }}</h2>
        <div class="form-grid">
          <div class="form-group"><label>Quantidade (fracionária) *</label><input type="number" step="0.001" [(ngModel)]="loteForm.quantidadeDisponivel"></div>
          <div class="form-group"><label>Data de Validade *</label><input type="date" [(ngModel)]="loteForm.dataValidade"></div>
          <div class="form-group"><label>Prazo Aviso (dias antes, padrão 20)</label><input type="number" [(ngModel)]="loteForm.prazoAvisoDias"></div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-secondary" (click)="showModalLote = false">Cancelar</button>
          <button class="btn btn-primary" (click)="salvarLote()">Salvar Lote</button>
        </div>
      </div>
    </div>
  `
})
export class EstoqueComponent implements OnInit {
  tab: 'estoque' | 'alertas' = 'estoque';
  estoque: any[] = [];
  alertas: any[] = [];
  destinatarios: any[] = [];

  novoInsumo = { nome: '', unidadeMedida: 'un', quantidadeMinima: 5 };
  novoDest = { email: '', ativo: true };
  showModalLote = false;
  insumoSelecionado: any = null;
  loteForm = { quantidadeDisponivel: 1, dataValidade: '', prazoAvisoDias: 20 };

  constructor(private api: ApiService, public auth: AuthService) {}

  ngOnInit() { this.carregar(); }

  carregar() {
    this.api.getEstoqueAgrupado().subscribe(r => this.estoque = r);
    this.api.getAlertas().subscribe(r => this.alertas = r);
    if (this.auth.hasRole('ADMIN')) {
      this.api.getDestinatarios().subscribe(r => this.destinatarios = r);
    }
  }

  criarInsumo() {
    if (!this.novoInsumo.nome) return;
    this.api.createInsumo(this.novoInsumo).subscribe(() => {
      this.novoInsumo = { nome: '', unidadeMedida: 'un', quantidadeMinima: 5 };
      this.carregar();
    });
  }

  abrirModalLote(item: any) {
    this.insumoSelecionado = item;
    this.loteForm = { quantidadeDisponivel: 1, dataValidade: '', prazoAvisoDias: 20 };
    this.showModalLote = true;
  }

  salvarLote() {
    this.api.addLote(this.insumoSelecionado.insumoId, this.loteForm).subscribe(() => {
      this.showModalLote = false;
      this.carregar();
    });
  }

  ajustarQuantidade(lote: any) {
    const val = prompt('Nova quantidade disponível:', String(lote.quantidadeDisponivel));
    if (val === null) return;
    this.api.updateLote(lote.id, { quantidadeDisponivel: parseFloat(val) }).subscribe(() => this.carregar());
  }

  adicionarDest() {
    if (!this.novoDest.email) return;
    this.api.addDestinatario(this.novoDest).subscribe(() => {
      this.novoDest = { email: '', ativo: true };
      this.carregar();
    });
  }

  removerDest(id: number) {
    this.api.deleteDestinatario(id).subscribe(() => this.carregar());
  }

  verificarAgora() {
    this.api.verificarAlertas().subscribe(() => this.carregar());
  }

  reenviar(id: number) {
    this.api.reenviarAlerta(id).subscribe(() => this.carregar());
  }
}
