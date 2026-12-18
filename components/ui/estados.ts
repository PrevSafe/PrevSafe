'use client';

/**
 * Vocabulario de estado do sistema, em um lugar so.
 *
 * O problema que este arquivo resolve: a MESMA situacao aparecia com nomes e
 * cores diferentes em telas diferentes. Uma OS em execucao era teal na lista,
 * azul no painel e cinza no monitor; "Aguardando aceite" virava
 * "WAITING_ACCEPTANCE" em uma tabela e "Aguard. Aceite" em outra. Quem aprende
 * o significado de uma cor numa tela tem de reaprender na seguinte.
 *
 * Regra da cor (a mesma do components/ui/CabecalhoDePagina.tsx):
 *
 *   ok      verde   terminou bem: concluida, paga, aceita, resolvida
 *   info    teal    nao e problema: aguardando terceiro, em analise
 *   atencao ambar   pede olhar: em execucao, vencendo, pausada
 *   atraso  rosa    passou do prazo ou deu erro: vencida, rejeitada, rework
 *   neutro  cinza   ainda nao comecou ou nao se aplica: rascunho, cancelada
 *
 * Cada funcao recebe o objeto inteiro (e nao so o status) porque "vencida" nao
 * esta no status: e o prazo contra a data de hoje. Enquanto essa conta morava
 * em cada tela, uma delas considerava a data em UTC e outra no fuso de
 * Sao Paulo, e as duas discordavam na virada do dia.
 */
import type { TomDeEstado } from './CabecalhoDePagina';

export type EstadoDeTela = {
  /** Rotulo curto, para a etiqueta. */
  rotulo: string;
  tom: TomDeEstado;
  /** Texto do `title`, explicando o estado quando o rotulo curto nao basta. */
  detalhe?: string;
};

/** Data de hoje no fuso de Sao Paulo, em AAAA-MM-DD. */
export function hojeISO(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** Dias ate a data (negativo = passou). `null` quando nao ha data valida. */
export function diasAteA(data?: string | null): number | null {
  if (!data) return null;
  const alvo = String(data).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(alvo)) return null;
  const [a, m, d] = hojeISO().split('-').map(Number);
  const [aa, am, ad] = alvo.split('-').map(Number);
  return Math.round((Date.UTC(aa, am - 1, ad) - Date.UTC(a, m - 1, d)) / 86400000);
}

const semPrazo = (data?: string | null) => diasAteA(data) === null;
const vencida = (data?: string | null) => {
  const d = diasAteA(data);
  return d !== null && d < 0;
};

/** Prazo em texto curto: "hoje", "amanhã", "em 3 dias", "vencida há 2 dias". */
export function prazoEmTexto(data?: string | null): string {
  const d = diasAteA(data);
  if (d === null) return 'sem prazo';
  if (d === 0) return 'hoje';
  if (d === 1) return 'amanhã';
  if (d > 0) return `em ${d} dias`;
  if (d === -1) return 'vencida há 1 dia';
  return `vencida há ${Math.abs(d)} dias`;
}

/* ---------------------------------------------------------------------------
 * Ordem de servico (colecao serviceOrders)
 * ------------------------------------------------------------------------- */
export function estadoDaOrdemDeServico(os: {
  status?: string;
  due_date?: string;
  sla_is_paused?: boolean;
}): EstadoDeTela {
  const s = os.status;
  if (s === 'COMPLETED' || s === 'ACCEPTED') return { rotulo: 'Concluída', tom: 'ok' };
  if (s === 'CANCELLED') return { rotulo: 'Cancelada', tom: 'neutro' };
  if (s === 'DRAFT') return { rotulo: 'Rascunho', tom: 'neutro' };
  if (s === 'REWORK') return { rotulo: 'Retrabalho', tom: 'atraso', detalhe: 'O cliente pediu ajuste' };
  if (s === 'WAITING_CLIENT')
    return { rotulo: 'Aguardando cliente', tom: 'info', detalhe: 'SLA pausado até o cliente responder' };
  if (s === 'BLOCKED') return { rotulo: 'Bloqueada', tom: 'atraso' };
  if (s === 'ON_HOLD') return { rotulo: 'Em espera', tom: 'atencao' };

  if (vencida(os.due_date)) {
    return {
      rotulo: 'Vencida',
      tom: 'atraso',
      detalhe: `Prazo era ${prazoEmTexto(os.due_date)}`,
    };
  }

  if (s === 'DELIVERED' || s === 'WAITING_ACCEPTANCE')
    return { rotulo: 'Aguardando aceite', tom: 'info', detalhe: 'Entregue, esperando o cliente aceitar' };
  if (s === 'IN_PROGRESS') return { rotulo: 'Em execução', tom: 'atencao' };
  if (s === 'READY' || s === 'SCHEDULED') return { rotulo: 'Planejada', tom: 'neutro' };
  return { rotulo: 'Planejada', tom: 'neutro' };
}

/** Uma OS que ainda pede trabalho (nem concluida, nem cancelada, nem aceita). */
export function ordemDeServicoAberta(os: { status?: string }): boolean {
  return (
    os?.status !== 'COMPLETED' &&
    os?.status !== 'CANCELLED' &&
    os?.status !== 'ACCEPTED'
  );
}

/* ---------------------------------------------------------------------------
 * Pendencia com o cliente (colecao requests)
 * ------------------------------------------------------------------------- */
export function estadoDaPendencia(r: { status?: string; due_date?: string }): EstadoDeTela {
  const s = r.status;
  if (s === 'RESOLVED') return { rotulo: 'Resolvida', tom: 'ok' };
  if (s === 'CANCELLED') return { rotulo: 'Cancelada', tom: 'neutro' };
  if (s === 'EXPIRED') return { rotulo: 'Expirada', tom: 'atraso' };
  if (s === 'VIEWED') return { rotulo: 'Vista pelo cliente', tom: 'info' };
  if (s === 'SENT') return { rotulo: 'Enviada', tom: 'info' };
  if (s === 'IN_PROGRESS') return { rotulo: 'Cliente respondendo', tom: 'info' };
  if (vencida(r.due_date)) return { rotulo: 'Vencida', tom: 'atraso', detalhe: prazoEmTexto(r.due_date) };
  const d = diasAteA(r.due_date);
  if (d !== null && d <= 1) return { rotulo: d === 0 ? 'Vence hoje' : 'Vence amanhã', tom: 'atencao' };
  return { rotulo: 'Aberta', tom: 'atencao' };
}

/* ---------------------------------------------------------------------------
 * Evento eSocial (colecao esocialEvents)
 * ------------------------------------------------------------------------- */
export function estadoDoEventoESocial(e: { status?: string }): EstadoDeTela {
  switch (e.status) {
    case 'SUCCESS':
      return { rotulo: 'Aceito', tom: 'ok', detalhe: 'Recibo do governo recebido' };
    case 'REJECTED':
      return { rotulo: 'Rejeitado', tom: 'atraso', detalhe: 'Corrigir e transmitir de novo' };
    case 'PROCESSING':
      return { rotulo: 'Processando', tom: 'info' };
    case 'VALIDATED':
      return { rotulo: 'Validado', tom: 'info' };
    case 'READY_TO_SEND':
      return { rotulo: 'Pronto para envio', tom: 'atencao' };
    case 'EXCLUDED':
      return { rotulo: 'Excluído', tom: 'neutro' };
    case 'DRAFT':
      return { rotulo: 'Rascunho', tom: 'neutro' };
    default:
      return { rotulo: e.status || '—', tom: 'neutro' };
  }
}

/* ---------------------------------------------------------------------------
 * Acao do plano do PGR (colecao pgrActionPlan)
 * ------------------------------------------------------------------------- */
export function estadoDaAcaoDoPlano(p: { status?: string; deadline?: string }): EstadoDeTela {
  if (p.status === 'CONCLUIDA') return { rotulo: 'Concluída', tom: 'ok' };
  if (p.status === 'EFICACIA_VERIFICADA') return { rotulo: 'Eficácia verificada', tom: 'ok' };
  if (p.status === 'DESCARTADA') return { rotulo: 'Descartada', tom: 'neutro' };
  if (p.status === 'SUGERIDA') return { rotulo: 'Sugerida', tom: 'neutro' };
  if (vencida(p.deadline))
    return { rotulo: 'Atrasada', tom: 'atraso', detalhe: `Prazo era ${prazoEmTexto(p.deadline)}` };
  if (p.status === 'EM_ANDAMENTO') return { rotulo: 'Em andamento', tom: 'atencao' };
  return { rotulo: 'Não iniciada', tom: 'atencao' };
}

/* ---------------------------------------------------------------------------
 * Financeiro (colecao transactions)
 * ------------------------------------------------------------------------- */
export function estadoDoLancamento(t: { status?: string; type?: string; due_date?: string }): EstadoDeTela {
  if (t.status === 'PAID') return { rotulo: t.type === 'PAYABLE' ? 'Pago' : 'Recebido', tom: 'ok' };
  if (t.status === 'CANCELLED') return { rotulo: 'Cancelado', tom: 'neutro' };
  if (t.status === 'OVERDUE' || vencida(t.due_date))
    return { rotulo: 'Vencido', tom: 'atraso', detalhe: prazoEmTexto(t.due_date) };
  const d = diasAteA(t.due_date);
  if (d !== null && d <= 3)
    return { rotulo: d === 0 ? 'Vence hoje' : `Vence em ${d}d`, tom: 'atencao' };
  return { rotulo: 'Em aberto', tom: 'info' };
}

/* ---------------------------------------------------------------------------
 * Trabalhador / ASO (colecao employees)
 * ------------------------------------------------------------------------- */
export function estadoDoASO(e: {
  status?: string;
  current_aso_status?: string;
  next_aso_date?: string;
  periodic_exam_due_date?: string;
}): EstadoDeTela {
  if (e.status === 'DISMISSED') return { rotulo: 'Desligado', tom: 'neutro' };
  if (e.status === 'AWAY') return { rotulo: 'Afastado', tom: 'atencao' };
  const data = e.next_aso_date || e.periodic_exam_due_date;
  if (vencida(data)) return { rotulo: 'ASO vencido', tom: 'atraso', detalhe: prazoEmTexto(data) };
  const d = diasAteA(data);
  if (d !== null && d <= 30) return { rotulo: 'ASO vencendo', tom: 'atencao', detalhe: prazoEmTexto(data) };
  if (e.current_aso_status === 'PENDING') return { rotulo: 'ASO pendente', tom: 'atencao' };
  if (data) return { rotulo: 'ASO em dia', tom: 'ok' };
  return { rotulo: 'Sem ASO', tom: 'neutro' };
}

/* ---------------------------------------------------------------------------
 * Proposta comercial
 * ------------------------------------------------------------------------- */
export function estadoDaProposta(p: { status?: string }): EstadoDeTela {
  switch (p.status) {
    case 'APPROVED':
      return { rotulo: 'Aprovada', tom: 'ok' };
    case 'REJECTED':
      return { rotulo: 'Recusada', tom: 'atraso' };
    case 'SENT':
      return { rotulo: 'Enviada', tom: 'info' };
    case 'NEGOTIATION':
      return { rotulo: 'Em negociação', tom: 'atencao' };
    case 'VIEWED':
      return { rotulo: 'Vista pelo cliente', tom: 'info' };
    case 'EXPIRED':
      return { rotulo: 'Expirada', tom: 'atraso' };
    case 'CANCELLED':
      return { rotulo: 'Cancelada', tom: 'neutro' };
    case 'DRAFT':
      return { rotulo: 'Rascunho', tom: 'neutro' };
    default:
      return { rotulo: p.status || '—', tom: 'neutro' };
  }
}

/** Nome do cliente para listas, com o mesmo texto em qualquer tela. */
export function nomeDaEmpresa(
  clients: { id: string; trade_name?: string; legal_name?: string }[],
  id?: string
): string {
  const c = clients.find((x) => x.id === id);
  if (!c) return 'Empresa não identificada';
  return c.trade_name || c.legal_name || 'Empresa sem nome';
}

/* ---------------------------------------------------------------------------
 * Prioridade e etapa/tarefa da OS
 * ------------------------------------------------------------------------- */
/** Prioridade em portugues. Antes a tela mostrava "HIGH" e "URGENT". */
export function prioridadeEmTexto(p?: string): { rotulo: string; tom: TomDeEstado } {
  switch (p) {
    case 'URGENT':
      return { rotulo: 'Urgente', tom: 'atraso' };
    case 'HIGH':
      return { rotulo: 'Alta', tom: 'atencao' };
    case 'MEDIUM':
      return { rotulo: 'Média', tom: 'info' };
    case 'LOW':
      return { rotulo: 'Baixa', tom: 'neutro' };
    default:
      return { rotulo: p || '—', tom: 'neutro' };
  }
}

/** Etapa do fluxo de uma OS (colecao serviceOrders.stages). */
export function estadoDaEtapa(e: { status?: string }): EstadoDeTela {
  switch (e.status) {
    case 'COMPLETED':
      return { rotulo: 'Concluída', tom: 'ok' };
    case 'IN_PROGRESS':
      return { rotulo: 'Em andamento', tom: 'atencao' };
    case 'WAITING_CLIENT':
      return { rotulo: 'Aguardando cliente', tom: 'info' };
    case 'BLOCKED':
      return { rotulo: 'Bloqueada', tom: 'atraso' };
    case 'TODO':
      return { rotulo: 'A fazer', tom: 'neutro' };
    default:
      return { rotulo: e.status || '—', tom: 'neutro' };
  }
}

/** Tarefa dentro de uma etapa. */
export function estadoDaTarefa(t: { status?: string }): EstadoDeTela {
  switch (t.status) {
    case 'COMPLETED':
      return { rotulo: 'Feita', tom: 'ok' };
    case 'IN_PROGRESS':
      return { rotulo: 'Em andamento', tom: 'atencao' };
    case 'WAITING_CLIENT':
      return { rotulo: 'Aguardando cliente', tom: 'info' };
    case 'IN_REVIEW':
      return { rotulo: 'Em revisão', tom: 'info' };
    case 'BLOCKED':
      return { rotulo: 'Bloqueada', tom: 'atraso' };
    case 'CANCELLED':
      return { rotulo: 'Cancelada', tom: 'neutro' };
    default:
      return { rotulo: 'A fazer', tom: 'neutro' };
  }
}

/* ---------------------------------------------------------------------------
 * Documento / laudo (colecao documents)
 * ------------------------------------------------------------------------- */
export function estadoDoDocumento(d: { status?: string; is_client_released?: boolean }): EstadoDeTela {
  if (d.is_client_released) return { rotulo: 'Liberado ao cliente', tom: 'ok' };
  switch (d.status) {
    case 'FINAL':
      return { rotulo: 'Final', tom: 'ok' };
    case 'APPROVED':
      return { rotulo: 'Aprovado', tom: 'ok' };
    case 'IN_REVIEW':
      return { rotulo: 'Em revisão', tom: 'info' };
    case 'REJECTED':
      return { rotulo: 'Rejeitado', tom: 'atraso' };
    case 'SUPERSEDED':
      return { rotulo: 'Substituído', tom: 'neutro' };
    case 'DRAFT':
      return { rotulo: 'Rascunho', tom: 'neutro' };
    default:
      return { rotulo: d.status || '—', tom: 'neutro' };
  }
}

/* ---------------------------------------------------------------------------
 * Contrato comercial
 * ------------------------------------------------------------------------- */
export function estadoDoContrato(c: { status?: string; end_date?: string }): EstadoDeTela {
  switch (c.status) {
    case 'ACTIVE':
      return { rotulo: 'Ativo', tom: 'ok' };
    case 'SIGNED':
      return { rotulo: 'Assinado', tom: 'ok' };
    case 'SIGNING':
      return { rotulo: 'Em assinatura', tom: 'info' };
    case 'SENT':
      return { rotulo: 'Enviado', tom: 'info' };
    case 'VIEWED':
      return { rotulo: 'Visto pelo cliente', tom: 'info' };
    case 'REVIEW':
      return { rotulo: 'Em revisão', tom: 'atencao' };
    case 'DRAFT':
      return { rotulo: 'Rascunho', tom: 'neutro' };
    case 'EXPIRED':
      return { rotulo: 'Vencido', tom: 'atraso' };
    case 'TERMINATED':
      return { rotulo: 'Encerrado', tom: 'neutro' };
    default:
      return { rotulo: c.status || '—', tom: 'neutro' };
  }
}

/* ---------------------------------------------------------------------------
 * CAT (comunicacao de acidente) e afastamento
 * ------------------------------------------------------------------------- */
export function estadoDaCAT(c: { status?: string }): EstadoDeTela {
  switch (c.status) {
    case 'SENT':
      return { rotulo: 'Transmitida', tom: 'ok' };
    case 'APPROVED':
      return { rotulo: 'Aceita', tom: 'ok' };
    case 'PENDING':
      return { rotulo: 'Pendente de envio', tom: 'atencao' };
    case 'DRAFT':
      return { rotulo: 'Rascunho', tom: 'neutro' };
    case 'REJECTED':
      return { rotulo: 'Rejeitada', tom: 'atraso' };
    case 'CANCELLED':
      return { rotulo: 'Cancelada', tom: 'neutro' };
    default:
      return { rotulo: c.status || '—', tom: 'neutro' };
  }
}

export function estadoDoAfastamento(a: { status?: string; end_date?: string }): EstadoDeTela {
  if (a.status === 'FINISHED' || a.status === 'RETURNED')
    return { rotulo: 'Encerrado', tom: 'ok' };
  if (a.status === 'CANCELLED') return { rotulo: 'Cancelado', tom: 'neutro' };
  const d = diasAteA(a.end_date);
  if (d !== null && d < 0)
    return { rotulo: 'Prazo vencido', tom: 'atraso', detalhe: `Término era ${prazoEmTexto(a.end_date)}` };
  if (a.status === 'ACTIVE' || a.status === 'ONGOING')
    return { rotulo: 'Em curso', tom: 'atencao', detalhe: a.end_date ? `Retorno ${prazoEmTexto(a.end_date)}` : undefined };
  return { rotulo: a.status || '—', tom: 'neutro' };
}

/* ---------------------------------------------------------------------------
 * Envelope de assinatura eletronica
 * ------------------------------------------------------------------------- */
export function estadoDaAssinatura(e: { status?: string }): EstadoDeTela {
  switch (e.status) {
    case 'COMPLETED':
    case 'SIGNED':
      return { rotulo: 'Assinado', tom: 'ok' };
    case 'PARTIALLY_SIGNED':
      return { rotulo: 'Assinatura parcial', tom: 'info' };
    case 'PENDING':
      return { rotulo: 'Aguardando assinatura', tom: 'atencao' };
    case 'EXPIRED':
      return { rotulo: 'Expirado', tom: 'atraso' };
    case 'CANCELLED':
      return { rotulo: 'Cancelado', tom: 'neutro' };
    case 'DRAFT':
      return { rotulo: 'Rascunho', tom: 'neutro' };
    default:
      return { rotulo: e.status || '—', tom: 'neutro' };
  }
}

/* ---------------------------------------------------------------------------
 * Lead / oportunidade comercial
 * ------------------------------------------------------------------------- */
export function estadoDoLead(l: { status?: string }): EstadoDeTela {
  switch (l.status) {
    case 'NEW':
      return { rotulo: 'Novo', tom: 'info' };
    case 'CONTACTED':
      return { rotulo: 'Contatado', tom: 'info' };
    case 'QUALIFIED':
      return { rotulo: 'Qualificado', tom: 'atencao' };
    case 'NEGOTIATION':
      return { rotulo: 'Em negociação', tom: 'atencao' };
    case 'CONVERTED':
    case 'WON':
      return { rotulo: 'Convertido', tom: 'ok' };
    case 'LOST':
      return { rotulo: 'Perdido', tom: 'neutro' };
    case 'DISQUALIFIED':
      return { rotulo: 'Desqualificado', tom: 'neutro' };
    default:
      return { rotulo: l.status || '—', tom: 'neutro' };
  }
}
