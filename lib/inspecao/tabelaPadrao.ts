/**
 * Tabela de multas que acompanha o sistema (versao 2026.1).
 *
 * Valores levantados em fontes oficiais em novembro de 2026. Quando a lei
 * mudar, NAO edite este arquivo: crie uma nova versao na tela Tabelas de
 * multas (Inspecoes de campo > Tabelas de multas), informe o ato normativo e
 * a data de inicio da vigencia, e publique. A versao do sistema continua
 * valendo para as inspecoes anteriores a essa data.
 *
 * Fontes:
 *  - MTE: Lei 5.889/1973, art. 18; NR-28, item 28.3.2 (Portaria MTE 104/2026);
 *    valor do Anexo I da Portaria MTP 667/2021, na redacao da Portaria MTE
 *    1.131/2025 (R$ 392,89 por empregado em situacao irregular).
 *  - Corpo de Bombeiros (estadual, por UF): BA (Lei 12.929/2013, red. Lei
 *    15.066/2025), MG (Decreto 47.998/2020, em Ufemg por area), SP (Decreto
 *    69.118/2024, 10 a 10.000 UFESP) e RS (Decreto 51.803/2014, 110/140
 *    UPF-RS). Demais UFs: cadastrar numa nova versao.
 *  - MTE urbano (industria, comercio, construcao, saude...): NR-28, item
 *    28.3.1 e Anexo I (gradacao em UFIR por grau I1-I4, tipo S/M e numero de
 *    empregados do estabelecimento); reincidencia, embaraco ou fraude: art.
 *    201, paragrafo unico, da CLT (28.3.1.1: 6.304 UFIR S / 3.782 UFIR M).
 *    UFIR convertida por R$ 1,0641 (ultimo valor, Lei 10.522/2002). O item
 *    28.3.3 (Portaria MTE 104/2026) preve reajuste anual: ao sair o ato,
 *    atualize o valor do indexador UFIR numa nova versao.
 *  - Vigilancia Sanitaria: Lei 6.437/1977, art. 2o, par. 1o (MP 2.190-34/2001).
 *  - ANM: Decreto 9.406/2018, art. 53 (red. Decreto 11.197/2022); Res. ANM 122/2022.
 *  - ANP: Lei 9.847/1999, arts. 3o, 4o e 8o.
 *  - MAPA/ADAB: Lei 14.785/2023, art. 55. Sem tabela de valores da ADAB
 *    publicada; usa-se a faixa federal.
 *  - Ambiental: Decreto 6.514/2008, arts. 11, 61, 62 e 64.
 */
import type { Indexador, RegraDeMulta, TabelaDeMultas } from '@/types/inspecao';

export const ID_DA_TABELA_PADRAO = 'tabela-multas-2026-1';

// ---------------------------------------------------------------------------
// Corpo de Bombeiros: uma regra por UF. Os codigos sao os mesmos em todos os
// estados (o item do checklist aponta para o codigo); a UF da inspecao escolhe
// qual vale. Estado sem regra aqui: o item fica "sem regra" ate alguem
// cadastrar a da UF numa nova versao da tabela - nunca se usa a lei de outro
// estado.
// ---------------------------------------------------------------------------

const CODIGOS_CBM = {
  MEDIDAS: { codigo: 'CBM-MEDIDAS-AUSENTES', descricao: 'Medidas de segurança contra incêndio e pânico não instaladas' },
  LICENCA: { codigo: 'CBM-SEM-LICENCA', descricao: 'Edificação ou área de risco sem licença do Corpo de Bombeiros' },
  VENCIDA: { codigo: 'CBM-LICENCA-VENCIDA', descricao: 'Licença do Corpo de Bombeiros vencida' },
  MANUT: { codigo: 'CBM-SEM-MANUTENCAO', descricao: 'Medidas instaladas sem manutenção ou inoperantes' },
  INFLAM: { codigo: 'CBM-INFLAMAVEIS', descricao: 'GLP ou inflamáveis armazenados em desacordo com as ITs' },
} as const;

// BA — Lei 12.929/2013, art. 12, na redacao da Lei 15.066/2025.
const BA_FAIXA = { valor_minimo: 718.57, valor_maximo: 7185.7 };
const BA_SANCOES =
  'Multas sucessivas em dobro se não regularizar no prazo dado (intervalo mínimo de 120 dias, até 3 vezes); interdição possível. Valores reajustáveis anualmente até o IPCA.';
const REGRAS_CBM_BA: RegraDeMulta[] = [
  { ...CODIGOS_CBM.MEDIDAS, orgao: 'CBM', uf: 'BA', base_legal: 'Lei BA 12.929/2013, art. 12, I (red. Lei 15.066/2025)', tipo: 'FAIXA', ...BA_FAIXA, fator_reincidencia: 2, outras_sancoes: BA_SANCOES,
    observacao: 'O Regulamento (Decreto 16.302/2015) gradua por risco, área e altura; aqui vale a faixa geral da 1ª multa.' },
  { ...CODIGOS_CBM.LICENCA, orgao: 'CBM', uf: 'BA', base_legal: 'Lei BA 12.929/2013, art. 12, VI (red. Lei 15.066/2025)', tipo: 'FAIXA', ...BA_FAIXA, fator_reincidencia: 2, outras_sancoes: BA_SANCOES },
  { ...CODIGOS_CBM.VENCIDA, orgao: 'CBM', uf: 'BA', base_legal: 'Lei BA 12.929/2013, art. 12, VII (red. Lei 15.066/2025)', tipo: 'FIXO', valor_unitario: 718.57, fator_reincidencia: 2,
    outras_sancoes: 'Cumulável com outras infrações (até 3). ' + BA_SANCOES },
  { ...CODIGOS_CBM.MANUT, orgao: 'CBM', uf: 'BA', base_legal: 'Lei BA 12.929/2013, art. 12; Decreto 16.302/2015, art. 21', tipo: 'FAIXA', ...BA_FAIXA, fator_reincidencia: 2, outras_sancoes: BA_SANCOES,
    observacao: 'Confira o enquadramento na IT 02/2016 (processo administrativo infracional).' },
  { ...CODIGOS_CBM.INFLAM, orgao: 'CBM', uf: 'BA', base_legal: 'Lei BA 12.929/2013, art. 12, I (red. Lei 15.066/2025) e ITs do CBMBA', tipo: 'FAIXA', ...BA_FAIXA, fator_reincidencia: 2, outras_sancoes: BA_SANCOES },
];

// MG — Lei 14.130/2001; Decreto 47.998/2020, arts. 14 e 15 (§ 7o na redacao do
// Decreto 48.028/2020). A multa vem pela area da edificacao, em Ufemg.
const MG_FAIXAS = [
  { ate_m2: 200, valor: 150 },
  { ate_m2: 930, valor: 400 },
  { ate_m2: 1500, valor: 950 },
  { ate_m2: 5000, valor: 1600 },
  { ate_m2: null, valor: 2400 },
];
const MG_SANCOES =
  'A multa só vem depois de advertência escrita e 60 dias sem regularizar (art. 15, §§ 1º e 2º). Persistindo 30 dias, nova multa em dobro e cumulativa (§ 3º); depois, cassação do AVCB e interdição. F-6 e F-7 pagam sempre a faixa máxima.';
const regraMg = (c: { codigo: string; descricao: string }, inciso: string, obs?: string): RegraDeMulta => ({
  ...c, orgao: 'CBM', uf: 'MG', base_legal: `Lei MG 14.130/2001; Decreto 47.998/2020, art. 14, ${inciso}, e art. 15, § 7º`,
  tipo: 'POR_AREA', unidade: 'UFEMG', faixas_area: MG_FAIXAS, fator_reincidencia: 2, outras_sancoes: MG_SANCOES, observacao: obs,
});
const REGRAS_CBM_MG: RegraDeMulta[] = [
  regraMg(CODIGOS_CBM.MEDIDAS, 'I'),
  regraMg(CODIGOS_CBM.LICENCA, 'I', 'Sem AVCB, enquadra-se nos incisos I ou II do art. 14.'),
  regraMg(CODIGOS_CBM.VENCIDA, 'I', 'Enquadramento da licença vencida a confirmar com o CBMMG (IT 45).'),
  regraMg(CODIGOS_CBM.MANUT, 'III'),
  regraMg(CODIGOS_CBM.INFLAM, 'II'),
];

// SP — Lei Complementar 1.257/2015; Decreto 69.118/2024 (revogou o 63.911/2018),
// art. 44: 10 a 10.000 UFESP; art. 45: reincidencia em dobro.
const SP_OBS =
  'O Anexo C do decreto calcula por grupo de infração (Anexo B), fator de risco e fator de área; aqui vale a faixa geral do art. 44. Prazo para corrigir de até 180 dias antes da multa.';
const regraSp = (c: { codigo: string; descricao: string }): RegraDeMulta => ({
  ...c, orgao: 'CBM', uf: 'SP', base_legal: 'LC SP 1.257/2015; Decreto 69.118/2024, arts. 44 e 45',
  tipo: 'FAIXA', unidade: 'UFESP', valor_minimo: 10, valor_maximo: 10000, fator_reincidencia: 2,
  outras_sancoes: 'Persistindo a infração após o prazo, reincidência com multa em dobro (art. 45); depois, embargo ou interdição.',
  observacao: SP_OBS,
});
const REGRAS_CBM_SP: RegraDeMulta[] = Object.values(CODIGOS_CBM).map(regraSp);

// RS — Lei Complementar 14.376/2013; Decreto 51.803/2014, art. 14 (red. Decreto
// 57.103/2023): media 110 UPF-RS, grave 140 UPF-RS; leve so advertencia.
// Desconto de 60% (Decreto 58.888/2026, art. 20, § 2o).
const regraRs = (c: { codigo: string; descricao: string }): RegraDeMulta => ({
  ...c, orgao: 'CBM', uf: 'RS', base_legal: 'LC RS 14.376/2013; Decreto 51.803/2014, art. 14 (red. Decreto 57.103/2023)',
  tipo: 'FAIXA', unidade: 'UPF-RS', valor_minimo: 110, valor_maximo: 140, fator_reincidencia: 1,
  desconto_percentual: 0.6,
  desconto_condicao: 'Reconhecer a infração e pagar no prazo da defesa (Decreto 58.888/2026, art. 20, § 2º); não acumula com as atenuantes',
  outras_sancoes: 'Infração leve: advertência. Multa diária de 1/100 da multa após 30 dias, até 90 dias; interdição. Atenuante de 50% para MEI, ME e EPP.',
  observacao: 'Mínimo = infração média (110 UPF-RS); máximo = grave (140 UPF-RS). Confira a natureza na RTCBMRS nº 05, parte 06.',
});
const REGRAS_CBM_RS: RegraDeMulta[] = Object.values(CODIGOS_CBM).map(regraRs);

// ---------------------------------------------------------------------------
// MTE fora do meio rural: NR-28, Anexo I (gradacao de multas, em UFIR).
// Faixas por numero de empregados do estabelecimento; [minimo, maximo] por
// grau de infracao. O grau e o tipo (S/M) de cada item vem do Anexo II.
// ---------------------------------------------------------------------------

const LIMITES_NR28 = [10, 25, 50, 100, 250, 500, 1000, null] as const;
/** [I1, I2, I3, I4] por faixa, cada um [minimo, maximo]. Valores como impressos na NR-28 (ex.: 51-100, I1 = 964, nao 937). */
const GRADACAO_NR28: Record<'S' | 'M', Array<Array<[number, number]>>> = {
  S: [
    [[630, 729], [1129, 1393], [1691, 2091], [2252, 2792]],
    [[730, 830], [1394, 1664], [2092, 2495], [2793, 3334]],
    [[831, 936], [1665, 1935], [2496, 2898], [3335, 3876]],
    [[964, 1104], [1936, 2200], [2899, 3302], [3877, 4418]],
    [[1105, 1241], [2201, 2471], [3303, 3718], [4419, 4948]],
    [[1242, 1374], [2472, 2748], [3719, 4121], [4949, 5490]],
    [[1375, 1507], [2749, 3020], [4122, 4525], [5491, 6033]],
    [[1508, 1646], [3021, 3284], [4526, 4929], [6034, 6304]],
  ],
  M: [
    [[378, 428], [676, 839], [1015, 1254], [1350, 1680]],
    [[429, 498], [840, 1002], [1255, 1500], [1681, 1998]],
    [[499, 580], [1003, 1166], [1501, 1746], [1999, 2320]],
    [[581, 662], [1167, 1324], [1747, 1986], [2321, 2648]],
    [[663, 744], [1325, 1482], [1987, 2225], [2649, 2976]],
    [[745, 826], [1483, 1646], [2226, 2471], [2977, 3297]],
    [[827, 906], [1647, 1810], [2472, 2717], [3298, 3618]],
    [[907, 990], [1811, 1973], [2718, 2957], [3619, 3782]],
  ],
};

function regraNr28(tipo: 'S' | 'M', grau: 1 | 2 | 3 | 4): RegraDeMulta {
  const nomeTipo = tipo === 'S' ? 'segurança do trabalho' : 'medicina do trabalho';
  return {
    codigo: `MTE-NR28-${tipo}${grau}`,
    orgao: 'MTE',
    descricao: `Infração a NR (exceto rural) — grau I${grau}, ${nomeTipo}`,
    base_legal: 'CLT, art. 201; NR-28, item 28.3.1 e Anexo I (gradação de multas); grau e tipo pelo Anexo II',
    tipo: 'FAIXA_POR_EMPREGADOS',
    unidade: 'UFIR',
    faixas_empregados: LIMITES_NR28.map((ate, i) => {
      const [minimo, maximo] = GRADACAO_NR28[tipo][i][grau - 1];
      return { ate, minimo, maximo };
    }),
    valor_reincidencia: tipo === 'S' ? 6304 : 3782,
    fator_reincidencia: 1,
    desconto_percentual: 0.5,
    desconto_condicao: 'Pagamento em até 10 dias da notificação, com renúncia ao recurso (CLT, art. 636, § 6º)',
    outras_sancoes: 'Embargo ou interdição em grave e iminente risco (NR-3). Reincidência, embaraço ou resistência à fiscalização: valor máximo do art. 201, parágrafo único (NR-28, 28.3.1.1).',
    observacao:
      'A faixa sai do número de empregados do estabelecimento (quadro geral), não dos expostos. Cada item com ementa própria pode gerar auto próprio.',
  };
}

const REGRAS_NR28: RegraDeMulta[] = (['S', 'M'] as const).flatMap((t) => ([1, 2, 3, 4] as const).map((g) => regraNr28(t, g)));

// ---------------------------------------------------------------------------
// Vigilancia Sanitaria: Lei 6.437/1977, art. 2o, par. 1o (redacao da MP
// 2.190-34/2001). Classe pelo art. 4o (atenuante = leve; uma agravante =
// grave; duas ou mais = gravissima). Em dobro na reincidencia (art. 2o,
// par. 2o). Estados e municipios com codigo sanitario proprio aplicam os seus
// valores: cadastre a regra com a UF para que ela prevaleca.
// ---------------------------------------------------------------------------
function regraVisa(codigo: string, classe: string, inciso: string, minimo: number, maximo: number): RegraDeMulta {
  return {
    codigo,
    orgao: 'VISA',
    descricao: `Infração sanitária ${classe}`,
    base_legal: `Lei 6.437/1977, art. 2º, § 1º, ${inciso}, e art. 4º; infração típica no art. 10`,
    tipo: 'FAIXA',
    valor_minimo: minimo,
    valor_maximo: maximo,
    fator_reincidencia: 2,
    outras_sancoes:
      'Advertência, apreensão e inutilização de produtos, interdição parcial ou total do estabelecimento, cancelamento da licença sanitária (art. 2º).',
    observacao:
      'A classe depende das circunstâncias atenuantes e agravantes (arts. 4º, 7º e 8º) e a autoridade considera a capacidade econômica do infrator. Primeira infração com atenuante tende à advertência ou multa leve.',
  };
}

const REGRAS_VISA: RegraDeMulta[] = [
  regraVisa('VISA-LEVE', 'leve', 'I', 2000, 75000),
  regraVisa('VISA-GRAVE', 'grave', 'II', 75000, 200000),
  regraVisa('VISA-GRAVISSIMA', 'gravíssima', 'III', 200000, 1500000),
];

// ---------------------------------------------------------------------------
// ANM: Decreto 9.406/2018, art. 53 (red. Decreto 11.197/2022): multa de
// R$ 2 mil a R$ 1 bilhao conforme a gravidade; em dobro na reincidencia
// (par. 4o). Dosimetria (porte e nivel de gravidade) na Resolucao ANM 122/2022.
// ---------------------------------------------------------------------------
const REGRAS_ANM: RegraDeMulta[] = [
  {
    codigo: 'ANM-INFRACAO',
    orgao: 'ANM',
    descricao: 'Infração ao Código de Mineração ou à Política Nacional de Segurança de Barragens',
    base_legal: 'Decreto-Lei 227/1967; Decreto 9.406/2018, arts. 52 a 54-C (red. Decreto 11.197/2022); Lei 12.334/2010',
    tipo: 'FAIXA',
    valor_minimo: 2000,
    valor_maximo: 1000000000,
    fator_reincidencia: 2,
    outras_sancoes: 'Advertência, multa diária, suspensão das atividades, apreensão, caducidade do título minerário.',
    observacao:
      'O valor real sai da dosimetria da Resolução ANM 122/2022 (faixa pelo porte do empreendimento e nível de gravidade 1 a 5). Use o patamar mínimo como piso e informe o valor arbitrado quando houver cálculo pela resolução.',
  },
];

export const INDEXADORES_PADRAO: Indexador[] = [
  { codigo: 'UFIR', descricao: 'Unidade Fiscal de Referência (multas da NR-28)', valor: 1.0641, fonte: 'Último valor da UFIR (extinta pela Lei 10.522/2002); NR-28, 28.3.3, prevê reajuste anual por portaria' },
  { codigo: 'UFESP', descricao: 'Unidade Fiscal do Estado de São Paulo', valor: 38.42, fonte: 'Comunicado DICAR 88/2025 — exercício 2026' },
  { codigo: 'UFEMG', descricao: 'Unidade Fiscal do Estado de Minas Gerais', valor: 5.7899, fonte: 'Resolução SEF 5.969/2025 — exercício 2026' },
  { codigo: 'UPF-RS', descricao: 'Unidade Padrão Fiscal do Rio Grande do Sul', valor: 28.3264, fonte: 'IN RE 111/2025 — exercício 2026' },
];

export const REGRAS_PADRAO: RegraDeMulta[] = [
  {
    codigo: 'MTE-RURAL-ART18',
    orgao: 'MTE',
    descricao: 'Infração à NR-31 em atividade rural — multa por empregado em situação irregular',
    base_legal: 'Lei 5.889/1973, art. 18; NR-28, item 28.3.2 (Portaria MTE 104/2026); valor da Portaria MTE 1.131/2025',
    tipo: 'POR_EMPREGADO',
    valor_unitario: 392.89,
    fator_reincidencia: 1,
    desconto_percentual: 0.5,
    desconto_condicao: 'Pagamento em até 10 dias da notificação, com renúncia ao recurso (CLT, art. 636, § 6º)',
    observacao:
      'Cada item corresponde a um código de ementa e pode gerar auto próprio. A tabela do MTE não prevê dobra em valor para esta linha: se o auto vier agravado, use o valor arbitrado.',
  },
  ...REGRAS_NR28,
  ...REGRAS_VISA,
  ...REGRAS_ANM,
  ...REGRAS_CBM_BA,
  ...REGRAS_CBM_MG,
  ...REGRAS_CBM_SP,
  ...REGRAS_CBM_RS,
  {
    codigo: 'ANP-ART3-I',
    orgao: 'ANP',
    descricao: 'Ponto de abastecimento sem autorização ou registro da ANP',
    base_legal: 'Lei 9.847/1999, art. 3º, I',
    tipo: 'FAIXA',
    valor_minimo: 50000,
    valor_maximo: 200000,
    fator_reincidencia: 1,
    desconto_percentual: 0.3,
    desconto_condicao: 'Renúncia ao recurso e pagamento no prazo (Lei 9.847/1999, art. 4º, § 3º)',
    outras_sancoes: 'Interdição e apreensão. Reincidência leva à suspensão da atividade (art. 8º), não a multa em dobro.',
  },
  {
    codigo: 'ANP-ART3-IX',
    orgao: 'ANP',
    descricao: 'Instalação de armazenamento ou abastecimento construída ou operada em desacordo com as normas',
    base_legal: 'Lei 9.847/1999, art. 3º, IX',
    tipo: 'FAIXA',
    valor_minimo: 5000,
    valor_maximo: 2000000,
    fator_reincidencia: 1,
    desconto_percentual: 0.3,
    desconto_condicao: 'Renúncia ao recurso e pagamento no prazo (Lei 9.847/1999, art. 4º, § 3º)',
    observacao: 'Gradação pela gravidade, vantagem obtida, condição econômica e antecedentes (art. 4º).',
  },
  {
    codigo: 'ANP-ART3-XII',
    orgao: 'ANP',
    descricao: 'Alterações cadastrais do ponto de abastecimento não comunicadas',
    base_legal: 'Lei 9.847/1999, art. 3º, XII',
    tipo: 'FAIXA',
    valor_minimo: 5000,
    valor_maximo: 10000,
    fator_reincidencia: 1,
    desconto_percentual: 0.3,
    desconto_condicao: 'Renúncia ao recurso e pagamento no prazo (Lei 9.847/1999, art. 4º, § 3º)',
  },
  {
    codigo: 'ANP-ART3-VIII',
    orgao: 'ANP',
    descricao: 'Normas de segurança do comércio ou da estocagem de combustíveis descumpridas, com perigo direto e iminente',
    base_legal: 'Lei 9.847/1999, art. 3º, VIII (red. Lei 14.993/2024)',
    tipo: 'FAIXA',
    valor_minimo: 20000,
    valor_maximo: 1000000,
    fator_reincidencia: 1,
    desconto_percentual: 0.3,
    desconto_condicao: 'Renúncia ao recurso e pagamento no prazo (Lei 9.847/1999, art. 4º, § 3º)',
    outras_sancoes: 'Interdição total ou parcial e apreensão (art. 5º). Segunda reincidência leva à suspensão da atividade (art. 8º).',
  },
  {
    codigo: 'ANP-ART3-XI',
    orgao: 'ANP',
    descricao: 'Combustível comercializado fora de especificação ou com vício de qualidade ou quantidade',
    base_legal: 'Lei 9.847/1999, art. 3º, XI',
    tipo: 'FAIXA',
    valor_minimo: 20000,
    valor_maximo: 5000000,
    fator_reincidencia: 1,
    desconto_percentual: 0.3,
    desconto_condicao: 'Renúncia ao recurso e pagamento no prazo (Lei 9.847/1999, art. 4º, § 3º)',
    outras_sancoes: 'Interdição e apreensão do produto (art. 5º). Segunda reincidência leva à suspensão da atividade (art. 8º).',
  },
  {
    codigo: 'ANP-ART3-XV',
    orgao: 'ANP',
    descricao: 'Informações obrigatórias ao consumidor não fornecidas ou em desacordo (quadro de avisos, preços, bandeira)',
    base_legal: 'Lei 9.847/1999, art. 3º, XV',
    tipo: 'FAIXA',
    valor_minimo: 5000,
    valor_maximo: 50000,
    fator_reincidencia: 1,
    desconto_percentual: 0.3,
    desconto_condicao: 'Renúncia ao recurso e pagamento no prazo (Lei 9.847/1999, art. 4º, § 3º)',
  },
  {
    codigo: 'MAPA-ART55',
    orgao: 'MAPA_ADAB',
    descricao: 'Infração à lei dos agrotóxicos (uso, armazenamento, transporte, embalagens)',
    base_legal: 'Lei 14.785/2023, art. 55',
    tipo: 'FAIXA',
    valor_minimo: 2000,
    valor_maximo: 2000000,
    fator_reincidencia: 2,
    outras_sancoes:
      'Multa diária se a infração continuar. Pode ser crime: art. 56 (produto irregular, 3 a 9 anos) e art. 57 (embalagens e resíduos, 2 a 4 anos).',
    observacao:
      'Sem tabela de valores publicada pela ADAB: usa a faixa federal. A ADAB também aplica a Lei estadual 10.434/2006 (Decreto 11.414/2009).',
  },
  {
    codigo: 'AMB-DEC6514-ART64',
    orgao: 'AMBIENTAL',
    descricao: 'Produto tóxico (inclui embalagens de agrotóxico) em desacordo com a lei',
    base_legal: 'Decreto 6.514/2008, art. 64',
    tipo: 'FAIXA',
    valor_minimo: 500,
    valor_maximo: 2000000,
    fator_reincidencia: 2,
    outras_sancoes: 'Reincidência em até 5 anos: triplo se for a mesma infração, dobro se diferente (art. 11).',
    observacao: 'Referência: o INEMA aplicou R$ 5.000 por descarte irregular de embalagens (DOE-BA, 01/04/2026).',
  },
  {
    codigo: 'AMB-DEC6514-ART66',
    orgao: 'AMBIENTAL',
    descricao: 'Atividade potencialmente poluidora sem licença ambiental, em desacordo com ela ou sem cumprir condicionantes',
    base_legal: 'Decreto 6.514/2008, art. 66 e parágrafo único, II',
    tipo: 'FAIXA',
    valor_minimo: 500,
    valor_maximo: 10000000,
    fator_reincidencia: 2,
    outras_sancoes: 'Embargo ou suspensão da atividade. Posto revendedor depende de licença ambiental (Resolução CONAMA 273/2000).',
  },
  {
    codigo: 'AMB-DEC6514-ART62',
    orgao: 'AMBIENTAL',
    descricao: 'Lançamento de óleo, combustível ou resíduos em desacordo com a lei',
    base_legal: 'Decreto 6.514/2008, art. 62, V (multas do art. 61)',
    tipo: 'FAIXA',
    valor_minimo: 5000,
    valor_maximo: 50000000,
    fator_reincidencia: 2,
    outras_sancoes: 'Reincidência em até 5 anos: triplo se for a mesma infração (art. 11). Obriga a reparar o dano.',
  },
];

export function tabelaPadrao(organizationId = ''): TabelaDeMultas {
  return {
    id: ID_DA_TABELA_PADRAO,
    organization_id: organizationId,
    nome: 'Tabela de multas — MTE (rural e NR-28) e outros órgãos',
    versao: '2026.1',
    vigencia_inicio: '2026-01-30',
    ato_normativo:
      'Portaria MTE 1.131/2025 e NR-28, Anexo I (Portarias DNSST 3/1992 e MTE 104/2026); Corpo de Bombeiros: Lei BA 12.929/2013 (red. Lei 15.066/2025), Decreto MG 47.998/2020, Decreto SP 69.118/2024, Decreto RS 51.803/2014; Lei 6.437/1977 (vigilância sanitária); Decreto 9.406/2018 (ANM); Lei 9.847/1999; Lei 14.785/2023; Decreto 6.514/2008',
    situacao: 'PUBLICADA',
    regras: JSON.parse(JSON.stringify(REGRAS_PADRAO)),
    indexadores: JSON.parse(JSON.stringify(INDEXADORES_PADRAO)),
    origem: 'PADRAO_DO_SISTEMA',
    notas_da_versao:
      'Versão inicial, levantada em novembro de 2026. Inclui a gradação da NR-28 (Anexo I, em UFIR) para estabelecimentos fora do meio rural. Os valores do CBM-BA da Lei 15.066/2025 vigoram 90 dias após a publicação (DOE-BA de 20/12/2025).',
    publicada_em: '2026-11-29T00:00:00.000Z',
    publicada_por: 'PrevSafe',
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
