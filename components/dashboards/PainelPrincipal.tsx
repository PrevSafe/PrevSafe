'use client';

import React, { useMemo } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import type { Client, ServiceOrder } from '@/types';
import { diasAte, FUSO_PADRAO } from '@/lib/datas';
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  Clock,
  FileText,
  Info,
  Plus,
  Search,
  ShieldCheck,
  Timer,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Botao,
  CabecalhoDePagina,
  Contagem,
  Estado,
  type TomDeEstado,
} from '@/components/ui/CabecalhoDePagina';

/**
 * Painel do dia.
 *
 * Substitui a tela que era, ao mesmo tempo, um resumo executivo, um cadastro
 * de empresa e uma vitrine de graficos. A pergunta que ela responde agora e
 * uma so: "o que eu preciso fazer hoje?".
 *
 * A ordem e deliberada:
 *
 *   1. EXCECOES. O que passou do prazo ou pede decisao hoje, antes de
 *      qualquer numero. Zero excecao tambem e uma resposta, e aparece.
 *   2. NUMEROS. Quatro, com variacao contra o periodo anterior, para o
 *      usuario saber se o mes esta melhor ou pior que o passado.
 *   3. FILA. As pendencias concretas, da mais urgente para a menos, cada uma
 *      com o caminho para resolver.
 *   4. AGENDA e ATALHOS na coluna da direita.
 *
 * O que saiu: CNPJ, CNAE e grau de risco da empresa em uso. Sao dados de
 * cadastro, uteis uma vez, e ocupavam metade da tela todo dia. Continuam no
 * cadastro do cliente e no subtitulo desta pagina, que diz de qual empresa se
 * trata.
 */

type ItemDaFila = {
  id: string;
  titulo: string;
  detalhe: string;
  quando: string;
  tom: TomDeEstado;
  /** Prazo em dias ate vencer; negativo = vencido. Ordena a fila. */
  dias: number;
  rotuloAcao: string;
  irPara: () => void;
};

const nomeDoCliente = (clients: Client[], id?: string) => {
  const c = clients.find((x) => x.id === id);
  return c ? c.trade_name || c.legal_name : 'Empresa não identificada';
};

/** Situacao de uma OS nos cinco estados que o sistema usa na tela. */
export function estadoDaOS(os: ServiceOrder, hojeISO: string): { rotulo: string; tom: TomDeEstado } {
  if (os.status === 'COMPLETED' || os.status === 'ACCEPTED') return { rotulo: 'Concluída', tom: 'ok' };
  if (os.status === 'CANCELLED') return { rotulo: 'Cancelada', tom: 'neutro' };
  if (os.status === 'WAITING_CLIENT') return { rotulo: 'Aguardando cliente', tom: 'info' };
  if (os.status === 'REWORK') return { rotulo: 'Retrabalho', tom: 'atraso' };
  const vencida = os.due_date && String(os.due_date).slice(0, 10) < hojeISO;
  if (vencida) return { rotulo: 'Vencida', tom: 'atraso' };
  if (os.status === 'IN_PROGRESS' || os.status === 'READY' || os.status === 'SCHEDULED')
    return { rotulo: 'Em execução', tom: 'atencao' };
  if (os.status === 'DELIVERED' || os.status === 'WAITING_ACCEPTANCE')
    return { rotulo: 'Aguardando aceite', tom: 'info' };
  return { rotulo: 'Planejada', tom: 'neutro' };
}

/** Texto curto de prazo: "vence hoje", "em 3 dias", "vencida há 2 dias". */
export function prazoEmTexto(dias: number | null): string {
  if (dias === null) return 'sem prazo';
  if (dias === 0) return 'vence hoje';
  if (dias === 1) return 'vence amanhã';
  if (dias > 0) return `em ${dias} dias`;
  if (dias === -1) return 'vencida há 1 dia';
  return `vencida há ${Math.abs(dias)} dias`;
}

export function PainelPrincipal({ onNavigate }: { onNavigate: (view: string) => void }) {
  const {
    clients = [],
    units = [],
    serviceOrders = [],
    requests = [],
    esocialEvents = [],
    employees = [],
    pgrActionPlan = [],
    integrationTrainings = [],
    transactions = [],
    activeClientId,
    abrirLocalizarEmpresas,
  } = usePrevSafe();

  const hojeISO = new Date().toISOString().slice(0, 10);
  const mesISO = hojeISO.slice(0, 7);

  const hojePorExtenso = new Intl.DateTimeFormat('pt-BR', {
    timeZone: FUSO_PADRAO,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const ativos = (clients || []).filter((c) => c?.status === 'ACTIVE');

  /**
   * A empresa em uso e a mesma da barra do topo e do menu: a escolhida em
   * "Localizar empresas" ou, sem escolha, a primeira ativa. O painel diz qual
   * e no cabecalho e quantas existem ("1 de 2"), porque com seis empresas
   * cadastradas os numeros de uma soa como se fossem de todas.
   *
   * O que nao se faz mais: somar as empresas num modo "todas" sem dizer. O
   * sistema inteiro (unidades, GHE, trabalhadores, laudos) e por empresa;
   * somar aqui seria a unica tela com outro criterio.
   */
  const empresa = activeClientId ? ativos.find((c) => c.id === activeClientId) : ativos[0];
  const unidadesDaEmpresa = empresa ? (units || []).filter((u) => u.client_id === empresa.id) : [];

  /** Recorte: o painel fala da empresa em uso, quando ha uma escolhida. */
  const daEmpresa = <T extends { client_id?: string }>(lista: T[]): T[] =>
    activeClientId ? lista.filter((x) => x.client_id === activeClientId) : lista;

  const ordens = daEmpresa(serviceOrders || []);
  const pendencias = daEmpresa(requests || []);
  const eventos = daEmpresa(esocialEvents || []);
  const trabalhadores = daEmpresa(employees || []);
  const planos = daEmpresa(pgrActionPlan || []);
  const treinamentos = daEmpresa(integrationTrainings || []);
  const financeiro = daEmpresa(transactions || []);
  const clientes = (clients || []) as Client[];

  const osAbertas = ordens.filter(
    (o) => o.status !== 'COMPLETED' && o.status !== 'CANCELLED' && o.status !== 'ACCEPTED'
  );
  const osVencidas = osAbertas.filter((o) => o.due_date && String(o.due_date).slice(0, 10) < hojeISO);
  const pendenciasAbertas = pendencias.filter((r) => r.status === 'OPEN');
  const esocialPendente = eventos.filter(
    (e) => e.status === 'DRAFT' || e.status === 'VALIDATED' || e.status === 'READY_TO_SEND' || e.status === 'REJECTED'
  );
  const esocialRejeitado = eventos.filter((e) => e.status === 'REJECTED');

  const examesVencendo = trabalhadores
    .filter((e) => {
      if (e.status && e.status !== 'ACTIVE') return false;
      const d = diasAte(e.next_aso_date || e.periodic_exam_due_date || '');
      return d !== null && d <= 30;
    })
    .sort(
      (a, b) =>
        (diasAte(a.next_aso_date || a.periodic_exam_due_date || '') ?? 999) -
        (diasAte(b.next_aso_date || b.periodic_exam_due_date || '') ?? 999)
    );

  const treinamentosVencendo = treinamentos.filter((t) => {
    if (!t.valid_until) return false;
    const d = diasAte(t.valid_until);
    return d !== null && d <= 30;
  });

  const planosAbertos = planos
    .filter((p) => p.status !== 'CONCLUIDA' && p.status !== 'EFICACIA_VERIFICADA' && p.status !== 'DESCARTADA')
    .sort((a, b) => (diasAte(a.deadline || '') ?? 999) - (diasAte(b.deadline || '') ?? 999));

  const receber = financeiro.filter((t) => t.type === 'RECEIVABLE');
  const aReceberAberto = receber.filter((t) => t.status === 'PENDING' || t.status === 'OVERDUE');
  const valor = (lista: typeof receber) =>
    lista.reduce((acc, t) => acc + (Number(t.final_amount) || Number(t.amount) || 0), 0);

  const recebidoDoMes = (deslocamento: number) => {
    const ref = new Date();
    ref.setDate(1);
    ref.setMonth(ref.getMonth() + deslocamento);
    const alvo = `${ref.getFullYear()}-${String(ref.getMonth() + 1).padStart(2, '0')}`;
    return valor(
      receber.filter((t) => {
        if (t.status !== 'PAID') return false;
        const data = t.payment_date || t.due_date;
        return !!data && String(data).slice(0, 7) === alvo;
      })
    );
  };

  const recebidoMes = recebidoDoMes(0);
  const recebidoMesAnterior = recebidoDoMes(-1);
  const variacaoRecebido =
    recebidoMesAnterior > 0
      ? Math.round(((recebidoMes - recebidoMesAnterior) / recebidoMesAnterior) * 100)
      : null;

  const osEntreguesNoMes = ordens.filter((o) => {
    if (o.status !== 'COMPLETED' && o.status !== 'ACCEPTED') return false;
    const data = o.completed_at || o.updated_at || o.due_date;
    return data ? String(data).slice(0, 7) === mesISO : false;
  }).length;

  const slaNoPrazo = osAbertas.length
    ? Math.round(((osAbertas.length - osVencidas.length) / osAbertas.length) * 100)
    : null;

  const semDados =
    ordens.length === 0 &&
    pendencias.length === 0 &&
    eventos.length === 0 &&
    trabalhadores.length === 0 &&
    planos.length === 0;

  /** Fila unica, ordenada por urgencia real (dias ate o prazo). */
  const fila = useMemo<ItemDaFila[]>(() => {
    const itens: ItemDaFila[] = [];

    osVencidas.forEach((os) => {
      const d = diasAte(os.due_date);
      itens.push({
        id: `os-venc-${os.id}`,
        titulo: `${os.os_number} · ${os.title || os.service_name}`,
        detalhe: `${nomeDoCliente(clientes, os.client_id)}${os.technical_responsible_name ? ` · ${os.technical_responsible_name}` : ''}`,
        quando: prazoEmTexto(d),
        tom: 'atraso',
        dias: d ?? 0,
        rotuloAcao: 'Abrir OS',
        irPara: () => onNavigate('service-orders'),
      });
    });

    osAbertas
      .filter((os) => {
        const d = diasAte(os.due_date);
        return d !== null && d >= 0 && d <= 7;
      })
      .forEach((os) => {
        const d = diasAte(os.due_date);
        itens.push({
          id: `os-prox-${os.id}`,
          titulo: `${os.os_number} · ${os.title || os.service_name}`,
          detalhe: `${nomeDoCliente(clientes, os.client_id)}${os.technical_responsible_name ? ` · ${os.technical_responsible_name}` : ''}`,
          quando: prazoEmTexto(d),
          tom: 'atencao',
          dias: d ?? 0,
          rotuloAcao: 'Abrir OS',
          irPara: () => onNavigate('service-orders'),
        });
      });

    esocialRejeitado.forEach((e) => {
      itens.push({
        id: `esocial-rej-${e.id}`,
        titulo: `${e.event_type} rejeitado · ${e.worker_name}`,
        detalhe: `${nomeDoCliente(clientes, e.client_id)} · corrigir e reenviar`,
        quando: 'erro',
        tom: 'atraso',
        dias: -1,
        rotuloAcao: 'Corrigir',
        irPara: () => onNavigate('esocial'),
      });
    });

    esocialPendente
      .filter((e) => e.status !== 'REJECTED')
      .slice(0, 3)
      .forEach((e) => {
        itens.push({
          id: `esocial-pend-${e.id}`,
          titulo: `${e.event_type} pendente · ${e.worker_name}`,
          detalhe: `${nomeDoCliente(clientes, e.client_id)} · ainda sem transmissão`,
          quando: 'pendente',
          tom: 'info',
          dias: 2,
          rotuloAcao: 'Ver evento',
          irPara: () => onNavigate('esocial'),
        });
      });

    pendenciasAbertas
      .slice()
      .sort((a, b) => (diasAte(a.due_date) ?? 999) - (diasAte(b.due_date) ?? 999))
      .slice(0, 4)
      .forEach((r) => {
        const d = diasAte(r.due_date);
        itens.push({
          id: `req-${r.id}`,
          titulo: `${r.req_number} · ${r.title}`,
          detalhe: `${nomeDoCliente(clientes, r.client_id)} · aguardando o cliente`,
          quando: prazoEmTexto(d),
          tom: d !== null && d < 0 ? 'atraso' : 'atencao',
          dias: d ?? 0,
          rotuloAcao: 'Cobrar',
          irPara: () => onNavigate('requests'),
        });
      });

    examesVencendo.slice(0, 3).forEach((e) => {
      const d = diasAte(e.next_aso_date || e.periodic_exam_due_date || '');
      itens.push({
        id: `aso-${e.id}`,
        titulo: `ASO de ${e.name}`,
        detalhe: `${e.job_title}${e.sector_name ? ` · ${e.sector_name}` : ''}`,
        quando: prazoEmTexto(d),
        tom: d !== null && d < 0 ? 'atraso' : 'atencao',
        dias: d ?? 0,
        rotuloAcao: 'Ver ficha',
        irPara: () => onNavigate('sst-engineering'),
      });
    });

    planosAbertos.slice(0, 3).forEach((p) => {
      const d = diasAte(p.deadline || '');
      itens.push({
        id: `plano-${p.id}`,
        titulo: p.measure,
        detalhe: `Plano de ação do PGR${p.responsible ? ` · ${p.responsible}` : ''}`,
        quando: prazoEmTexto(d),
        tom: d !== null && d < 0 ? 'atraso' : 'atencao',
        dias: d ?? 0,
        rotuloAcao: 'Ver plano',
        irPara: () => onNavigate('sst-engineering'),
      });
    });

    return itens.sort((a, b) => a.dias - b.dias).slice(0, 8);
  }, [
    osVencidas,
    osAbertas,
    esocialRejeitado,
    esocialPendente,
    pendenciasAbertas,
    examesVencendo,
    planosAbertos,
    clientes,
    onNavigate,
  ]);

  const excecoes = [
    {
      chave: 'os',
      tom: (osVencidas.length > 0 ? 'atraso' : 'ok') as TomDeEstado,
      total: osVencidas.length,
      titulo: osVencidas.length ? 'OS vencidas' : 'Nenhuma OS vencida',
      detalhe: osVencidas.length
        ? `A mais antiga: ${prazoEmTexto(diasAte(osVencidas[0].due_date))}`
        : 'Todas as ordens abertas estão dentro do prazo',
      icone: Briefcase,
      irPara: () => onNavigate('service-orders'),
    },
    {
      chave: 'esocial',
      tom: (esocialRejeitado.length > 0 ? 'atraso' : esocialPendente.length ? 'atencao' : 'ok') as TomDeEstado,
      total: esocialPendente.length,
      titulo: esocialRejeitado.length
        ? `${esocialRejeitado.length} evento${esocialRejeitado.length > 1 ? 's' : ''} rejeitado${esocialRejeitado.length > 1 ? 's' : ''}`
        : esocialPendente.length
          ? 'Eventos a transmitir'
          : 'eSocial em dia',
      detalhe: esocialPendente.length
        ? 'Aberto o lote: S-2210, S-2220, S-2230 e S-2240'
        : 'Nenhum evento esperando transmissão',
      icone: ShieldCheck,
      irPara: () => onNavigate('esocial'),
    },
    {
      chave: 'cliente',
      tom: (pendenciasAbertas.length > 0 ? 'atencao' : 'ok') as TomDeEstado,
      total: pendenciasAbertas.length,
      titulo: pendenciasAbertas.length ? 'Pendências com o cliente' : 'Sem pendências do cliente',
      detalhe: pendenciasAbertas.length
        ? 'Documento ou informação aguardando resposta'
        : 'Nada parado esperando terceiro',
      icone: Clock,
      irPara: () => onNavigate('requests'),
    },
  ];

  const kpis = [
    {
      rotulo: 'OS em aberto',
      valor: osAbertas.length,
      tom: osVencidas.length ? ('atraso' as TomDeEstado) : ('neutro' as TomDeEstado),
      nota:
        osAbertas.length === 0
          ? 'Nenhuma ordem em andamento'
          : osVencidas.length
            ? `${osVencidas.length} vencida${osVencidas.length > 1 ? 's' : ''}`
            : 'Todas dentro do prazo',
      tendencia: null as null | { subiu: boolean; texto: string },
      icone: Briefcase,
    },
    {
      rotulo: 'Entregues no mês',
      valor: osEntreguesNoMes,
      tom: 'ok' as TomDeEstado,
      nota: `${hojePorExtenso.split(',')[1]?.trim() || 'este mês'}`,
      tendencia: null,
      icone: CheckCircle2,
    },
    {
      rotulo: 'SLA cumprido',
      valor: slaNoPrazo === null ? '—' : `${slaNoPrazo}%`,
      tom:
        slaNoPrazo === null
          ? ('neutro' as TomDeEstado)
          : slaNoPrazo >= 90
            ? ('ok' as TomDeEstado)
            : slaNoPrazo >= 70
              ? ('atencao' as TomDeEstado)
              : ('atraso' as TomDeEstado),
      nota: slaNoPrazo === null ? 'Sem OS abertas para medir' : 'Das OS abertas, dentro do prazo',
      tendencia: null,
      icone: Timer,
    },
    {
      rotulo: 'Recebido no mês',
      valor: recebidoMes.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }),
      tom: 'neutro' as TomDeEstado,
      nota:
        aReceberAberto.length > 0
          ? `${aReceberAberto.length} a receber · ${valor(aReceberAberto).toLocaleString('pt-BR', {
              style: 'currency',
              currency: 'BRL',
              maximumFractionDigits: 0,
            })}`
          : 'Nada em aberto a receber',
      tendencia:
        variacaoRecebido === null
          ? null
          : { subiu: variacaoRecebido >= 0, texto: `${Math.abs(variacaoRecebido)}% vs. mês anterior` },
      icone: CircleDollarSign,
    },
  ];

  const atalhos = [
    { rotulo: 'Nova OS', icone: Plus, irPara: () => onNavigate('service-orders') },
    { rotulo: 'Novo evento eSocial', icone: ShieldCheck, irPara: () => onNavigate('esocial') },
    { rotulo: 'Inspeção de campo', icone: ClipboardCheck, irPara: () => onNavigate('field-inspections') },
    { rotulo: 'Relatórios', icone: FileText, irPara: () => onNavigate('reports') },
  ];

  const agenda = [
    ...osAbertas
      .filter((o) => {
        const d = diasAte(o.due_date);
        return d !== null && d >= 0 && d <= 14;
      })
      .map((o) => ({
        dias: diasAte(o.due_date) ?? 0,
        titulo: o.title || o.service_name,
        detalhe: `${nomeDoCliente(clientes, o.client_id)} · ${o.os_number}`,
        irPara: () => onNavigate('service-orders'),
      })),
    ...planosAbertos
      .map((p) => ({
        dias: diasAte(p.deadline || '') ?? 999,
        titulo: p.measure,
        detalhe: `Plano de ação do PGR`,
        irPara: () => onNavigate('sst-engineering'),
      })),
  ]
    .filter((a) => a.dias >= 0 && a.dias <= 14)
    .sort((a, b) => a.dias - b.dias)
    .slice(0, 5);

  return (
    <div className="space-y-4">
      <CabecalhoDePagina
        eyebrow={`${empresa ? empresa.trade_name || empresa.legal_name : 'Nenhuma empresa'} · ${hojePorExtenso}`}
        titulo="Painel"
        subtitulo={
          ativos.length === 0
            ? 'Cadastre a primeira empresa para começar a acompanhar entregas, prazos e pendências.'
            : [
                // "nenhuma unidade cadastrada" lia como erro ao lado do nome
                // da empresa. Quando e zero, o subtitulo fala do que existe.
                unidadesDaEmpresa.length > 0
                  ? `${unidadesDaEmpresa.length} unidade${unidadesDaEmpresa.length === 1 ? '' : 's'} · ${trabalhadores.length} trabalhador${trabalhadores.length === 1 ? '' : 'es'}`
                  : `${trabalhadores.length} trabalhador${trabalhadores.length === 1 ? '' : 'es'} · unidade ainda não cadastrada`,
                ativos.length > 1 ? `empresa 1 de ${ativos.length}` : null,
              ]
                .filter(Boolean)
                .join(' · ')
        }
        acoes={
          <>
            <Botao icone={Search} onClick={abrirLocalizarEmpresas}>
              Trocar empresa
            </Botao>
            <Botao variante="primario" icone={Plus} onClick={() => onNavigate('service-orders')}>
              Nova OS
            </Botao>
          </>
        }
      />

      {/* 1. EXCECOES */}
      <section
        aria-label="O que pede atenção hoje"
        className="grid grid-cols-1 sm:grid-cols-3 border border-borda rounded-2xl bg-superficie overflow-hidden"
      >
        {excecoes.map((e, i) => {
          const Icone = e.icone;
          const cores = {
            atraso: 'bg-rose-50 text-rose-700',
            atencao: 'bg-amber-50 text-amber-800',
            ok: 'bg-marca-suave text-marca-escura',
            info: 'bg-teal-50 text-teal-800',
            neutro: 'bg-superficie-2 text-tinta-2',
          } as const;
          return (
            <button
              key={e.chave}
              type="button"
              onClick={e.irPara}
              className={`group flex items-center gap-3 px-4 py-3.5 text-left hover:bg-superficie-2 transition ${
                i < excecoes.length - 1 ? 'border-b sm:border-b-0 sm:border-r border-borda' : ''
              }`}
            >
              <span className={`w-9 h-9 rounded-xl grid place-items-center flex-shrink-0 ${cores[e.tom]}`}>
                <Icone className="w-[17px] h-[17px]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-bold text-tinta truncate">{e.titulo}</span>
                <span className="block text-[11.5px] text-tinta-2 truncate">{e.detalhe}</span>
              </span>
              <Contagem tom={e.tom}>{e.total}</Contagem>
              <ChevronRight className="w-4 h-4 text-tinta-3 group-hover:text-tinta flex-shrink-0" />
            </button>
          );
        })}
      </section>

      {/* 2. NUMEROS */}
      <section aria-label="Indicadores do mês" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map((k) => {
          const Icone = k.icone;
          const corDoNumero = {
            atraso: 'text-rose-700',
            atencao: 'text-amber-700',
            ok: 'text-marca-escura',
            info: 'text-teal-700',
            neutro: 'text-tinta',
          }[k.tom];
          return (
            <div key={k.rotulo} className="bg-superficie border border-borda rounded-2xl p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[12px] font-semibold text-tinta-2">{k.rotulo}</span>
                <Icone className="w-4 h-4 text-tinta-3 flex-shrink-0" />
              </div>
              <div className={`font-titulo text-[26px] leading-none font-bold mt-3 tabular-nums ${corDoNumero}`}>
                {k.valor}
              </div>
              {k.tendencia && (
                <div
                  className={`mt-2 inline-flex items-center gap-1 text-[11px] font-bold ${
                    k.tendencia.subiu ? 'text-marca-escura' : 'text-rose-700'
                  }`}
                >
                  {k.tendencia.subiu ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {k.tendencia.texto}
                </div>
              )}
              <div className="text-[11.5px] text-tinta-3 mt-1.5">{k.nota}</div>
            </div>
          );
        })}
      </section>

      {/* 3 e 4. FILA, AGENDA E ATALHOS */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-4 items-start">
        <section className="bg-superficie border border-borda rounded-2xl overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-borda">
            <h2 className="text-[11px] font-bold tracking-[0.1em] text-tinta-2 uppercase">
              Precisa de você hoje
            </h2>
            {fila.length > 0 && (
              <span className="text-[10.5px] font-bold px-2 py-px rounded-full bg-superficie-3 text-tinta-2 tabular-nums">
                {fila.length}
              </span>
            )}
            <button
              type="button"
              onClick={() => onNavigate('requests')}
              className="ml-auto text-[12px] font-semibold text-marca-escura hover:underline flex items-center gap-1"
            >
              Ver pendências <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {fila.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <CheckCircle2 className="w-8 h-8 mx-auto text-marca-escura" />
              <p className="text-[13.5px] font-semibold text-tinta mt-3">Nada pendente agora.</p>
              <p className="text-[12.5px] text-tinta-2 mt-1 max-w-[42ch] mx-auto">
                {semDados
                  ? 'Cadastre uma empresa e uma ordem de serviço para começar — os prazos e pendências aparecem aqui sozinhos.'
                  : 'Nenhuma OS vencida, nenhuma pendência do cliente e nenhum exame a vencer nos próximos 30 dias.'}
              </p>
              <div className="mt-4 flex justify-center gap-2">
                {semDados ? (
                  <Botao variante="primario" icone={Users} onClick={() => onNavigate('crm-clients')}>
                    Cadastrar empresa
                  </Botao>
                ) : (
                  <Botao icone={Briefcase} onClick={() => onNavigate('service-orders')}>
                    Abrir ordens de serviço
                  </Botao>
                )}
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-borda">
              {fila.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={item.irPara}
                    className="group w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-superficie-2 transition"
                  >
                    <span
                      className={`w-[3px] self-stretch rounded-full flex-shrink-0 ${
                        item.tom === 'atraso'
                          ? 'bg-rose-500'
                          : item.tom === 'atencao'
                            ? 'bg-amber-500'
                            : 'bg-teal-500'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-tinta truncate">{item.titulo}</span>
                      <span className="block text-[11.5px] text-tinta-2 truncate mt-0.5">{item.detalhe}</span>
                    </span>
                    <span className="flex flex-col items-end gap-1 flex-shrink-0">
                      <Estado tom={item.tom} ponto={false} title={item.quando}>
                        {item.quando}
                      </Estado>
                      <span className="text-[11px] font-semibold text-marca-escura opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition flex items-center gap-0.5">
                        {item.rotuloAcao} <ArrowUpRight className="w-3 h-3" />
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-4">
          <section className="bg-superficie border border-borda rounded-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-borda">
              <h2 className="text-[11px] font-bold tracking-[0.1em] text-tinta-2 uppercase">
                Próximos 15 dias
              </h2>
              <span className="ml-auto text-[11px] text-tinta-3">prazos de OS e plano de ação</span>
            </div>
            {agenda.length === 0 ? (
              <p className="px-4 py-6 text-[12.5px] text-tinta-2">
                Nenhum prazo nos próximos 15 dias. Ordens de serviço e ações do PGR com data aparecem aqui.
              </p>
            ) : (
              <ul className="divide-y divide-borda">
                {agenda.map((a, i) => (
                  <li key={`${a.titulo}-${i}`}>
                    <button
                      type="button"
                      onClick={a.irPara}
                      className="w-full flex items-start gap-3 px-4 py-2.5 text-left hover:bg-superficie-2 transition"
                    >
                      <span className="w-11 flex-shrink-0">
                        <span className="block text-[12.5px] font-bold text-tinta tabular-nums">
                          {a.dias === 0 ? 'hoje' : a.dias === 1 ? 'amanhã' : `+${a.dias}d`}
                        </span>
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[12.5px] font-semibold text-tinta truncate">{a.titulo}</span>
                        <span className="block text-[11px] text-tinta-3 truncate">{a.detalhe}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="bg-superficie border border-borda rounded-2xl p-4">
            <h2 className="text-[11px] font-bold tracking-[0.1em] text-tinta-2 uppercase mb-3">
              Acesso rápido
            </h2>
            <div className="grid grid-cols-2 gap-2">
              {atalhos.map((a) => {
                const Icone = a.icone;
                return (
                  <button
                    key={a.rotulo}
                    type="button"
                    onClick={a.irPara}
                    className="flex items-center gap-2 h-10 px-2.5 rounded-xl border border-borda bg-superficie hover:bg-superficie-2 hover:border-borda-forte transition text-left"
                  >
                    <Icone className="w-3.5 h-3.5 text-tinta-3 flex-shrink-0" />
                    <span className="text-[12px] font-semibold text-tinta truncate">{a.rotulo}</span>
                  </button>
                );
              })}
            </div>
            {planosAbertos.length > 0 && (
              <div className="mt-3 pt-3 border-t border-borda flex items-center gap-2 text-[11.5px] text-tinta-2">
                <Info className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                {planosAbertos.length} ação{planosAbertos.length > 1 ? 'ões' : ''} do plano do PGR em aberto
              </div>
            )}
            {treinamentosVencendo.length > 0 && (
              <div className="mt-2 flex items-center gap-2 text-[11.5px] text-tinta-2">
                <Clock className="w-3.5 h-3.5 text-amber-700 flex-shrink-0" />
                {treinamentosVencendo.length} treinamento{treinamentosVencendo.length > 1 ? 's' : ''} vence
                {treinamentosVencendo.length > 1 ? 'm' : ''} em 30 dias
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
