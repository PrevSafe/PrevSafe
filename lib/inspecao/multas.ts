/**
 * Motor de estimativa de multas da inspecao de campo.
 *
 * Funcoes puras: nada aqui depende de navegador, React ou Supabase, para que
 * scripts/verificar-inspecao-multas.mjs confira as contas fora do app.
 *
 * Regras de negocio:
 *
 *   1. So item NAO CONFORME gera estimativa.
 *   2. O valor vem da tabela vigente na data da inspecao: a PUBLICADA de
 *      vigencia_inicio mais recente que nao seja posterior a essa data.
 *      Rascunho nunca entra em conta.
 *   3. Ao concluir, a tabela usada e copiada para dentro da inspecao. O
 *      relatorio usa essa copia: publicar uma tabela nova depois nao muda o
 *      valor de um relatorio ja feito.
 *   4. Valor arbitrado (auto ja lavrado, valor conhecido) substitui o calculo
 *      e nao e multiplicado por nada.
 *   5. E ESTIMATIVA. O valor real depende do agente, do numero de empregados
 *      relacionados no auto e das circunstancias - o relatorio diz isso.
 */

import type {
  AreaInspecionada,
  InspecaoDeCampo,
  ItemInspecionado,
  ModeloDeChecklist,
  OrgaoFiscalizador,
  PatamarDaMulta,
  RegraDeMulta,
  TabelaCongelada,
  TabelaDeMultas,
} from '@/types/inspecao';

export const ORGAOS: OrgaoFiscalizador[] = ['MTE', 'CBMBA', 'ANP', 'MAPA_ADAB', 'AMBIENTAL'];

export const ROTULO_DO_ORGAO: Record<OrgaoFiscalizador, string> = {
  MTE: 'MTE — Inspeção do Trabalho',
  CBMBA: 'CBMBA — Corpo de Bombeiros',
  ANP: 'ANP — Combustíveis',
  MAPA_ADAB: 'MAPA/ADAB — Agrotóxicos',
  AMBIENTAL: 'Ambiental — INEMA/IBAMA',
};

export const SIGLA_DO_ORGAO: Record<OrgaoFiscalizador, string> = {
  MTE: 'MTE',
  CBMBA: 'CBMBA',
  ANP: 'ANP',
  MAPA_ADAB: 'MAPA/ADAB',
  AMBIENTAL: 'INEMA/IBAMA',
};

/** Posicao do patamar dentro da faixa minimo-maximo. */
export const FRACAO_DO_PATAMAR: Record<PatamarDaMulta, number> = {
  MINIMO: 0,
  BAIXO: 0.1,
  MEDIO: 0.5,
  MAXIMO: 1,
};

export const ROTULO_DO_PATAMAR: Record<PatamarDaMulta, string> = {
  MINIMO: 'Mínimo',
  BAIXO: 'Baixo (10% da faixa)',
  MEDIO: 'Médio (metade da faixa)',
  MAXIMO: 'Máximo',
};

const DINHEIRO = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function emReais(valor: number | undefined | null): string {
  return DINHEIRO.format(Number.isFinite(valor as number) ? (valor as number) : 0);
}

function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function numero(valor: unknown): number | undefined {
  if (valor === null || valor === undefined || valor === '') return undefined;
  const n = typeof valor === 'number' ? valor : Number(valor);
  return Number.isFinite(n) ? n : undefined;
}

// ---------------------------------------------------------------------------
// Tabelas e vigencia
// ---------------------------------------------------------------------------

/** Publicadas, da mais recente para a mais antiga. */
export function tabelasPublicadas(tabelas: TabelaDeMultas[]): TabelaDeMultas[] {
  return (Array.isArray(tabelas) ? tabelas : [])
    .filter((t) => t && t.situacao === 'PUBLICADA' && /^\d{4}-\d{2}-\d{2}$/.test(t.vigencia_inicio || ''))
    .sort((a, b) => {
      if (a.vigencia_inicio !== b.vigencia_inicio) return a.vigencia_inicio < b.vigencia_inicio ? 1 : -1;
      return String(b.publicada_em || '').localeCompare(String(a.publicada_em || ''));
    });
}

/** A tabela que vale na data (AAAA-MM-DD), ou null se nenhuma publicada a cobre. */
export function tabelaVigenteEm(tabelas: TabelaDeMultas[], dataISO: string): TabelaDeMultas | null {
  const data = String(dataISO || '').slice(0, 10);
  return tabelasPublicadas(tabelas).find((t) => t.vigencia_inicio <= data) || null;
}

/** Ate quando a tabela vale: o dia anterior ao inicio da proxima publicada. */
export function fimDaVigencia(tabelas: TabelaDeMultas[], tabela: TabelaDeMultas): string | null {
  const posteriores = tabelasPublicadas(tabelas)
    .filter((t) => t.id !== tabela.id && t.vigencia_inicio > tabela.vigencia_inicio)
    .sort((a, b) => (a.vigencia_inicio < b.vigencia_inicio ? -1 : 1));
  if (posteriores.length === 0) return null;
  const d = new Date(`${posteriores[0].vigencia_inicio}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function congelarTabela(tabela: TabelaDeMultas, agora = new Date().toISOString()): TabelaCongelada {
  return {
    id: tabela.id,
    nome: tabela.nome,
    versao: tabela.versao,
    vigencia_inicio: tabela.vigencia_inicio,
    ato_normativo: tabela.ato_normativo,
    regras: JSON.parse(JSON.stringify(tabela.regras || [])),
    congelada_em: agora,
  };
}

/**
 * A tabela com que a inspecao e calculada:
 *   concluida  -> a congelada;
 *   em campo   -> a escolhida manualmente, se publicada; senao a vigente na data.
 */
export function tabelaDaInspecao(
  inspecao: Pick<InspecaoDeCampo, 'situacao' | 'tabela_congelada' | 'tabela_escolhida_id' | 'data_inspecao'>,
  tabelas: TabelaDeMultas[]
): TabelaCongelada | TabelaDeMultas | null {
  if (inspecao.situacao === 'CONCLUIDA' && inspecao.tabela_congelada) return inspecao.tabela_congelada;
  if (inspecao.tabela_escolhida_id) {
    const escolhida = (tabelas || []).find(
      (t) => t.id === inspecao.tabela_escolhida_id && t.situacao === 'PUBLICADA'
    );
    if (escolhida) return escolhida;
  }
  return tabelaVigenteEm(tabelas, inspecao.data_inspecao);
}

export function regraPorCodigo(
  tabela: Pick<TabelaDeMultas, 'regras'> | null | undefined,
  codigo: string
): RegraDeMulta | undefined {
  return (tabela?.regras || []).find((r) => r.codigo === codigo);
}

// ---------------------------------------------------------------------------
// Calculo
// ---------------------------------------------------------------------------

export interface EstimativaDoItem {
  valor: number;
  /** Com o desconto de pagamento antecipado, quando a regra preve. */
  valorComDesconto: number;
  /** Texto curto que explica a conta, para a tela e o relatorio. */
  memoria: string;
  /** Item nao conforme cuja regra nao existe na tabela. */
  semRegra: boolean;
}

const ZERO: EstimativaDoItem = { valor: 0, valorComDesconto: 0, memoria: '', semRegra: false };

export function estimarItem(
  item: Pick<
    ItemInspecionado,
    'situacao' | 'codigo_regra' | 'empregados_expostos' | 'patamar' | 'reincidente' | 'valor_arbitrado'
  >,
  regra: RegraDeMulta | undefined,
  contexto: { empregadosPadrao: number; patamarPadrao: PatamarDaMulta }
): EstimativaDoItem {
  if (item.situacao !== 'NAO_CONFORME') return ZERO;

  const arbitrado = numero(item.valor_arbitrado);
  if (arbitrado !== undefined && arbitrado >= 0) {
    const desconto = regra?.desconto_percentual || 0;
    return {
      valor: arredondar(arbitrado),
      valorComDesconto: arredondar(arbitrado * (1 - desconto)),
      memoria: 'Valor informado (arbitrado)',
      semRegra: false,
    };
  }

  if (!regra) {
    return { valor: 0, valorComDesconto: 0, memoria: `Regra ${item.codigo_regra || '—'} ausente da tabela`, semRegra: true };
  }

  const fator = item.reincidente ? Math.max(1, numero(regra.fator_reincidencia) ?? 1) : 1;
  const sufixoReinc = item.reincidente && fator > 1 ? ` × ${fator} (reincidência)` : '';
  let base = 0;
  let memoria = '';

  if (regra.tipo === 'POR_EMPREGADO') {
    const unitario = numero(regra.valor_unitario) ?? 0;
    const informados = numero(item.empregados_expostos);
    const empregados = Math.max(1, Math.round(informados ?? contexto.empregadosPadrao ?? 1));
    base = unitario * empregados;
    memoria = `${emReais(unitario)} × ${empregados} empregado(s)`;
    const teto = numero(regra.teto);
    if (teto !== undefined && teto > 0 && base > teto) {
      base = teto;
      memoria += ` (limitado ao teto de ${emReais(teto)})`;
    }
  } else if (regra.tipo === 'FAIXA') {
    const minimo = numero(regra.valor_minimo) ?? 0;
    const maximo = Math.max(minimo, numero(regra.valor_maximo) ?? minimo);
    const patamar = item.patamar || contexto.patamarPadrao || 'MINIMO';
    base = minimo + (maximo - minimo) * FRACAO_DO_PATAMAR[patamar];
    memoria = minimo === maximo
      ? `Valor fixado em ${emReais(minimo)}`
      : `Faixa ${emReais(minimo)} a ${emReais(maximo)}, patamar ${ROTULO_DO_PATAMAR[patamar].toLowerCase()}`;
  } else {
    base = numero(regra.valor_unitario) ?? 0;
    memoria = `Valor fixo de ${emReais(base)}`;
  }

  const valor = arredondar(base * fator);
  const desconto = regra.desconto_percentual || 0;
  return {
    valor,
    valorComDesconto: arredondar(valor * (1 - desconto)),
    memoria: memoria + sufixoReinc,
    semRegra: false,
  };
}

// ---------------------------------------------------------------------------
// Resumo da inspecao
// ---------------------------------------------------------------------------

export interface ItemNaoConforme {
  areaId: string;
  areaNome: string;
  item: ItemInspecionado;
  regra?: RegraDeMulta;
  estimativa: EstimativaDoItem;
}

export interface TotaisDoGrupo {
  naoConformes: number;
  valor: number;
  valorComDesconto: number;
}

export interface ResumoDaInspecao {
  totalDeItens: number;
  avaliados: number;
  conformes: number;
  naoConformes: number;
  naoSeAplica: number;
  naoAvaliados: number;
  /** Conformes / (conformes + nao conformes). Null sem item decidido. */
  percentualDeConformidade: number | null;
  valorTotal: number;
  valorComDesconto: number;
  porOrgao: Record<OrgaoFiscalizador, TotaisDoGrupo>;
  porArea: Array<{ id: string; nome: string; avaliados: number; total: number; conformes: number; naoAplicavel: boolean } & TotaisDoGrupo>;
  /** Do maior valor para o menor. */
  itensNaoConformes: ItemNaoConforme[];
  itensSemRegra: ItemNaoConforme[];
  /** Nao conformes sem nenhuma foto. */
  naoConformesSemFoto: number;
}

function totaisVazios(): TotaisDoGrupo {
  return { naoConformes: 0, valor: 0, valorComDesconto: 0 };
}

/** Itens que contam: area marcada "nao se aplica" sai inteira. */
function itensDaArea(area: AreaInspecionada): ItemInspecionado[] {
  return area.nao_se_aplica ? [] : (area.itens || []);
}

export function resumirInspecao(
  inspecao: Pick<InspecaoDeCampo, 'areas' | 'empregados_padrao' | 'patamar_padrao'>,
  tabela: Pick<TabelaDeMultas, 'regras'> | null
): ResumoDaInspecao {
  const porOrgao = Object.fromEntries(ORGAOS.map((o) => [o, totaisVazios()])) as Record<OrgaoFiscalizador, TotaisDoGrupo>;
  const contexto = {
    empregadosPadrao: Math.max(1, Math.round(numero(inspecao.empregados_padrao) ?? 1)),
    patamarPadrao: inspecao.patamar_padrao || 'MINIMO',
  };

  let totalDeItens = 0;
  let conformes = 0;
  let naoConformes = 0;
  let naoSeAplica = 0;
  let naoAvaliados = 0;
  let valorTotal = 0;
  let valorComDesconto = 0;
  let naoConformesSemFoto = 0;
  const itensNaoConformes: ItemNaoConforme[] = [];
  const itensSemRegra: ItemNaoConforme[] = [];
  const porArea: ResumoDaInspecao['porArea'] = [];

  for (const area of inspecao.areas || []) {
    const grupo = { ...totaisVazios(), avaliados: 0, total: 0, conformes: 0 };
    for (const item of itensDaArea(area)) {
      totalDeItens += 1;
      grupo.total += 1;
      if (item.situacao === 'NAO_AVALIADO') {
        naoAvaliados += 1;
        continue;
      }
      grupo.avaliados += 1;
      if (item.situacao === 'CONFORME') {
        conformes += 1;
        grupo.conformes += 1;
      } else if (item.situacao === 'NAO_SE_APLICA') {
        naoSeAplica += 1;
      } else if (item.situacao === 'NAO_CONFORME') {
        naoConformes += 1;
        const regra = regraPorCodigo(tabela, item.codigo_regra);
        const estimativa = estimarItem(item, regra, contexto);
        const registro: ItemNaoConforme = { areaId: area.id, areaNome: area.nome, item, regra, estimativa };
        itensNaoConformes.push(registro);
        if (estimativa.semRegra) itensSemRegra.push(registro);
        if (!item.fotos || item.fotos.length === 0) naoConformesSemFoto += 1;

        const orgao = (regra?.orgao || item.orgao || 'MTE') as OrgaoFiscalizador;
        const alvo = porOrgao[orgao] || (porOrgao[orgao] = totaisVazios());
        alvo.naoConformes += 1;
        alvo.valor = arredondar(alvo.valor + estimativa.valor);
        alvo.valorComDesconto = arredondar(alvo.valorComDesconto + estimativa.valorComDesconto);

        grupo.naoConformes += 1;
        grupo.valor = arredondar(grupo.valor + estimativa.valor);
        grupo.valorComDesconto = arredondar(grupo.valorComDesconto + estimativa.valorComDesconto);
        valorTotal = arredondar(valorTotal + estimativa.valor);
        valorComDesconto = arredondar(valorComDesconto + estimativa.valorComDesconto);
      }
    }
    porArea.push({ id: area.id, nome: area.nome, naoAplicavel: Boolean(area.nao_se_aplica), ...grupo });
  }

  itensNaoConformes.sort((a, b) => b.estimativa.valor - a.estimativa.valor);
  const decididos = conformes + naoConformes;

  return {
    totalDeItens,
    avaliados: totalDeItens - naoAvaliados,
    conformes,
    naoConformes,
    naoSeAplica,
    naoAvaliados,
    percentualDeConformidade: decididos === 0 ? null : conformes / decididos,
    valorTotal,
    valorComDesconto,
    porOrgao,
    porArea,
    itensNaoConformes,
    itensSemRegra,
    naoConformesSemFoto,
  };
}

// ---------------------------------------------------------------------------
// Manutencao das tabelas
// ---------------------------------------------------------------------------

/** Problemas que impedem publicar. Lista vazia = pode publicar. */
export function problemasDaTabela(tabela: Pick<TabelaDeMultas, 'regras' | 'vigencia_inicio' | 'ato_normativo' | 'versao'>): string[] {
  const problemas: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tabela.vigencia_inicio || '')) problemas.push('Informe a data de início da vigência.');
  if (!String(tabela.versao || '').trim()) problemas.push('Informe o rótulo da versão.');
  if (!String(tabela.ato_normativo || '').trim()) {
    problemas.push('Informe o ato normativo que fixa os valores (portaria, lei ou decreto).');
  }
  const regras = Array.isArray(tabela.regras) ? tabela.regras : [];
  if (regras.length === 0) problemas.push('A tabela não tem nenhuma regra.');

  const vistos = new Set<string>();
  regras.forEach((r, i) => {
    const nome = r.codigo ? `Regra ${r.codigo}` : `Regra da linha ${i + 1}`;
    if (!String(r.codigo || '').trim()) problemas.push(`${nome}: falta o código.`);
    else if (vistos.has(r.codigo)) problemas.push(`${nome}: código repetido.`);
    vistos.add(r.codigo);
    if (!ORGAOS.includes(r.orgao)) problemas.push(`${nome}: órgão inválido.`);
    if (!String(r.base_legal || '').trim()) problemas.push(`${nome}: falta a base legal.`);
    const unit = numero(r.valor_unitario);
    const min = numero(r.valor_minimo);
    const max = numero(r.valor_maximo);
    if (r.tipo === 'POR_EMPREGADO' || r.tipo === 'FIXO') {
      if (unit === undefined || unit <= 0) problemas.push(`${nome}: informe o valor (maior que zero).`);
    } else if (r.tipo === 'FAIXA') {
      if (min === undefined || min < 0) problemas.push(`${nome}: informe o valor mínimo.`);
      if (max === undefined || max <= 0) problemas.push(`${nome}: informe o valor máximo.`);
      if (min !== undefined && max !== undefined && min > max) problemas.push(`${nome}: mínimo maior que o máximo.`);
    } else {
      problemas.push(`${nome}: tipo de cálculo inválido.`);
    }
    const fator = numero(r.fator_reincidencia);
    if (fator === undefined || fator < 1) problemas.push(`${nome}: fator de reincidência deve ser 1 ou mais.`);
    const desc = numero(r.desconto_percentual);
    if (desc !== undefined && (desc < 0 || desc >= 1)) problemas.push(`${nome}: desconto deve ficar entre 0% e 99%.`);
  });
  return problemas;
}

/** Codigos usados pelos modelos ativos que a tabela nao tem. */
export function codigosSemRegra(tabela: Pick<TabelaDeMultas, 'regras'>, modelos: ModeloDeChecklist[]): string[] {
  const existentes = new Set((tabela.regras || []).map((r) => r.codigo));
  const faltando = new Set<string>();
  for (const modelo of modelos || []) {
    if (!modelo?.ativo) continue;
    for (const area of modelo.areas || []) {
      for (const item of area.itens || []) {
        if (item.codigo_regra && !existentes.has(item.codigo_regra)) faltando.add(item.codigo_regra);
      }
    }
  }
  return Array.from(faltando).sort();
}

/** Diferencas de valor entre duas versoes, para mostrar antes de publicar. */
export function diferencasEntreVersoes(
  anterior: Pick<TabelaDeMultas, 'regras'> | null,
  nova: Pick<TabelaDeMultas, 'regras'>
): Array<{ codigo: string; mudanca: string }> {
  const antes = new Map((anterior?.regras || []).map((r) => [r.codigo, r]));
  const depois = new Map((nova.regras || []).map((r) => [r.codigo, r]));
  const saida: Array<{ codigo: string; mudanca: string }> = [];
  const valorDe = (r: RegraDeMulta) =>
    r.tipo === 'FAIXA' ? `${emReais(r.valor_minimo)} a ${emReais(r.valor_maximo)}` : emReais(r.valor_unitario);

  depois.forEach((r, codigo) => {
    const a = antes.get(codigo);
    if (!a) {
      saida.push({ codigo, mudanca: `nova regra: ${valorDe(r)}` });
      return;
    }
    if (valorDe(a) !== valorDe(r) || a.tipo !== r.tipo) saida.push({ codigo, mudanca: `${valorDe(a)} → ${valorDe(r)}` });
    if ((a.fator_reincidencia || 1) !== (r.fator_reincidencia || 1)) {
      saida.push({ codigo, mudanca: `reincidência ×${a.fator_reincidencia || 1} → ×${r.fator_reincidencia || 1}` });
    }
  });
  antes.forEach((_r, codigo) => {
    if (!depois.has(codigo)) saida.push({ codigo, mudanca: 'regra removida' });
  });
  return saida;
}

// ---------------------------------------------------------------------------
// Inspecao a partir do modelo
// ---------------------------------------------------------------------------

/** Copia o modelo para dentro da inspecao: editar o modelo depois nao a altera. */
export function areasDoModelo(modelo: ModeloDeChecklist): AreaInspecionada[] {
  return (modelo.areas || []).map((area) => ({
    id: area.id,
    nome: area.nome,
    descricao: area.descricao,
    itens: (area.itens || []).map((item) => ({
      ...JSON.parse(JSON.stringify(item)),
      situacao: 'NAO_AVALIADO' as const,
      fotos: [],
    })),
  }));
}

/** Avaliados / total por area, ignorando areas "nao se aplica". */
export function progressoDaArea(area: AreaInspecionada): { avaliados: number; total: number; naoConformes: number } {
  if (area.nao_se_aplica) return { avaliados: area.itens.length, total: area.itens.length, naoConformes: 0 };
  let avaliados = 0;
  let naoConformes = 0;
  for (const item of area.itens || []) {
    if (item.situacao !== 'NAO_AVALIADO') avaliados += 1;
    if (item.situacao === 'NAO_CONFORME') naoConformes += 1;
  }
  return { avaliados, total: (area.itens || []).length, naoConformes };
}

/** O que falta para concluir. Lista vazia = pode concluir. */
export function pendenciasParaConcluir(
  inspecao: Pick<InspecaoDeCampo, 'areas' | 'inspetor_nome' | 'client_id' | 'data_inspecao'>,
  tabela: Pick<TabelaDeMultas, 'regras'> | null
): string[] {
  const pendencias: string[] = [];
  if (!inspecao.client_id) pendencias.push('Selecione o cliente inspecionado.');
  if (!String(inspecao.inspetor_nome || '').trim()) pendencias.push('Informe o nome do inspetor.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inspecao.data_inspecao || '')) pendencias.push('Informe a data da inspeção.');
  if (!tabela) pendencias.push('Não há tabela de multas publicada que cubra a data da inspeção.');
  let semAvaliacao = 0;
  for (const area of inspecao.areas || []) {
    for (const item of itensDaArea(area)) if (item.situacao === 'NAO_AVALIADO') semAvaliacao += 1;
  }
  if (semAvaliacao > 0) {
    pendencias.push(`${semAvaliacao} item(ns) sem avaliação. Avalie ou marque a área inteira como "não se aplica".`);
  }
  return pendencias;
}
