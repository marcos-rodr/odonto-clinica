import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Observable, catchError, forkJoin, of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { IconComponent } from '../shared/icon.component';

interface DiaSemana { iso: string; rotulo: string; dia: number; total: number; altura: number; hoje: boolean; }
interface NivelEstoque {
  id: number; nome: string; unidade: string; disponivel: number; minimo: number;
  baixo: boolean; preenchimento: number; marcador: number;
}

const STATUS: Record<string, { rotulo: string; classe: string }> = {
  AGENDADO: { rotulo: 'Agendado', classe: 'badge-info' },
  REALIZADO: { rotulo: 'Realizado', classe: 'badge-success' },
  CANCELADO: { rotulo: 'Cancelado', classe: 'badge-neutral' }
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <header class="page-header">
      <div>
        <h1>Visão geral</h1>
        <p class="data-hoje">{{ agora | date:"EEEE, d 'de' MMMM 'de' y" }}</p>
      </div>
      <a routerLink="/agenda" class="btn btn-primary"><app-icon name="plus" [size]="16" [stroke]="2.25" /> Novo agendamento</a>
    </header>

    <!-- KPIs: each figure comes straight from the API; "—" means the source is unavailable for this profile -->
    <section class="kpis" aria-label="Indicadores">
      <a class="kpi" routerLink="/agenda">
        <span class="kpi-rotulo">Consultas hoje</span>
        <span class="kpi-valor tabular">{{ carregando ? '—' : consultasHoje.length }}</span>
        <span class="kpi-contexto">{{ contextoConsultas }}</span>
      </a>
      <a class="kpi" routerLink="/pacientes">
        <span class="kpi-rotulo">Pacientes</span>
        <span class="kpi-valor tabular">{{ totalPacientes ?? '—' }}</span>
        <span class="kpi-contexto">{{ novosPacientes === null ? 'Dados indisponíveis' : '+' + novosPacientes + ' nos últimos 30 dias' }}</span>
      </a>
      <a class="kpi" routerLink="/tratamentos">
        <span class="kpi-rotulo">Tratamentos em andamento</span>
        <span class="kpi-valor tabular">{{ tratamentosAtivos ?? '—' }}</span>
        <span class="kpi-contexto">{{ totalTratamentos === null ? 'Dados indisponíveis' : 'de ' + totalTratamentos + ' cadastrados' }}</span>
      </a>
      <a class="kpi" routerLink="/estoque">
        <span class="kpi-rotulo">Insumos abaixo do mínimo</span>
        <span class="kpi-valor tabular" [class.kpi-perigo]="(insumosBaixos ?? 0) > 0">{{ insumosBaixos ?? '—' }}</span>
        <span class="kpi-contexto">{{ lotesVencendo.length }} {{ lotesVencendo.length === 1 ? 'lote vence' : 'lotes vencem' }} em breve</span>
      </a>
    </section>

    <div class="grade">
      <!-- Agenda de hoje -->
      <section class="card painel painel-largo">
        <header class="painel-head">
          <h2>Agenda de hoje</h2>
          <a routerLink="/agenda" class="link-sutil">Abrir agenda</a>
        </header>
        <ol *ngIf="consultasHoje.length; else semConsultas" class="agenda">
          <li *ngFor="let c of consultasHoje" class="consulta" [class.consulta-cancelada]="c.status === 'CANCELADO'">
            <span class="consulta-hora tabular">
              {{ c.dataHoraInicio | date:'HH:mm' }}<span class="consulta-fim">–{{ c.dataHoraFim | date:'HH:mm' }}</span>
            </span>
            <span class="consulta-info">
              <strong>{{ c.paciente?.nome }}</strong>
              <span>{{ c.dentista?.nome }} · {{ c.clinica?.nome }}</span>
            </span>
            <span class="consulta-status">
              <span *ngIf="emAndamento(c)" class="badge badge-warning">Agora</span>
              <span class="badge" [ngClass]="status(c).classe">{{ status(c).rotulo }}</span>
            </span>
          </li>
        </ol>
        <ng-template #semConsultas>
          <div class="empty-state">{{ carregando ? 'Carregando agenda…' : 'Nenhuma consulta marcada para hoje.' }}</div>
        </ng-template>
      </section>

      <!-- Próximos 7 dias -->
      <section class="card painel">
        <header class="painel-head">
          <h2>Próximos 7 dias</h2>
          <span class="painel-nota tabular">{{ totalSemana }} {{ totalSemana === 1 ? 'consulta' : 'consultas' }}</span>
        </header>
        <div class="barras" role="list" [attr.aria-label]="'Consultas por dia nos próximos 7 dias'">
          <div *ngFor="let d of semana" class="barra-col" role="listitem"
               [attr.aria-label]="d.rotulo + ' ' + d.dia + ': ' + d.total + (d.total === 1 ? ' consulta' : ' consultas')">
            <span class="barra-trilho">
              <span class="barra-valor tabular" [class.barra-zero]="d.total === 0">{{ d.total }}</span>
              <span class="barra" [class.barra-hoje]="d.hoje" [style.height]="'calc((100% - 24px) * ' + d.altura / 100 + ')'"></span>
            </span>
            <span class="barra-dia" [class.barra-dia-hoje]="d.hoje">{{ d.rotulo }}<br><span class="tabular">{{ d.dia }}</span></span>
          </div>
        </div>
        <p class="painel-rodape">Não inclui consultas canceladas.</p>
      </section>

      <!-- Níveis de estoque -->
      <section class="card painel painel-largo">
        <header class="painel-head">
          <h2>Níveis de estoque</h2>
          <a routerLink="/estoque" class="link-sutil">Ver estoque</a>
        </header>
        <ul *ngIf="niveis.length; else semInsumos" class="niveis">
          <li *ngFor="let n of niveis" class="nivel">
            <span class="nivel-nome" [title]="n.nome">{{ n.nome }}</span>
            <span class="nivel-trilho" [attr.aria-label]="n.nome + ': ' + fmt(n.disponivel) + ' de mínimo ' + fmt(n.minimo) + ' ' + n.unidade">
              <span class="nivel-barra" [class.nivel-baixo]="n.baixo" [style.width.%]="n.preenchimento"></span>
              <span class="nivel-minimo" [style.left.%]="n.marcador"></span>
            </span>
            <span class="nivel-valor tabular" [class.nivel-valor-baixo]="n.baixo">
              {{ fmt(n.disponivel) }} <small>/ mín. {{ fmt(n.minimo) }} {{ n.unidade }}</small>
            </span>
          </li>
        </ul>
        <p *ngIf="niveis.length" class="painel-rodape">
          <span class="legenda-minimo" aria-hidden="true"></span> marca o mínimo configurado; em vermelho, insumos no mínimo ou abaixo.
        </p>
        <ng-template #semInsumos>
          <div class="empty-state">{{ carregando ? 'Carregando estoque…' : 'Nenhum insumo cadastrado.' }}</div>
        </ng-template>
      </section>

      <!-- Validade -->
      <section class="card painel">
        <header class="painel-head">
          <h2>Validade dos lotes</h2>
        </header>
        <ul *ngIf="lotesVencendo.length; else semVencendo" class="lotes">
          <li *ngFor="let l of lotesVencendo" class="lote">
            <span class="lote-info">
              <strong>{{ l.insumo?.nome }}</strong>
              <span class="tabular">Lote #{{ l.id }} · {{ fmt(l.quantidadeDisponivel) }} {{ l.insumo?.unidadeMedida }}</span>
            </span>
            <span class="lote-prazo tabular">{{ prazo(l.dataValidade) }}</span>
          </li>
        </ul>
        <ng-template #semVencendo>
          <div class="empty-state">{{ carregando ? 'Carregando…' : 'Nenhum lote perto do vencimento.' }}</div>
        </ng-template>
        <a *ngIf="lotesVencidos > 0" routerLink="/estoque" class="aviso-vencidos">
          <app-icon name="triangle-alert" [size]="16" />
          {{ lotesVencidos }} {{ lotesVencidos === 1 ? 'lote vencido ainda tem' : 'lotes vencidos ainda têm' }} saldo no estoque
        </a>
      </section>
    </div>
  `,
  styles: [`
    .data-hoje { margin-top: 2px; color: var(--muted); font-size: 13px; }
    .data-hoje::first-letter { text-transform: uppercase; }

    /* KPIs */
    .kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin-bottom: 18px; }
    .kpi {
      display: flex; flex-direction: column; gap: 2px; padding: 18px 20px;
      background: var(--surface); border: 1px solid var(--border); border-radius: 12px; box-shadow: var(--shadow-1);
      color: inherit; text-decoration: none;
      transition: border-color .15s ease, transform .1s ease;
    }
    .kpi:hover { border-color: var(--border-strong); }
    .kpi:active { transform: scale(0.99); }
    .kpi:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
    .kpi-rotulo { font-size: 11.5px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--muted); }
    .kpi-valor { margin-top: 6px; font-family: var(--font-display); font-size: 36px; font-weight: 600; line-height: 1.05; letter-spacing: -0.02em; }
    .kpi-perigo { color: var(--danger); }
    .kpi-contexto { font-size: 12.5px; color: var(--muted); }

    /* Panels */
    .grade { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: 18px; }
    .painel { display: flex; flex-direction: column; min-width: 0; }
    .painel-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .painel-head h2 { font-size: 16px; }
    .painel-nota { font-size: 12.5px; color: var(--muted); }
    .painel-rodape { margin-top: auto; padding-top: 12px; font-size: 12px; color: var(--muted); }
    .link-sutil { font-size: 12.5px; font-weight: 600; color: var(--primary-dark); text-decoration: none; }
    .link-sutil:hover { text-decoration: underline; }

    /* Agenda */
    .agenda { list-style: none; display: flex; flex-direction: column; }
    .consulta {
      display: grid; grid-template-columns: 104px minmax(0, 1fr) auto; align-items: center; gap: 14px;
      padding: 11px 4px; border-bottom: 1px solid var(--border);
    }
    .consulta:last-child { border-bottom: 0; }
    .consulta-hora { font-family: var(--font-display); font-size: 16px; font-weight: 600; }
    .consulta-fim { font-size: 13px; font-weight: 500; color: var(--muted); }
    .consulta-info { display: flex; flex-direction: column; min-width: 0; }
    .consulta-info strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .consulta-info span { font-size: 12.5px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .consulta-status { display: flex; gap: 6px; }
    .consulta-cancelada .consulta-hora, .consulta-cancelada strong { color: var(--muted); text-decoration: line-through; }

    /* 7-day bars: direct labels, no gridlines */
    .barras { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; align-items: end; height: 190px; }
    .barra-col { display: flex; flex-direction: column; align-items: center; gap: 6px; height: 100%; }
    .barra-valor { font-family: var(--font-display); font-size: 14px; font-weight: 600; }
    .barra-zero { color: var(--muted); font-weight: 500; }
    .barra-trilho { flex: 1; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; }
    .barra {
      width: min(100%, 30px); min-height: 3px; border-radius: 6px 6px 2px 2px;
      background: var(--primary-soft); transform-origin: bottom;
      animation: crescer .5s cubic-bezier(.2, .8, .2, 1) both;
    }
    .barra-hoje { background: var(--primary); }
    .barra-dia { font-size: 11.5px; line-height: 1.3; color: var(--muted); text-align: center; }
    .barra-dia-hoje { color: var(--text); font-weight: 700; }
    @keyframes crescer { from { transform: scaleY(0); } to { transform: scaleY(1); } }

    /* Stock bullet bars */
    .niveis { list-style: none; display: flex; flex-direction: column; gap: 12px; }
    .nivel { display: grid; grid-template-columns: minmax(120px, 1.1fr) minmax(0, 2fr) minmax(150px, auto); align-items: center; gap: 14px; }
    .nivel-nome { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .nivel-trilho { position: relative; height: 10px; border-radius: 999px; background: var(--surface-3); }
    .nivel-barra {
      position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: var(--primary);
      transform-origin: left; animation: encher .5s cubic-bezier(.2, .8, .2, 1) both;
    }
    .nivel-baixo { background: var(--danger); }
    .nivel-minimo { position: absolute; top: -4px; bottom: -4px; width: 2px; margin-left: -1px; border-radius: 1px; background: var(--text); }
    .nivel-valor { font-weight: 600; text-align: right; white-space: nowrap; }
    .nivel-valor small { font-size: 12px; font-weight: 500; color: var(--muted); }
    .nivel-valor-baixo { color: var(--danger); }
    .legenda-minimo { display: inline-block; width: 2px; height: 11px; margin-right: 4px; vertical-align: -1px; background: var(--text); }
    @keyframes encher { from { transform: scaleX(0); } to { transform: scaleX(1); } }

    /* Expiry list */
    .lotes { list-style: none; display: flex; flex-direction: column; }
    .lote { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border); }
    .lote:last-child { border-bottom: 0; }
    .lote-info { display: flex; flex-direction: column; min-width: 0; }
    .lote-info span { font-size: 12.5px; color: var(--muted); }
    .lote-prazo { font-family: var(--font-display); font-weight: 600; color: var(--warning); white-space: nowrap; }
    .aviso-vencidos {
      display: flex; align-items: center; gap: 8px; margin-top: 14px; padding: 10px 12px;
      border-radius: 8px; background: var(--danger-bg); color: var(--danger);
      font-size: 12.5px; font-weight: 600; text-decoration: none;
    }

    @media (max-width: 1080px) {
      .grade { grid-template-columns: minmax(0, 1fr); }
    }
    @media (max-width: 560px) {
      .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .kpi { padding: 14px; }
      .kpi-valor { font-size: 28px; }
      .kpi-rotulo { font-size: 10.5px; }
      .consulta { grid-template-columns: 1fr; gap: 4px; }
      .nivel { grid-template-columns: 1fr; gap: 6px; }
      .nivel-valor { text-align: left; }
    }
  `]
})
export class DashboardComponent implements OnInit {
  readonly agora = new Date();
  carregando = true;

  consultasHoje: any[] = [];
  semana: DiaSemana[] = [];
  totalSemana = 0;
  totalPacientes: number | null = null;
  novosPacientes: number | null = null;
  tratamentosAtivos: number | null = null;
  totalTratamentos: number | null = null;
  insumosBaixos: number | null = null;
  niveis: NivelEstoque[] = [];
  lotesVencendo: any[] = [];
  lotesVencidos = 0;

  constructor(private api: ApiService) {}

  get contextoConsultas(): string {
    if (this.carregando) return 'Carregando…';
    const pendentes = this.consultasHoje.filter(c => c.status === 'AGENDADO' && new Date(c.dataHoraInicio) > this.agora);
    if (pendentes.length) return `Próxima às ${hora(pendentes[0].dataHoraInicio)}`;
    const realizadas = this.consultasHoje.filter(c => c.status === 'REALIZADO').length;
    if (!this.consultasHoje.length) return 'Agenda livre';
    return `${realizadas} ${realizadas === 1 ? 'realizada' : 'realizadas'}, nenhuma pendente`;
  }

  ngOnInit() {
    const seguro = <T>(obs: Observable<T>) => obs.pipe(catchError(() => of(null)));
    forkJoin({
      agendamentos: seguro(this.api.getAgendamentos()),
      pacientes: seguro(this.api.getPacientes()),
      tratamentos: seguro(this.api.getTratamentos()),
      estoque: seguro(this.api.getEstoqueAgrupado()),
      vencendo: seguro(this.api.getLotesVencendo())
    }).subscribe(r => {
      this.montarAgenda(r.agendamentos ?? []);
      if (r.pacientes) {
        const limite = Date.now() - 30 * 86_400_000;
        this.totalPacientes = r.pacientes.length;
        this.novosPacientes = r.pacientes.filter(p => p.criadoEm && new Date(p.criadoEm).getTime() >= limite).length;
      }
      if (r.tratamentos) {
        this.totalTratamentos = r.tratamentos.length;
        this.tratamentosAtivos = r.tratamentos.filter(t => t.status === 'EM_ANDAMENTO').length;
      }
      if (r.estoque) this.montarEstoque(r.estoque);
      this.lotesVencendo = [...(r.vencendo ?? [])].sort((a, b) => a.dataValidade.localeCompare(b.dataValidade));
      this.carregando = false;
    });
  }

  status(c: any) { return STATUS[c.status] ?? { rotulo: c.status, classe: 'badge-neutral' }; }

  emAndamento(c: any): boolean {
    const t = this.agora.getTime();
    return c.status === 'AGENDADO' && new Date(c.dataHoraInicio).getTime() <= t && t < new Date(c.dataHoraFim).getTime();
  }

  prazo(iso: string): string {
    const d = diasAte(iso);
    if (d <= 0) return 'vence hoje';
    return d === 1 ? 'amanhã' : `${d} dias`;
  }

  fmt(n: number | string): string {
    return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 3 });
  }

  private montarAgenda(todos: any[]) {
    const hoje = isoLocal(this.agora);
    this.consultasHoje = todos
      .filter(a => (a.dataHoraInicio ?? '').slice(0, 10) === hoje)
      .sort((a, b) => a.dataHoraInicio.localeCompare(b.dataHoraInicio));

    const ativos = todos.filter(a => a.status !== 'CANCELADO');
    const dias = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(this.agora.getFullYear(), this.agora.getMonth(), this.agora.getDate() + i);
      const iso = isoLocal(d);
      return {
        iso,
        rotulo: i === 0 ? 'Hoje' : d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
        dia: d.getDate(),
        total: ativos.filter(a => (a.dataHoraInicio ?? '').slice(0, 10) === iso).length,
        hoje: i === 0
      };
    });
    const max = Math.max(1, ...dias.map(d => d.total));
    this.semana = dias.map(d => ({ ...d, altura: (d.total / max) * 100 }));
    this.totalSemana = dias.reduce((s, d) => s + d.total, 0);
  }

  private montarEstoque(itens: any[]) {
    const hoje = isoLocal(this.agora);
    this.insumosBaixos = itens.filter(i => i.estoqueBaixo).length;
    this.lotesVencidos = itens.flatMap(i => i.lotes ?? [])
      .filter((l: any) => l.dataValidade < hoje && Number(l.quantidadeDisponivel) > 0).length;
    this.niveis = itens
      .map(i => {
        const disponivel = Number(i.quantidadeDisponivel);
        const minimo = Number(i.quantidadeMinima);
        const escala = Math.max(disponivel, minimo * 2) || 1;
        return {
          id: i.insumoId, nome: i.nome, unidade: i.unidadeMedida, disponivel, minimo, baixo: !!i.estoqueBaixo,
          preenchimento: Math.min(100, (disponivel / escala) * 100),
          marcador: Math.min(100, (minimo / escala) * 100)
        };
      })
      // most critical first: lowest available/minimum ratio
      .sort((a, b) => ratio(a) - ratio(b))
      .slice(0, 6);
  }
}

function ratio(n: NivelEstoque) { return n.minimo > 0 ? n.disponivel / n.minimo : Number.POSITIVE_INFINITY; }

function isoLocal(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hora(iso: string): string {
  return new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function diasAte(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  const hoje = new Date();
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime()) / 86_400_000);
}
