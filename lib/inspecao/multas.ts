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
 *   5. Regra com UF (Corpo de Bombeiros) so vale na inspecao daquela UF;
 *      sem regra para a UF, o item fica "sem regra" - nunca se usa a lei de
 *      outro estado.
 *   6. Valores podem vir em unidade fiscal (UFESP, Ufemg, UPF-RS); o valor
 *      da unidade fica na tabela (indexadores) e e convertido aqui.
 *   7. E ESTIMATIVA. O valor real depende do agente, do numero de empregados
 *      relacionados no auto e das circunstancias - o relatorio diz isso.
 */

import type {
  AreaInspecionada,
  FaixaDeEmpregados,
  Indexador,
  UF,
  InspecaoDeCampo,
  ItemInspecionado,
  ModeloDeChecklist,
  OrgaoFiscalizador,
  PatamarDaMulta,
  RegraDeMulta,
  TabelaCongelada,
  TabelaDeMultas,
} from '@/types/inspecao';

export const ORGAOS: OrgaoFiscalizador[] = ['MTE', 'CBM', 'VISA', 'ANM', 'ANP', 'MAPA_ADAB', 'AMBIENTAL'];

export const UFS: Array<{ uf: UF; nome: string }> = [
  { uf: 'AC', nome: 'Acre' }, { uf: 'AL', nome: 'Alagoas' }, { uf: 'AP', nome: 'Amapá' }, { uf: 'AM', nome: 'Amazonas' },
  { uf: 'BA', nome: 'Bahia' }, { uf: 'CE', nome: 'Ceará' }, { uf: 'DF', nome: 'Distrito Federal' }, { uf: 'ES', nome: 'Espírito Santo' },
  { uf: 'GO', nome: 'Goiás' }, { uf: 'MA', nome: 'Maranhão' }, { uf: 'MT', nome: 'Mato Grosso' }, { uf: 'MS', nome: 'Mato Grosso do Sul' },
  { uf: 'MG', nome: 'Minas Gerais' }, { uf: 'PA', nome: 'Pará' }, { uf: 'PB', nome: 'Paraíba' }, { uf: 'PR', nome: 'Paraná' },
  { uf: 'PE', nome: 'Pernambuco' }, { uf: 'PI', nome: 'Piauí' }, { uf: 'RJ', nome: 'Rio de Janeiro' }, { uf: 'RN', nome: 'Rio Grande do Norte' },
  { uf: 'RS', nome: 'Rio Grande do Sul' }, { uf: 'RO', nome: 'Rondônia' }, { uf: 'RR', nome: 'Roraima' }, { uf: 'SC', nome: 'Santa Catarina' },
  { uf: 'SP', nome: 'São Paulo' }, { uf: 'SE', nome: 'Sergipe' }, { uf: 'TO', nome: 'Tocantins' },
];

/** 'ba', 'Bahia ' -> 'BA'; o que nao for UF vira undefined. */
export function normalizarUf(valor: unknown): UF | undefined {
  const texto = String(valor ?? '').trim();
  if (!texto) return undefined;
  const sigla = texto.toUpperCase();
  if (UFS.some((u) => u.uf === sigla)) return sigla as UF;
  const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return UFS.find((u) => semAcento(u.nome) === semAcento(texto))?.uf;
}

export const ROTULO_DO_ORGAO: Record<OrgaoFiscalizador, string> = {
  MTE: 'MTE — Inspeção do Trabalho',
  CBM: 'Corpo de Bombeiros Militar (estadual)',
  ANP: 'ANP — Combustíveis',
  MAPA_ADAB: 'MAPA / defesa agropecuária — Agrotóxicos',
  AMBIENTAL: 'Ambiental — órgão estadual / IBAMA',
  VISA: 'Vigilância Sanitária (ANVISA / estadual / municipal)',
  ANM: 'ANM — Agência Nacional de Mineração',
};

export const SIGLA_DO_ORGAO: Record<OrgaoFiscalizador, string> = {
  MTE: 'MTE',
  CBM: 'CBM',
  ANP: 'ANP',
  MAPA_ADAB: 'MAPA',
  AMBIENTAL: 'Ambiental',
  VISA: 'VISA',
  ANM: 'ANM',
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

/** Nome do orgao com a UF quando e estadual. */
export function rotuloDoOrgao(orgao: OrgaoFiscalizador, uf?: string | null): string {
  if (orgao === 'CBM' && uf) return `Corpo de Bombeiros Militar — ${uf}`;
  return ROTULO_DO_ORGAO[orgao] || orgao;
}

/** Sigla com a UF quando o orgao e estadual: 'CBM-BA'. */
export function siglaDoOrgao(orgao: OrgaoFiscalizador, uf?: string | null): string {
  if (orgao === 'CBM' && uf) return `CBM-${uf}`;
  return SIGLA_DO_ORGAO[orgao] || orgao;
}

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
    indexadores: JSON.parse(JSON.stringify(tabela.indexadores || [])),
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

/**
 * A regra do codigo para a UF: a da propria UF; senao a nacional (sem UF).
 * Regra de outra UF nunca serve.
 */
export function regraPorCodigo(
  tabela: Pick<TabelaDeMultas, 'regras'> | null | undefined,
  codigo: string,
  uf?: string | null
): RegraDeMulta | undefined {
  const candidatas = (tabela?.regras || []).filter((r) => r.codigo === codigo);
  if (uf) {
    const daUf = candidatas.find((r) => r.uf === uf);
    if (daUf) return daUf;
  }
  return candidatas.find((r) => !r.uf);
}

/** UFs que tem regra propria para o codigo. */
export function ufsComRegra(tabela: Pick<TabelaDeMultas, 'regras'> | null | undefined, codigo: string): UF[] {
  return Array.from(new Set((tabela?.regras || []).filter((r) => r.codigo === codigo && r.uf).map((r) => r.uf as UF))).sort();
}

/** UFs com alguma regra do Corpo de Bombeiros na tabela. */
export function ufsDosBombeiros(tabela: Pick<TabelaDeMultas, 'regras'> | null | undefined): UF[] {
  return Array.from(new Set((tabela?.regras || []).filter((r) => r.orgao === 'CBM' && r.uf).map((r) => r.uf as UF))).sort();
}

function indexadorDe(indexadores: Indexador[] | undefined, codigo?: string): Indexador | undefined {
  if (!codigo) return undefined;
  return (indexadores || []).find((i) => i.codigo === codigo);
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
  /** Item nao conforme cuja regra nao existe na tabela (ou nao para a UF). */
  semRegra: boolean;
}

export interface ContextoDoCalculo {
  /** Expostos: vale para regras POR_EMPREGADO (a area pode mudar). */
  empregadosPadrao: number;
  /** Empregados do estabelecimento: faixa do Anexo I da NR-28 (a area nao muda). */
  empregadosDoEstabelecimento?: number;
  patamarPadrao: PatamarDaMulta;
  uf?: string | null;
  areaM2?: number | null;
  indexadores?: Indexador[];
}

const ZERO: EstimativaDoItem = { valor: 0, valorComDesconto: 0, memoria: '', semRegra: false };

function quantia(valor: number, unidade: string | undefined): string {
  if (!unidade) return emReais(valor);
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 4 })} ${unidade}`;
}

export function estimarItem(
  item: Pick<
    ItemInspecionado,
    'situacao' | 'codigo_regra' | 'empregados_expostos' | 'patamar' | 'reincidente' | 'valor_arbitrado'
  > & { orgao?: OrgaoFiscalizador },
  regra: RegraDeMulta | undefined,
  contexto: ContextoDoCalculo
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
    const estadual = item.orgao === 'CBM';
    const memoria = estadual
      ? contexto.uf
        ? `Sem regra do Corpo de Bombeiros de ${contexto.uf} na tabela — cadastre a regra da UF ou informe o valor`
        : 'Informe a UF da inspeção para calcular a multa do Corpo de Bombeiros'
      : `Regra ${item.codigo_regra || '—'} ausente da tabela`;
    return { valor: 0, valorComDesconto: 0, memoria, semRegra: true };
  }

  // Unidade fiscal: a regra fala em UFESP/Ufemg/UPF; a conta sai em reais.
  let paraReais = 1;
  let sufixoUnidade = '';
  if (regra.unidade) {
    const ind = indexadorDe(contexto.indexadores, regra.unidade);
    if (!ind || !(ind.valor > 0)) {
      return { valor: 0, valorComDesconto: 0, memoria: `Valor da unidade ${regra.unidade} não informado na tabela`, semRegra: true };
    }
    paraReais = ind.valor;
    sufixoUnidade = ` × R$ ${ind.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}/${regra.unidade}`;
  }

  const fator = item.reincidente && !(regra.tipo === 'FAIXA_POR_EMPREGADOS' && (numero(regra.valor_reincidencia) ?? 0) > 0)
    ? Math.max(1, numero(regra.fator_reincidencia) ?? 1)
    : 1;
  const sufixoReinc = item.reincidente && fator > 1 ? ` × ${fator} (reincidência)` : '';
  let base = 0; // na unidade da regra
  let memoria = '';

  if (regra.tipo === 'POR_EMPREGADO') {
    const unitario = numero(regra.valor_unitario) ?? 0;
    const informados = numero(item.empregados_expostos);
    const empregados = Math.max(1, Math.round(informados ?? contexto.empregadosPadrao ?? 1));
    base = unitario * empregados;
    memoria = `${quantia(unitario, regra.unidade)} × ${empregados} empregado(s)`;
    const teto = numero(regra.teto);
    if (teto !== undefined && teto > 0 && base > teto) {
      base = teto;
      memoria += ` (limitado ao teto de ${quantia(teto, regra.unidade)})`;
    }
  } else if (regra.tipo === 'FAIXA') {
    const minimo = numero(regra.valor_minimo) ?? 0;
    const maximo = Math.max(minimo, numero(regra.valor_maximo) ?? minimo);
    const patamar = item.patamar || contexto.patamarPadrao || 'MINIMO';
    base = minimo + (maximo - minimo) * FRACAO_DO_PATAMAR[patamar];
    memoria = minimo === maximo
      ? `Valor fixado em ${quantia(minimo, regra.unidade)}`
      : `Faixa ${quantia(minimo, regra.unidade)} a ${quantia(maximo, regra.unidade)}, patamar ${ROTULO_DO_PATAMAR[patamar].toLowerCase()}`;
    if (regra.unidade) memoria += ` = ${quantia(arredondar(base), regra.unidade)}`;
  } else if (regra.tipo === 'FAIXA_POR_EMPREGADOS') {
    const total = Math.max(1, Math.round(numero(contexto.empregadosDoEstabelecimento) ?? contexto.empregadosPadrao ?? 1));
    const faixa = faixaDeEmpregados(regra.faixas_empregados, total);
    const reincidenciaFixa = numero(regra.valor_reincidencia);
    if (item.reincidente && reincidenciaFixa !== undefined && reincidenciaFixa > 0) {
      const valorR = arredondar(reincidenciaFixa * paraReais);
      const descontoR = regra.desconto_percentual || 0;
      return {
        valor: valorR,
        valorComDesconto: arredondar(valorR * (1 - descontoR)),
        memoria: `Reincidência: valor fixo de ${quantia(reincidenciaFixa, regra.unidade)}${sufixoUnidade}`,
        semRegra: false,
      };
    }
    if (!faixa) {
      return { valor: 0, valorComDesconto: 0, memoria: 'Regra sem faixas de empregados', semRegra: true };
    }
    const patamar = item.patamar || contexto.patamarPadrao || 'MINIMO';
    const minimo = numero(faixa.minimo) ?? 0;
    const maximo = Math.max(minimo, numero(faixa.maximo) ?? minimo);
    base = minimo + (maximo - minimo) * FRACAO_DO_PATAMAR[patamar];
    memoria = `${total} empregado(s) no estabelecimento: faixa ${rotuloDaFaixaDeEmpregados(regra.faixas_empregados, faixa)}, ${quantia(minimo, regra.unidade)} a ${quantia(maximo, regra.unidade)}, patamar ${ROTULO_DO_PATAMAR[patamar].toLowerCase()}`;
    if (regra.unidade) memoria += ` = ${quantia(arredondar(base), regra.unidade)}`;
  } else if (regra.tipo === 'POR_AREA') {
    const faixas = [...(regra.faixas_area || [])].sort((a, b) => (a.ate_m2 ?? Infinity) - (b.ate_m2 ?? Infinity));
    const area = numero(contexto.areaM2);
    const faixa = area === undefined ? faixas[0] : faixas.find((f) => f.ate_m2 === null || area <= f.ate_m2) || faixas[faixas.length - 1];
    base = numero(faixa?.valor) ?? 0;
    memoria = area === undefined
      ? `Área não informada: menor faixa, ${quantia(base, regra.unidade)}`
      : `Área de ${area.toLocaleString('pt-BR')} m²: ${quantia(base, regra.unidade)}`;
  } else {
    base = numero(regra.valor_unitario) ?? 0;
    memoria = `Valor fixo de ${quantia(base, regra.unidade)}`;
  }

  const valor = arredondar(base * paraReais * fator);
  const desconto = regra.desconto_percentual || 0;
  return {
    valor,
    valorComDesconto: arredondar(valor * (1 - desconto)),
    memoria: memoria + sufixoUnidade + sufixoReinc,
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

/** Faixas em ordem crescente; a ultima (ate = null) cobre o resto. */
function faixasOrdenadas(faixas: FaixaDeEmpregados[] | undefined): FaixaDeEmpregados[] {
  return [...(faixas || [])].sort((a, b) => (a.ate ?? Infinity) - (b.ate ?? Infinity));
}

export function faixaDeEmpregados(faixas: FaixaDeEmpregados[] | undefined, total: number): FaixaDeEmpregados | undefined {
  const fs = faixasOrdenadas(faixas);
  return fs.find((f) => f.ate === null || total <= f.ate) || fs[fs.length - 1];
}

/** "101 a 250", "1 a 10", "mais de 1000". */
export function rotuloDaFaixaDeEmpregados(faixas: FaixaDeEmpregados[] | undefined, faixa: FaixaDeEmpregados): string {
  const fs = faixasOrdenadas(faixas);
  const i = fs.indexOf(faixa);
  const de = i <= 0 ? 1 : (fs[i - 1].ate ?? 0) + 1;
  return faixa.ate === null ? `mais de ${de - 1}` : `${de} a ${faixa.ate}`;
}

/** "10=630-729; 25=730-830; *=1508-1646" (ate empregados = minimo-maximo). */
export function faixasDeEmpregadosParaTexto(faixas?: FaixaDeEmpregados[], separador = '; '): string {
  const n = (v: number) => String(v).replace('.', ',');
  return faixasOrdenadas(faixas)
    .map((f) => `${f.ate === null ? '*' : f.ate}=${n(f.minimo)}-${n(f.maximo)}`)
    .join(separador);
}

export function textoParaFaixasDeEmpregados(texto: string): FaixaDeEmpregados[] | undefined {
  const lerN = (x: string) => {
    const t = String(x || '').trim().replace(/\s/g, '');
    if (!t) return undefined;
    const v = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
    return Number.isFinite(v) ? v : undefined;
  };
  const faixas = String(texto || '')
    .split(/;|\n/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const [ate, valores = ''] = x.split('=').map((y) => y.trim());
      const [min, max] = valores.split(/\s*[-–]\s*/);
      const minimo = lerN(min) ?? 0;
      return { ate: ate === '*' || ate === '' ? null : lerN(ate) ?? null, minimo, maximo: lerN(max) ?? minimo };
    });
  return faixas.length ? faixas : undefined;
}

/** Orgaos com algum item na inspecao (os demais nao aparecem no resumo). */
export function orgaosDaInspecao(inspecao: Pick<InspecaoDeCampo, 'areas'>): OrgaoFiscalizador[] {
  const presentes = new Set((inspecao.areas || []).flatMap((a) => (a.itens || []).map((i) => i.orgao)));
  const lista = ORGAOS.filter((o) => presentes.has(o));
  return lista.length ? lista : ORGAOS;
}

export function contextoDaInspecao(
  inspecao: Pick<InspecaoDeCampo, 'empregados_padrao' | 'patamar_padrao' | 'uf' | 'area_construida_m2'>,
  tabela: Pick<TabelaDeMultas, 'indexadores'> | null
): ContextoDoCalculo {
  return {
    empregadosPadrao: Math.max(1, Math.round(numero(inspecao.empregados_padrao) ?? 1)),
    empregadosDoEstabelecimento: Math.max(1, Math.round(numero(inspecao.empregados_padrao) ?? 1)),
    patamarPadrao: inspecao.patamar_padrao || 'MINIMO',
    uf: inspecao.uf || null,
    areaM2: numero(inspecao.area_construida_m2) ?? null,
    indexadores: tabela?.indexadores || [],
  };
}

/** Contexto de uma area: os expostos da area substituem o padrao da inspecao. */
export function contextoDaArea(contexto: ContextoDoCalculo, area: Pick<AreaInspecionada, 'empregados_expostos'>): ContextoDoCalculo {
  const daArea = numero(area.empregados_expostos);
  return daArea !== undefined && daArea >= 1 ? { ...contexto, empregadosPadrao: Math.round(daArea) } : contexto;
}

export function resumirInspecao(
  inspecao: Pick<InspecaoDeCampo, 'areas' | 'empregados_padrao' | 'patamar_padrao' | 'uf' | 'area_construida_m2'>,
  tabela: Pick<TabelaDeMultas, 'regras' | 'indexadores'> | null
): ResumoDaInspecao {
  const porOrgao = Object.fromEntries(ORGAOS.map((o) => [o, totaisVazios()])) as Record<OrgaoFiscalizador, TotaisDoGrupo>;
  const contexto = contextoDaInspecao(inspecao, tabela);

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
    const contextoArea = contextoDaArea(contexto, area);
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
        const regra = regraPorCodigo(tabela, item.codigo_regra, contexto.uf);
        const estimativa = estimarItem(item, regra, contextoArea);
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
export function problemasDaTabela(
  tabela: Pick<TabelaDeMultas, 'regras' | 'vigencia_inicio' | 'ato_normativo' | 'versao' | 'indexadores'>
): string[] {
  const problemas: string[] = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tabela.vigencia_inicio || '')) problemas.push('Informe a data de início da vigência.');
  if (!String(tabela.versao || '').trim()) problemas.push('Informe o rótulo da versão.');
  if (!String(tabela.ato_normativo || '').trim()) {
    problemas.push('Informe o ato normativo que fixa os valores (portaria, lei ou decreto).');
  }
  const indexadores = tabela.indexadores || [];
  const codigosInd = new Set<string>();
  indexadores.forEach((ind) => {
    if (!String(ind.codigo || '').trim()) problemas.push('Unidade fiscal sem código.');
    else if (codigosInd.has(ind.codigo)) problemas.push(`Unidade fiscal ${ind.codigo} repetida.`);
    codigosInd.add(ind.codigo);
    if (!(numero(ind.valor) !== undefined && (ind.valor as number) > 0)) problemas.push(`Unidade fiscal ${ind.codigo}: informe o valor em reais.`);
  });

  const regras = Array.isArray(tabela.regras) ? tabela.regras : [];
  if (regras.length === 0) problemas.push('A tabela não tem nenhuma regra.');

  const vistos = new Set<string>();
  regras.forEach((r, i) => {
    const nome = r.codigo ? `Regra ${r.codigo}${r.uf ? ` (${r.uf})` : ''}` : `Regra da linha ${i + 1}`;
    const chave = `${r.codigo}|${r.uf || ''}`;
    if (!String(r.codigo || '').trim()) problemas.push(`${nome}: falta o código.`);
    else if (vistos.has(chave)) problemas.push(`${nome}: código repetido para a mesma UF.`);
    vistos.add(chave);
    if (!ORGAOS.includes(r.orgao)) problemas.push(`${nome}: órgão inválido.`);
    if (r.orgao === 'CBM' && !r.uf) problemas.push(`${nome}: regra do Corpo de Bombeiros precisa da UF (a lei é estadual).`);
    if (r.uf && !UFS.some((u) => u.uf === r.uf)) problemas.push(`${nome}: UF inválida.`);
    if (!String(r.base_legal || '').trim()) problemas.push(`${nome}: falta a base legal.`);
    if (r.unidade && !codigosInd.has(r.unidade)) problemas.push(`${nome}: a unidade ${r.unidade} não está cadastrada nas unidades fiscais da tabela.`);
    const unit = numero(r.valor_unitario);
    const min = numero(r.valor_minimo);
    const max = numero(r.valor_maximo);
    if (r.tipo === 'POR_EMPREGADO' || r.tipo === 'FIXO') {
      if (unit === undefined || unit <= 0) problemas.push(`${nome}: informe o valor (maior que zero).`);
    } else if (r.tipo === 'FAIXA') {
      if (min === undefined || min < 0) problemas.push(`${nome}: informe o valor mínimo.`);
      if (max === undefined || max <= 0) problemas.push(`${nome}: informe o valor máximo.`);
      if (min !== undefined && max !== undefined && min > max) problemas.push(`${nome}: mínimo maior que o máximo.`);
    } else if (r.tipo === 'FAIXA_POR_EMPREGADOS') {
      const faixas = r.faixas_empregados || [];
      if (faixas.length === 0) problemas.push(`${nome}: informe as faixas de empregados.`);
      if (faixas.some((f) => !(numero(f.minimo) !== undefined && numero(f.maximo) !== undefined && (f.minimo as number) >= 0 && (f.maximo as number) >= (f.minimo as number))))
        problemas.push(`${nome}: faixa de empregados com mínimo/máximo inválido.`);
      if (faixas.filter((f) => f.ate === null).length !== 1) problemas.push(`${nome}: a última faixa de empregados deve ficar em aberto ("mais de").`);
    } else if (r.tipo === 'POR_AREA') {
      const faixas = r.faixas_area || [];
      if (faixas.length === 0) problemas.push(`${nome}: informe as faixas de área.`);
      if (faixas.some((f) => !(numero(f.valor) !== undefined && (f.valor as number) > 0))) problemas.push(`${nome}: faixa de área sem valor.`);
      if (faixas.filter((f) => f.ate_m2 === null).length !== 1) problemas.push(`${nome}: a última faixa de área deve ficar em aberto ("acima de").`);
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

/** Descricao curta do valor da regra, para telas e relatorio. */
export function descreverValorDaRegra(r: RegraDeMulta): string {
  const q = (v?: number) => quantia(numero(v) ?? 0, r.unidade);
  if (r.tipo === 'FAIXA') return r.valor_minimo === r.valor_maximo ? q(r.valor_minimo) : `${q(r.valor_minimo)} a ${q(r.valor_maximo)}`;
  if (r.tipo === 'POR_EMPREGADO') return `${q(r.valor_unitario)} por empregado`;
  if (r.tipo === 'FAIXA_POR_EMPREGADOS') {
    const fs = faixasOrdenadas(r.faixas_empregados);
    return fs.length ? `${q(fs[0].minimo)} a ${q(fs[fs.length - 1].maximo)} conforme o nº de empregados` : '—';
  }
  if (r.tipo === 'POR_AREA') {
    const fs = [...(r.faixas_area || [])].sort((a, b) => (a.ate_m2 ?? Infinity) - (b.ate_m2 ?? Infinity));
    return fs.length ? `${q(fs[0].valor)} a ${q(fs[fs.length - 1].valor)} conforme a área` : '—';
  }
  return q(r.valor_unitario);
}

/** Diferencas entre duas versoes, para mostrar antes de publicar. */
export function diferencasEntreVersoes(
  anterior: Pick<TabelaDeMultas, 'regras' | 'indexadores'> | null,
  nova: Pick<TabelaDeMultas, 'regras' | 'indexadores'>
): Array<{ codigo: string; mudanca: string }> {
  const chave = (r: RegraDeMulta) => `${r.codigo}${r.uf ? ` (${r.uf})` : ''}`;
  const antes = new Map((anterior?.regras || []).map((r) => [chave(r), r]));
  const depois = new Map((nova.regras || []).map((r) => [chave(r), r]));
  const saida: Array<{ codigo: string; mudanca: string }> = [];

  depois.forEach((r, codigo) => {
    const a = antes.get(codigo);
    if (!a) {
      saida.push({ codigo, mudanca: `nova regra: ${descreverValorDaRegra(r)}` });
      return;
    }
    if (descreverValorDaRegra(a) !== descreverValorDaRegra(r) || a.tipo !== r.tipo) {
      saida.push({ codigo, mudanca: `${descreverValorDaRegra(a)} → ${descreverValorDaRegra(r)}` });
    }
    if ((a.fator_reincidencia || 1) !== (r.fator_reincidencia || 1)) {
      saida.push({ codigo, mudanca: `reincidência ×${a.fator_reincidencia || 1} → ×${r.fator_reincidencia || 1}` });
    }
  });
  antes.forEach((_r, codigo) => {
    if (!depois.has(codigo)) saida.push({ codigo, mudanca: 'regra removida' });
  });

  const indAntes = new Map((anterior?.indexadores || []).map((i) => [i.codigo, i]));
  for (const ind of nova.indexadores || []) {
    const a = indAntes.get(ind.codigo);
    if (!a) saida.push({ codigo: ind.codigo, mudanca: `nova unidade fiscal: ${emReais(ind.valor)}` });
    else if (a.valor !== ind.valor) saida.push({ codigo: ind.codigo, mudanca: `${emReais(a.valor)} → ${emReais(ind.valor)}` });
  }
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
  inspecao: Pick<InspecaoDeCampo, 'areas' | 'inspetor_nome' | 'client_id' | 'data_inspecao' | 'uf'>,
  tabela: Pick<TabelaDeMultas, 'regras'> | null
): string[] {
  const pendencias: string[] = [];
  if (!inspecao.client_id) pendencias.push('Selecione o cliente inspecionado.');
  if (!String(inspecao.inspetor_nome || '').trim()) pendencias.push('Informe o nome do inspetor.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(inspecao.data_inspecao || '')) pendencias.push('Informe a data da inspeção.');
  if (!tabela) pendencias.push('Não há tabela de multas publicada que cubra a data da inspeção.');
  if (!inspecao.uf) pendencias.push('Informe a UF do estabelecimento (a multa do Corpo de Bombeiros é estadual).');
  let semAvaliacao = 0;
  for (const area of inspecao.areas || []) {
    for (const item of itensDaArea(area)) if (item.situacao === 'NAO_AVALIADO') semAvaliacao += 1;
  }
  if (semAvaliacao > 0) {
    pendencias.push(`${semAvaliacao} item(ns) sem avaliação. Avalie ou marque a área inteira como "não se aplica".`);
  }
  return pendencias;
}
