/**
 * Catálogo de exames (tela 075): regras puras.
 *
 * O catálogo é o cadastro-mestre de PADRÕES de exame — periodicidade e tipos
 * (ADM, DEM, RET, PER, MRO) definidos pela equipe. Ele não é protocolo de
 * cliente nem resultado clínico: ao criar um protocolo na matriz do PCMSO
 * (aba 220) o padrão é COPIADO (snapshot), e editar o catálogo depois não
 * altera protocolo já criado. É o mesmo desenho do catálogo de riscos (070)
 * em relação ao inventário.
 *
 * O catálogo nasce VAZIO. Nenhum exame, periodicidade ou tipo é inventado
 * aqui: item entra pelo cadastro manual ou pela importação do que já existe
 * de verdade — protocolos da matriz (inclusive os modelos) e exames
 * sugeridos (`suggested_exams_pcmso`) do catálogo de riscos.
 */

import type {
  ExamCatalogItem,
  ExamMandatoryStandard,
  ExamTrigger,
  OccupationalRiskCatalogItem,
  SSTExamProtocol,
} from '@/types';

/**
 * Tipos de exame ocupacional: sigla que a equipe usa, valor canônico gravado
 * (o mesmo de `SSTExamProtocol.triggers`) e o `tpExameOcup` do S-2220.
 *
 * RET = RETORNO_TRABALHO (tpExameOcup 2) e MRO = MUDANCA_RISCO (3), nas
 * siglas pedidas para esta tela. O resto do sistema abrevia os mesmos dois
 * como RT e MR; o valor gravado é um só, então não há tradução a fazer.
 */
export const TIPOS_DE_EXAME: Array<{
  sigla: 'ADM' | 'PER' | 'RET' | 'MRO' | 'DEM';
  valor: ExamTrigger;
  rotulo: string;
  tpExameOcup: number;
}> = [
  { sigla: 'ADM', valor: 'ADMISSIONAL', rotulo: 'Admissional', tpExameOcup: 0 },
  { sigla: 'PER', valor: 'PERIODICO', rotulo: 'Periódico', tpExameOcup: 1 },
  { sigla: 'RET', valor: 'RETORNO_TRABALHO', rotulo: 'Retorno ao trabalho', tpExameOcup: 2 },
  { sigla: 'MRO', valor: 'MUDANCA_RISCO', rotulo: 'Mudança de risco ocupacional', tpExameOcup: 3 },
  { sigla: 'DEM', valor: 'DEMISSIONAL', rotulo: 'Demissional', tpExameOcup: 9 },
];

export const SIGLA_DO_TIPO: Record<ExamTrigger, string> = Object.fromEntries(
  TIPOS_DE_EXAME.map((t) => [t.valor, t.sigla])
) as Record<ExamTrigger, string>;

/** Só os valores canônicos, sem repetição, na ordem de TIPOS_DE_EXAME. */
export function triggersCanonicos(valores: unknown): ExamTrigger[] {
  const conjunto = new Set(Array.isArray(valores) ? valores : []);
  return TIPOS_DE_EXAME.map((t) => t.valor).filter((v) => conjunto.has(v));
}

/** Nome comparável: sem acento, minúsculo, espaços colapsados. */
export function normalizarNomeDeExame(nome: unknown): string {
  return String(nome ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Código da Tabela 27 comparável: só os dígitos, com zeros à esquerda até 4.
 * Aceita o formato "0281 - Audiometria" que registros antigos podem carregar.
 * Vazio quando não há código.
 */
export function codigoTabela27Comparavel(codigo: unknown): string {
  const bruto = String(codigo ?? '').split(/\s*[-–]\s*/)[0].replace(/\D/g, '');
  return bruto ? bruto.padStart(4, '0') : '';
}

/** Periodicidade legível. null é "conforme o PCMSO", não um número escondido. */
export function rotuloDaPeriodicidade(meses: number | null | undefined): string {
  if (!meses || !Number.isFinite(meses) || meses <= 0) return 'Conforme o PCMSO';
  if (meses === 1) return 'Mensal';
  if (meses % 12 === 0) {
    const anos = meses / 12;
    return anos === 1 ? 'Anual' : `A cada ${anos} anos`;
  }
  return `A cada ${meses} meses`;
}

export type NovoItemDoCatalogoDeExames = Omit<ExamCatalogItem, 'id' | 'created_at' | 'updated_at'>;

export interface PlanoDeImportacaoDeExames {
  /** Itens a criar, na ordem da primeira ocorrência. */
  novos: NovoItemDoCatalogoDeExames[];
  /** Quantos candidatos foram examinados nas duas origens. */
  candidatos: number;
  pulados: {
    /** Código (ou nome, sem código) já existe no catálogo, ativo ou não. */
    jaNoCatalogo: number;
    /** Repetido dentro da própria origem; vale a primeira ocorrência. */
    duplicadosNaOrigem: number;
    /** Protocolo ou risco desativado: não vira padrão. */
    inativos: number;
    /** Sem nome não há o que cadastrar; nome não se inventa. */
    semNome: number;
    /** Procedimento vedado em exame ocupacional (lib/pcmso.ts). */
    vedados: number;
  };
}

const NORMAS_VALIDAS: ExamMandatoryStandard[] = [
  'NR-07', 'NR-11', 'NR-15', 'NR-35', 'NR-33', 'NR-10', 'CRITERIO_MEDICO',
];

function normaValida(valor: unknown): ExamMandatoryStandard | undefined {
  return NORMAS_VALIDAS.includes(valor as ExamMandatoryStandard)
    ? (valor as ExamMandatoryStandard)
    : undefined;
}

function periodicidadeValida(valor: unknown): number | null {
  const meses = Number(valor);
  return Number.isFinite(meses) && meses > 0 ? Math.round(meses) : null;
}

function textoOuUndefined(valor: unknown): string | undefined {
  const texto = String(valor ?? '').trim();
  return texto || undefined;
}

/**
 * Planeja a importação "exames já usados", sem gravar nada.
 *
 * Fontes, nesta ordem (a primeira ocorrência manda em periodicidade, tipos e
 * norma):
 *   1. protocolos da matriz (`examProtocols`), inclusive os modelos;
 *   2. exames sugeridos do catálogo de riscos (`suggested_exams_pcmso`).
 *
 * Dedupe por código da Tabela 27; sem código, por nome normalizado. Código
 * já presente no catálogo (ativo ou desativado) é pulado — importar não
 * reativa nem duplica o que a equipe já decidiu. Protocolo/risco desativado,
 * candidato sem nome e procedimento vedado também ficam de fora, contados.
 * Nada é apagado nem alterado na matriz ou no catálogo de riscos.
 */
export function planejarImportacaoDeExames(args: {
  catalogo: ExamCatalogItem[];
  protocolos: SSTExamProtocol[];
  catalogoDeRiscos: OccupationalRiskCatalogItem[];
  /** Códigos vedados (lib/pcmso.ts PROCEDIMENTOS_VEDADOS), comparáveis. */
  codigosVedados?: Iterable<string>;
}): PlanoDeImportacaoDeExames {
  const vedados = new Set(
    Array.from(args.codigosVedados ?? []).map(codigoTabela27Comparavel).filter(Boolean)
  );

  const codigosNoCatalogo = new Set<string>();
  const nomesNoCatalogo = new Set<string>();
  for (const item of args.catalogo ?? []) {
    const codigo = codigoTabela27Comparavel(item?.exam_code_table_27);
    if (codigo) codigosNoCatalogo.add(codigo);
    const nome = normalizarNomeDeExame(item?.name);
    if (nome) nomesNoCatalogo.add(nome);
  }

  const plano: PlanoDeImportacaoDeExames = {
    novos: [],
    candidatos: 0,
    pulados: { jaNoCatalogo: 0, duplicadosNaOrigem: 0, inativos: 0, semNome: 0, vedados: 0 },
  };
  const codigosVistos = new Set<string>();
  const nomesVistos = new Set<string>();

  const considerar = (candidato: NovoItemDoCatalogoDeExames) => {
    plano.candidatos += 1;
    const nome = String(candidato.name ?? '').trim();
    if (!nome) {
      plano.pulados.semNome += 1;
      return;
    }
    const codigo = codigoTabela27Comparavel(candidato.exam_code_table_27);
    if (codigo && vedados.has(codigo)) {
      plano.pulados.vedados += 1;
      return;
    }
    const nomeNormalizado = normalizarNomeDeExame(nome);
    // Com código, a chave é o código; sem código, o nome. Um candidato com
    // código novo mas nome idêntico a item sem código já cadastrado também
    // é o mesmo exame para a equipe: pula, em vez de duplicar na tela.
    if ((codigo && codigosNoCatalogo.has(codigo)) || nomesNoCatalogo.has(nomeNormalizado)) {
      plano.pulados.jaNoCatalogo += 1;
      return;
    }
    if ((codigo && codigosVistos.has(codigo)) || nomesVistos.has(nomeNormalizado)) {
      plano.pulados.duplicadosNaOrigem += 1;
      return;
    }
    if (codigo) codigosVistos.add(codigo);
    nomesVistos.add(nomeNormalizado);
    plano.novos.push({ ...candidato, name: nome });
  };

  for (const protocolo of args.protocolos ?? []) {
    if (protocolo?.status === 'INACTIVE') {
      plano.candidatos += 1;
      plano.pulados.inativos += 1;
      continue;
    }
    considerar({
      name: protocolo?.exam_name ?? '',
      exam_code_table_27: codigoTabela27Comparavel(protocolo?.exam_code_table_27) || undefined,
      periodicity_months: periodicidadeValida(protocolo?.periodicity_months),
      triggers: triggersCanonicos(protocolo?.triggers),
      mandatory_by_standard: normaValida(protocolo?.mandatory_by_standard),
      preparation_instructions: textoOuUndefined(protocolo?.preparation_instructions),
      technical_justification: textoOuUndefined(protocolo?.technical_justification),
      status: 'ACTIVE',
      origin: 'IMPORTADO_PROTOCOLO',
    });
  }

  for (const risco of args.catalogoDeRiscos ?? []) {
    const sugeridos = Array.isArray(risco?.suggested_exams_pcmso) ? risco.suggested_exams_pcmso : [];
    for (const sugerido of sugeridos) {
      if (risco?.status === 'INACTIVE') {
        plano.candidatos += 1;
        plano.pulados.inativos += 1;
        continue;
      }
      considerar({
        name: sugerido?.exam_name ?? '',
        exam_code_table_27: codigoTabela27Comparavel(sugerido?.exam_code) || undefined,
        periodicity_months: periodicidadeValida(sugerido?.periodicity_months),
        triggers: triggersCanonicos(sugerido?.triggers),
        mandatory_by_standard: normaValida(sugerido?.mandatory_standard),
        status: 'ACTIVE',
        origin: 'IMPORTADO_CATALOGO_RISCOS',
      });
    }
  }

  return plano;
}
