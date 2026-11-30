/**
 * Inspecao de campo com estimativa de multas.
 *
 * Tres colecoes sincronizadas (lib/supabaseSync.ts):
 *
 *   inspectionTemplates  modelos de checklist, organizados por area;
 *   fineTables           tabelas de multas, em versoes com vigencia;
 *   fieldInspections     cada vistoria, com respostas, fotos e a tabela
 *                        de multas congelada ao concluir.
 *
 * O item do checklist nao guarda valor de multa: guarda o CODIGO da regra
 * (ex.: 'MTE-RURAL-ART18'). O valor vem da tabela vigente na data da vistoria.
 * Assim, quando a lei muda, basta publicar uma tabela nova - nenhum checklist
 * precisa ser editado, e os relatorios ja emitidos continuam com os valores
 * da tabela que valia quando foram feitos.
 */

/**
 * Orgao que aplica a multa. CBM e o Corpo de Bombeiros Militar: a legislacao
 * e as multas sao de cada estado (Lei federal 13.425/2017 so traz normas
 * gerais), entao as regras do CBM sao por UF (RegraDeMulta.uf).
 */
export type OrgaoFiscalizador = 'MTE' | 'CBM' | 'ANP' | 'MAPA_ADAB' | 'AMBIENTAL' | 'VISA' | 'ANM';

/** Unidades da federacao. */
export type UF =
  | 'AC' | 'AL' | 'AP' | 'AM' | 'BA' | 'CE' | 'DF' | 'ES' | 'GO' | 'MA' | 'MT' | 'MS' | 'MG' | 'PA'
  | 'PB' | 'PR' | 'PE' | 'PI' | 'RJ' | 'RN' | 'RS' | 'RO' | 'RR' | 'SC' | 'SP' | 'SE' | 'TO';

/**
 * Como a regra calcula:
 *   POR_EMPREGADO  valor unitario x empregados em situacao irregular
 *                  (Lei 5.889/1973, art. 18, no meio rural);
 *   FAIXA          entre minimo e maximo, pelo patamar escolhido;
 *   FIXO           valor unico.
 */
export type TipoDeCalculo = 'POR_EMPREGADO' | 'FAIXA' | 'FIXO' | 'POR_AREA' | 'FAIXA_POR_EMPREGADOS';

/**
 * FAIXA_POR_EMPREGADOS: faixa minimo-maximo escolhida pelo numero de
 * empregados do ESTABELECIMENTO (nao dos expostos). E o quadro de gradacao do
 * Anexo I da NR-28: uma regra por grau de infracao (I1 a I4) e tipo (S/M).
 */
export interface FaixaDeEmpregados {
  /** Limite superior da faixa; null = acima da ultima faixa. */
  ate: number | null;
  minimo: number;
  maximo: number;
}

/** POR_AREA: valor pela area construida (ex.: CBMMG, Decreto 47.998/2020, art. 15, § 7o). */
export interface FaixaDeArea {
  /** Limite superior da faixa, em m2; null = acima da ultima faixa. */
  ate_m2: number | null;
  valor: number;
}

/**
 * Unidade fiscal que expressa valores (UFESP, Ufemg, UPF-RS...). Muda todo
 * ano: atualizar o valor do indexador atualiza todas as regras que o usam.
 */
export interface Indexador {
  codigo: string;
  descricao: string;
  /** Valor em reais da unidade. */
  valor: number;
  /** Ato que fixou o valor, ex.: 'Resolucao SEF 5.969/2025 (exercicio 2026)'. */
  fonte?: string;
}

/** Onde, dentro da faixa, a estimativa se posiciona. */
export type PatamarDaMulta = 'MINIMO' | 'BAIXO' | 'MEDIO' | 'MAXIMO';

export interface RegraDeMulta {
  /** Chave estavel, usada pelos itens dos modelos. Nao muda entre versoes. */
  codigo: string;
  orgao: OrgaoFiscalizador;
  /**
   * Estado em que a regra vale. Vazio = vale em todo o pais. Uma tabela pode
   * ter o mesmo codigo para varias UFs; vale a da UF da inspecao.
   */
  uf?: UF;
  descricao: string;
  base_legal: string;
  tipo: TipoDeCalculo;
  /** Valores expressos nesta unidade fiscal (codigo do indexador); vazio = reais. */
  unidade?: string;
  /** POR_AREA. */
  faixas_area?: FaixaDeArea[];
  /** FAIXA_POR_EMPREGADOS. */
  faixas_empregados?: FaixaDeEmpregados[];
  /**
   * Valor que substitui o calculo na reincidencia (ex.: NR-28, 28.3.1.1:
   * 6.304 UFIR em seguranca, 3.782 em medicina). Vazio = usa o fator.
   */
  valor_reincidencia?: number;
  /** POR_EMPREGADO e FIXO. */
  valor_unitario?: number;
  /** FAIXA. */
  valor_minimo?: number;
  valor_maximo?: number;
  /** Teto da multa por auto, quando a lei fixa um. */
  teto?: number;
  /** Multiplicador na reincidencia: 1 = a lei nao preve agravamento em valor. */
  fator_reincidencia: number;
  /** Desconto por pagamento antecipado/renuncia ao recurso, em fracao (0.5 = 50%). */
  desconto_percentual?: number;
  desconto_condicao?: string;
  /** Sancoes que nao sao multa: interdicao, suspensao, crime. */
  outras_sancoes?: string;
  observacao?: string;
}

/**
 * Situacao da tabela:
 *   RASCUNHO   editavel, nao entra em calculo nenhum;
 *   PUBLICADA  imutavel; vale a partir de vigencia_inicio, ate a proxima
 *              publicada entrar em vigor.
 */
export type SituacaoDaTabela = 'RASCUNHO' | 'PUBLICADA';

export interface TabelaDeMultas {
  id: string;
  organization_id: string;
  nome: string;
  /** Rotulo livre da versao, ex.: '2026.1'. */
  versao: string;
  /** AAAA-MM-DD. */
  vigencia_inicio: string;
  /** Atos normativos que fixam os valores desta versao. */
  ato_normativo: string;
  fonte_url?: string;
  situacao: SituacaoDaTabela;
  regras: RegraDeMulta[];
  /** Unidades fiscais usadas pelas regras, com o valor em reais. */
  indexadores?: Indexador[];
  /** Versao de origem, quando criada a partir de outra. */
  derivada_de?: string;
  origem: 'PADRAO_DO_SISTEMA' | 'USUARIO';
  notas_da_versao?: string;
  publicada_em?: string;
  publicada_por?: string;
  created_at: string;
  updated_at: string;
}

export type GravidadeDoItem = 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA';

export interface ItemDoModelo {
  id: string;
  requisito: string;
  /** Item da norma ou artigo, ex.: '31.7.14 a'. */
  referencia: string;
  orgao: OrgaoFiscalizador;
  /** Codigo da regra em TabelaDeMultas.regras. */
  codigo_regra: string;
  /** Codigo de ementa do Anexo II da NR-28, quando MTE. */
  ementa?: string;
  /** Marca para conferir o codigo de ementa antes de uso formal. */
  ementa_a_conferir?: boolean;
  acao_sugerida: string;
  gravidade: GravidadeDoItem;
  /** Placas que comprovam a conformidade (codigos de lib/inspecao/placas.ts). */
  placas?: string[];
}

export interface AreaDoModelo {
  id: string;
  nome: string;
  descricao?: string;
  itens: ItemDoModelo[];
}

/** Ramo de atividade do modelo, para sugerir o modelo pela CNAE do cliente. */
export type RamoDeAtividade =
  | 'RURAL'
  | 'INDUSTRIA'
  | 'COMERCIO'
  | 'COMERCIO_ALIMENTOS'
  | 'ALIMENTACAO'
  | 'CONSTRUCAO'
  | 'MINERACAO'
  | 'SAUDE'
  | 'POSTO_COMBUSTIVEL'
  | 'TRANSPORTE'
  | 'HOTELARIA'
  | 'EDUCACAO'
  | 'SERVICOS'
  | 'GERAL';

export interface ModeloDeChecklist {
  id: string;
  organization_id: string;
  nome: string;
  descricao?: string;
  /** Ramo de atividade; vazio = qualquer ramo. */
  ramo?: RamoDeAtividade;
  norma_principal: string;
  versao: string;
  areas: AreaDoModelo[];
  origem: 'PADRAO_DO_SISTEMA' | 'USUARIO';
  ativo: boolean;
  created_at: string;
  updated_at: string;
}

export type SituacaoDoItem = 'NAO_AVALIADO' | 'CONFORME' | 'NAO_CONFORME' | 'NAO_SE_APLICA';

export interface FotoDaInspecao {
  id: string;
  /** Caminho no bucket privado prevsafe-evidencias, depois do envio. */
  storage_path?: string;
  /** Tirada sem conexao: o arquivo esta no IndexedDB deste aparelho. */
  pendente_envio?: boolean;
  legenda: string;
  tirada_em: string;
  mime: string;
  /** Hash do arquivo original, para conferencia na emissao. */
  sha256?: string;
  /** Aparelho que guarda o arquivo enquanto pendente. */
  dispositivo?: string;
}

export interface ItemInspecionado extends ItemDoModelo {
  situacao: SituacaoDoItem;
  observacao?: string;
  /** Empregados expostos a esta irregularidade (regras POR_EMPREGADO). */
  empregados_expostos?: number;
  patamar?: PatamarDaMulta;
  reincidente?: boolean;
  /** Valor ja conhecido (auto lavrado): substitui o calculo. */
  valor_arbitrado?: number;
  acao_corretiva?: string;
  prazo?: string;
  responsavel?: string;
  fotos: FotoDaInspecao[];
  /** Item incluido em campo, fora do modelo. */
  avulso?: boolean;
  avaliado_em?: string;
}

export interface AreaInspecionada {
  id: string;
  nome: string;
  descricao?: string;
  /** A area inteira nao existe no estabelecimento. */
  nao_se_aplica?: boolean;
  /**
   * Empregados expostos nesta area. Vale para os itens da area que nao
   * informam o seu; vazio = o padrao da inspecao.
   */
  empregados_expostos?: number;
  observacao?: string;
  itens: ItemInspecionado[];
}

export type SituacaoDaInspecao = 'EM_CAMPO' | 'CONCLUIDA';

/** A tabela como estava ao concluir. O relatorio usa esta copia, nunca a atual. */
export interface TabelaCongelada {
  id: string;
  nome: string;
  versao: string;
  vigencia_inicio: string;
  ato_normativo: string;
  regras: RegraDeMulta[];
  indexadores?: Indexador[];
  congelada_em: string;
}

export interface InspecaoDeCampo {
  id: string;
  organization_id: string;
  client_id: string;
  unit_id?: string;
  /** Estado do estabelecimento: escolhe as regras estaduais (Corpo de Bombeiros). */
  uf?: UF;
  /** Area construida, para regras POR_AREA e para o relatorio. */
  area_construida_m2?: number;
  titulo: string;
  /** AAAA-MM-DD: escolhe a tabela de multas vigente. */
  data_inspecao: string;
  modelo_id: string;
  modelo_nome: string;
  modelo_versao: string;
  /** Copiados do modelo na abertura (relatorio e metodologia). */
  norma_principal?: string;
  ramo?: RamoDeAtividade;
  inspetor_nome: string;
  inspetor_registro?: string;
  inspetor_profile_id?: string;
  acompanhante_nome?: string;
  acompanhante_cargo?: string;
  /** Empregados expostos por item, quando o item nao informa o seu. */
  empregados_padrao: number;
  patamar_padrao: PatamarDaMulta;
  /** Escolha manual da tabela; vazio = a vigente na data da inspecao. */
  tabela_escolhida_id?: string;
  areas: AreaInspecionada[];
  localizacao?: {
    latitude: number;
    longitude: number;
    precisaoMetros: number;
    obtidaEm: string;
  } | null;
  observacoes_gerais?: string;
  conclusao?: string;
  situacao: SituacaoDaInspecao;
  tabela_congelada?: TabelaCongelada;
  concluida_em?: string;
  relatorio_emitido_em?: string;
  created_at: string;
  updated_at: string;
}
