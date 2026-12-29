/**
 * Corpo dos laudos de insalubridade (NR-15) e de periculosidade (NR-16),
 * montado a partir do inventario de riscos real do cliente.
 *
 * MODELOS-3 (29/12/2026) - CONCLUSAO EM TRES ESTADOS
 *
 * A auditoria dos modelos apontou o pior achado do grupo: os laudos
 * concluiam "CARACTERIZADA/PERICULOSO" + adicional a partir de caixa
 * marcada no cadastro, sem medicao/inspecao registrada, sob titulo
 * "pericial" e sem minuta, assinatura ou data. Ressalva depois da
 * afirmacao nao descaracteriza: em reclamatoria, a conclusao e o que
 * se le.
 *
 * Agora cada agente sai em um de tres estados, e so o primeiro
 * sustenta adicional:
 *  1. CARACTERIZADO COM PROVA REGISTRADA - enquadramento completo E
 *     prova que o anexo pede (NR-15 quantitativa: medicao acima do
 *     limite, com metodologia registrada; NR-16: inspecao com
 *     delimitacao de area - campo que o cadastro ainda nao tem, logo
 *     nenhum item de NR-16 alcanca este estado hoje).
 *  2. REGISTRADO, PENDENTE DE COMPROVACAO (inconclusivo) -
 *     enquadramento marcado sem a prova, ou prova contradizendo o
 *     cadastro. Nao fixa adicional.
 *  3. DESCARACTERIZADO COM PROVA REGISTRADA - medicao abaixo do
 *     limite com metodologia. Ausencia de marcacao NAO e
 *     descaracterizacao: sai como "sem enquadramento registrado",
 *     inconclusivo.
 *
 * Sem data da avaliacao/inspecao e sem avaliador no cadastro, todo
 * laudo sai como MINUTA (pendencia nomeada) ate esses campos
 * existirem e serem preenchidos - CLT art. 195 pede pericia de
 * medico/engenheiro do trabalho, e pericia sem data nem perito da
 * coleta nao se sustenta.
 */

export type EstadoDoAgente =
  | 'CARACTERIZADO_COM_PROVA'
  | 'PENDENTE_DE_COMPROVACAO'
  | 'DESCARACTERIZADO_COM_PROVA'
  | 'SEM_ENQUADRAMENTO';

/** Uma tabela de laudo pronta para o autoTable, com o que falta declarado. */
export interface CorpoLaudo {
  linhas: string[][];
  pendencias: string[];
  conclusao: string[];
  inventarioVazio: boolean;
  /** Ha ao menos um agente caracterizado COM PROVA (sustenta adicional). */
  temCaracterizacao: boolean;
  /** Contagem por estado, para o titulo/minuta do exportador. */
  estados: Record<EstadoDoAgente, number>;
  /** Sempre true hoje: falta data da avaliacao e avaliador no cadastro. */
  minuta: boolean;
}

const LIMITACAO_INVENTARIO =
  'Minuta gerada a partir do inventário de riscos registrado neste sistema. ' +
  'Só vira laudo após inspeção/avaliação no local, com data e avaliador registrados, e assinatura do responsável.';

function nomeDoGhe(ghes: any[], gheId: string): string {
  const ghe = (ghes || []).find((g: any) => g?.id === gheId);
  if (!ghe) return 'GHE não vinculado';
  const partes = [ghe.code, ghe.name].map((p: any) => (p || '').toString().trim()).filter(Boolean);
  return partes.length > 0 ? partes.join(' — ') : 'GHE sem identificação';
}

function agenteEFonte(r: any): string {
  const agente = (r?.agent_name || '').toString().trim() || 'Agente não identificado';
  const fonte = (r?.generating_source || '').toString().trim();
  return `${agente}\nFonte geradora: ${fonte || 'não informada'}`;
}

function inventarioAtivo(risks: any[]): any[] {
  return (risks || []).filter((r: any) => r && r.status !== 'INACTIVE');
}

export const ehFatorErgonomico = (r: any): boolean =>
  String(r?.risk_category || '').toUpperCase().startsWith('ERGON')
  || Boolean(String(r?.origin_psychosocial_factor || '').trim());

export const ehRiscoDeAcidente = (r: any): boolean =>
  String(r?.risk_category || '').toUpperCase().startsWith('ACIDENTE');

const SO_FATORES_ERGONOMICOS =
  'O inventário registra apenas fatores ergonômicos, inclusive psicossociais, que não são '
  + 'agentes nem atividades abrangidos por esta norma e ficam no PGR.';

function ghesSemRisco(risks: any[], ghes: any[]): string[] {
  return (ghes || [])
    .filter((g: any) => g?.id && !(risks || []).some((r: any) => r?.ghe_id === g.id))
    .map((g: any) => nomeDoGhe(ghes, g.id));
}

const estadosZerados = (): Record<EstadoDoAgente, number> => ({
  CARACTERIZADO_COM_PROVA: 0,
  PENDENTE_DE_COMPROVACAO: 0,
  DESCARACTERIZADO_COM_PROVA: 0,
  SEM_ENQUADRAMENTO: 0
});

/** Primeiro numero de um texto ("88,5 dB(A)" -> 88.5); null se nao houver. */
function numeroDe(texto: any): number | null {
  const m = String(texto ?? '').match(/-?\d+(?:[.,]\d+)?/);
  if (!m) return null;
  const n = Number(m[0].replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

interface Avaliacao {
  texto: string;
  quantitativa: boolean;
  /** Medicao comparavel ao limite, com metodologia registrada. */
  provaQuantitativa: boolean;
  acimaDoLimite: boolean | null;
}

function avaliacaoDoRisco(r: any): Avaliacao {
  const tipo = (r?.evaluation_type || '').toString().trim().toUpperCase();
  const medicao = (r?.measured_value ?? '').toString().trim();
  const unidade = (r?.measurement_unit || '').toString().trim();
  const limite = (r?.tolerance_limit || '').toString().trim();
  const metodologia = (r?.measurement_methodology || '').toString().trim();
  const quantitativa = tipo === 'QUANTITATIVA' && medicao !== '';
  const valor = numeroDe(medicao);
  const limiteNum = numeroDe(limite);
  const comparavel = quantitativa && valor !== null && limiteNum !== null;
  return {
    quantitativa,
    provaQuantitativa: comparavel && metodologia !== '',
    acimaDoLimite: comparavel ? (valor as number) > (limiteNum as number) : null,
    texto: [
      tipo ? (quantitativa ? 'Quantitativa' : tipo === 'QUANTITATIVA' ? 'Quantitativa sem valor medido' : 'Qualitativa') : 'Tipo de avaliação não informado',
      `Medição: ${medicao ? `${medicao} ${unidade}`.trim() : 'não registrada'}`,
      `Limite de tolerância: ${limite || 'não informado'}`,
      `Metodologia: ${metodologia || 'não informada'}`
    ].join('\n')
  };
}

/** Anexos da NR-15 de avaliacao qualitativa (inspecao no local). */
function anexoQualitativoNR15(base: string): boolean {
  return /anexo\s*(?:n[ºo.]?\s*)?(13|14)\b/i.test(base);
}

const PENDENCIA_DATA_AVALIADOR =
  'Data da inspeção/avaliação e avaliador da coleta não são registrados no cadastro: ' +
  'sem eles o documento sai como minuta (CLT, art. 195).';

export function montarCorpoInsalubridade(risks: any[], ghes: any[]): CorpoLaudo {
  const ativos = inventarioAtivo(risks);
  const inventario = ativos.filter((r: any) => !ehFatorErgonomico(r) && !ehRiscoDeAcidente(r));
  const estados = estadosZerados();

  if (inventario.length === 0) {
    return {
      linhas: [],
      pendencias: [
        ativos.length > 0 ? SO_FATORES_ERGONOMICOS : 'Inventário de riscos vazio: nenhum agente registrado para este cliente.',
        'Sem agente físico, químico ou biológico no inventário, nada pôde ser confrontado com os Anexos da NR-15.',
        PENDENCIA_DATA_AVALIADOR
      ],
      conclusao: [
        'INCONCLUSIVO — nenhum agente da NR-15 no inventário registrado. Não é possível caracterizar nem descaracterizar a insalubridade (CLT, arts. 189 a 192; NR-15).',
        'Este documento não fundamenta adicional de 10%, 20% ou 40%.',
        LIMITACAO_INVENTARIO
      ],
      inventarioVazio: true,
      temCaracterizacao: false,
      estados,
      minuta: true
    };
  }

  const pendencias: string[] = [];
  const linhas: string[][] = [];
  const caracterizados: string[] = [];
  const pendentes: string[] = [];
  const descaracterizados: string[] = [];

  inventario.forEach((r: any) => {
    const ghe = nomeDoGhe(ghes, r?.ghe_id);
    const marcado = r?.insalubridade_applies === true;
    const grau = (r?.insalubridade_degree || '').toString().trim();
    const grauValido = ['10%', '20%', '40%'].includes(grau);
    const base = (r?.insalubridade_legal_basis || '').toString().trim();
    const avaliacao = avaliacaoDoRisco(r);
    const nomeAgente = r?.agent_name || 'agente não identificado';
    const rotulo = `${ghe} (${nomeAgente}${base ? ` — ${base}` : ''})`;

    let estado: EstadoDoAgente;
    let conclusao: string;

    if (marcado && (!grauValido || !base)) {
      estado = 'PENDENTE_DE_COMPROVACAO';
      const faltando = [!grauValido ? 'grau válido (10%, 20% ou 40%)' : '', !base ? 'anexo da NR-15' : ''].filter(Boolean).join(' e ');
      conclusao = `INCONCLUSIVO — enquadramento registrado incompleto: falta ${faltando}. Não fixa adicional.`;
      pendencias.push(`${rotulo}: marcado como insalubre sem ${faltando}.`);
    } else if (marcado && anexoQualitativoNR15(base)) {
      // Anexo 13/14: a prova e a inspecao descrita - campo que nao existe.
      estado = 'PENDENTE_DE_COMPROVACAO';
      conclusao =
        `INCONCLUSIVO — enquadramento registrado (${base}, grau ${grau}), pendente de comprovação: ` +
        'anexo qualitativo exige inspeção no local registrada, que o cadastro não guarda. Não fixa adicional.';
      pendentes.push(rotulo);
    } else if (marcado && avaliacao.provaQuantitativa && avaliacao.acimaDoLimite) {
      estado = 'CARACTERIZADO_COM_PROVA';
      conclusao =
        `CARACTERIZADO COM PROVA REGISTRADA — medição acima do limite, com metodologia registrada (${base}, grau ${grau}).\n` +
        `Adicional de ${grau} (CLT, art. 192), enquanto perdurar a exposição e não houver neutralização comprovada (NR-15, item 15.4).`;
      caracterizados.push(`${rotulo}, grau ${grau}`);
    } else if (marcado && avaliacao.provaQuantitativa && !avaliacao.acimaDoLimite) {
      estado = 'PENDENTE_DE_COMPROVACAO';
      conclusao =
        'INCONCLUSIVO — cadastro contraditório: marcado como insalubre, mas a medição registrada está dentro do limite. ' +
        'Confirmar enquadramento ou medição antes de concluir. Não fixa adicional.';
      pendencias.push(`${rotulo}: enquadramento marcado contradiz a medição registrada.`);
      pendentes.push(rotulo);
    } else if (marcado) {
      estado = 'PENDENTE_DE_COMPROVACAO';
      conclusao =
        `INCONCLUSIVO — enquadramento registrado (${base}, grau ${grau}), pendente de comprovação: ` +
        'sem medição comparável ao limite e com metodologia registrada. Não fixa adicional.';
      pendentes.push(rotulo);
    } else if (avaliacao.provaQuantitativa && !avaliacao.acimaDoLimite) {
      estado = 'DESCARACTERIZADO_COM_PROVA';
      conclusao = 'DESCARACTERIZADO COM PROVA REGISTRADA — medição dentro do limite, com metodologia registrada, e sem enquadramento em anexo da NR-15.';
      descaracterizados.push(rotulo);
    } else if (avaliacao.provaQuantitativa && avaliacao.acimaDoLimite) {
      estado = 'PENDENTE_DE_COMPROVACAO';
      conclusao =
        'INCONCLUSIVO — medição registrada acima do limite, mas sem enquadramento/grau registrados. ' +
        'Completar o enquadramento antes de concluir.';
      pendencias.push(`${rotulo}: medição acima do limite sem enquadramento de insalubridade registrado.`);
      pendentes.push(rotulo);
    } else {
      estado = 'SEM_ENQUADRAMENTO';
      conclusao = 'SEM ENQUADRAMENTO REGISTRADO — sem prova que caracterize ou descaracterize este agente.';
    }

    estados[estado]++;
    linhas.push([ghe, agenteEFonte(r), base || 'Anexo não informado', avaliacao.texto, conclusao]);
  });

  const semRisco = ghesSemRisco(inventario, ghes);
  if (semRisco.length > 0) {
    pendencias.push(`GHEs sem nenhum risco cadastrado, portanto não avaliados: ${semRisco.join('; ')}.`);
  }
  pendencias.push(PENDENCIA_DATA_AVALIADOR);
  pendencias.push(
    'Neutralização por EPC/EPI (NR-15, item 15.4) sem evidência registrada: eficácia declarada no cadastro não comprova neutralização.'
  );

  const conclusao: string[] = [];
  if (caracterizados.length > 0) {
    conclusao.push(`INSALUBRIDADE CARACTERIZADA COM PROVA REGISTRADA para: ${caracterizados.join('; ')}.`);
    conclusao.push(
      'Havendo mais de um agente caracterizado para o mesmo trabalhador, aplica-se apenas o grau mais elevado, vedada a cumulação (NR-15, item 15.3).'
    );
  } else {
    conclusao.push('NENHUM AGENTE CARACTERIZADO COM PROVA a partir dos registros atuais. Este documento não fundamenta adicional de insalubridade.');
  }
  if (pendentes.length > 0) {
    conclusao.push(`INCONCLUSIVO, pendente de comprovação: ${pendentes.join('; ')}.`);
  }
  if (descaracterizados.length > 0) {
    conclusao.push(`DESCARACTERIZADO COM PROVA REGISTRADA: ${descaracterizados.join('; ')}.`);
  }
  conclusao.push(LIMITACAO_INVENTARIO);

  return {
    linhas, pendencias, conclusao,
    inventarioVazio: false,
    temCaracterizacao: caracterizados.length > 0,
    estados,
    minuta: true
  };
}

export function montarCorpoPericulosidade(risks: any[], ghes: any[]): CorpoLaudo {
  const ativos = inventarioAtivo(risks);
  // So entra quem tem relacao registrada com a NR-16 (marcado ou fundamento).
  // Agente estranho (ruido, poeira) nao vira linha "nao perigoso".
  const inventario = ativos.filter((r: any) =>
    !ehFatorErgonomico(r) &&
    (r?.periculosidade_applies === true || (r?.periculosidade_legal_basis || '').toString().trim() !== '')
  );
  const estados = estadosZerados();

  if (inventario.length === 0) {
    return {
      linhas: [],
      pendencias: [
        ativos.length > 0
          ? 'Nenhuma atividade ou operação com enquadramento de periculosidade registrado no inventário.'
          : 'Inventário de riscos vazio: nenhum agente registrado para este cliente.',
        'Ausência de registro não é perícia negativa: só a inspeção no local descaracteriza.',
        PENDENCIA_DATA_AVALIADOR
      ],
      conclusao: [
        'INCONCLUSIVO — nenhuma atividade ou operação enquadrável na NR-16 consta do inventário registrado. Não é possível afirmar nem negar periculosidade (CLT, art. 193).',
        'Este documento não fundamenta o adicional de 30%.',
        LIMITACAO_INVENTARIO
      ],
      inventarioVazio: ativos.length === 0,
      temCaracterizacao: false,
      estados,
      minuta: true
    };
  }

  const pendencias: string[] = [];
  const linhas: string[][] = [];
  const pendentes: string[] = [];

  inventario.forEach((r: any) => {
    const ghe = nomeDoGhe(ghes, r?.ghe_id);
    const marcado = r?.periculosidade_applies === true;
    const base = (r?.periculosidade_legal_basis || '').toString().trim();
    const local = (r?.generating_source || '').toString().trim();
    const nomeAgente = r?.agent_name || 'agente não identificado';
    const rotulo = `${ghe} (${nomeAgente}${base ? ` — ${base}` : ''})`;

    let conclusao: string;
    if (marcado && base) {
      // Sem inspecao/delimitacao/tempo de exposicao no cadastro, nunca
      // alcanca "caracterizado com prova" hoje.
      conclusao =
        `INCONCLUSIVO — enquadramento registrado (${base}), pendente de comprovação: ` +
        'sem inspeção registrada, delimitação da área de risco e tempo de exposição no cadastro. Não fixa o adicional de 30%.';
      pendentes.push(rotulo);
    } else if (marcado) {
      conclusao = 'INCONCLUSIVO — marcado como perigoso sem o anexo da NR-16 registrado. Não fixa o adicional de 30%.';
      pendencias.push(`${rotulo}: marcado como perigoso sem fundamento legal (anexo da NR-16).`);
      pendentes.push(rotulo);
    } else {
      conclusao = 'INCONCLUSIVO — fundamento legal preenchido sem enquadramento confirmado. Cadastro inconsistente: confirmar qual é o correto.';
      pendencias.push(`${rotulo}: fundamento de periculosidade sem marcação de enquadramento.`);
      pendentes.push(rotulo);
    }
    estados.PENDENTE_DE_COMPROVACAO++;
    linhas.push([ghe, agenteEFonte(r), base || 'Anexo não informado', local || 'NÃO INFORMADO', conclusao]);
  });

  pendencias.push(
    'Delimitação das áreas de risco (planta/croqui com raios e perímetros), funções expostas e tempo/frequência de exposição não são registrados no cadastro.'
  );
  pendencias.push(PENDENCIA_DATA_AVALIADOR);

  const conclusao: string[] = [
    'NENHUMA ATIVIDADE CARACTERIZADA COM PROVA a partir dos registros atuais. Este documento não fundamenta o adicional de 30% (CLT, art. 193, § 1º).',
    `INCONCLUSIVO, pendente de comprovação por inspeção: ${pendentes.join('; ')}.`,
    LIMITACAO_INVENTARIO
  ];

  return {
    linhas, pendencias, conclusao,
    inventarioVazio: false,
    temCaracterizacao: false,
    estados,
    minuta: true
  };
}
