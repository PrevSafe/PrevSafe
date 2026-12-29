/**
 * Criterios de avaliacao do PGR e checklist de conformidade.
 *
 * MODELOS-1 — PGR ENXUTO (29/12/2026, aprovado pelo responsavel tecnico)
 *
 * Documento = dado coletado + decisao registrada + pendencia nomeada.
 * Sairam daqui o texto de manual que o PGR imprimia: objetivo, composicao,
 * abrangencia generica, base legal transcrita, termos e definicoes, os nove
 * papeis genericos de responsabilidades (incl. o "coordenador" que a NR-01
 * nao cria), categorias de perigo com exemplos, a estrutura do registro do
 * inventario, as regras narradas do plano, as hipoteses de revisao e a guarda
 * transcritas, a lista de anexos I a VIII que nao eram anexados e as
 * advertencias de escopo. Nada disso e pedido pelo subitem 1.5.7.1
 * (inventario + plano de acao) nem pelo 1.5.4.4.2.2 (criterios).
 *
 * O que ficou e o que a norma manda detalhar: as graduacoes de severidade e
 * probabilidade por tipo de perigo, as regras de decisao e o checklist —
 * agora honesto: "Atendido" so onde o gerador conferiu dado real; sem
 * registro, "A atestar" com a pendencia nomeada na secao 7.2 do documento.
 *
 * FONTE DOS CRITERIOS
 *
 * "Modelo de PGR — Programa de Gerenciamento de Riscos (NR-01)", de
 * 23/09/2026, fornecido pelo responsavel tecnico. Segue a redacao do capitulo
 * 1.5 da NR-01 dada pela Portaria MTE 1.419/2024, em vigor desde 26/05/2026
 * (Portaria MTE 765/2025). PENDENTE DE CONFIRMACAO do responsavel tecnico:
 * se as regras escritas (nao conformidade legal leva a P5; EPI isolado reduz
 * no maximo uma graduacao; sem dados, maior graduacao plausivel; prazo de
 * 90 dias para nao conformidade; elevacao por numero de expostos) sao as que
 * ele aplica de fato. Criterio escrito e nao aplicado e pior que criterio
 * simples aplicado.
 *
 * REGRA DESTE ARQUIVO
 *
 * Nenhuma citacao normativa daqui foi escrita de memoria: toda referencia a
 * subitem esta no modelo. Quem precisar acrescentar uma que nao esteja la
 * deve conferir no texto oficial antes, e nao deduzir do contexto.
 */

export const PGR_VERSAO_DO_MODELO = 'Modelo PrevSafe de 23/09/2026';

export const PGR_NORMA_DE_REGENCIA =
  'NR-01, item 1.5 — Gerenciamento de Riscos Ocupacionais (GRO), com a redação ' +
  'das Portarias MTE nº 1.419/2024 e nº 765/2025';

/** Secao 2.3 — Gradacao da severidade. */
export const PGR_SEVERIDADE_CABECALHO =
  'A severidade é definida pela magnitude da consequência. Havendo mais de uma ' +
  'consequência possível, adota-se a de maior magnitude (subitem 1.5.4.4.4.1), ' +
  'ou seja, o pior cenário plausível.';

export const PGR_SEVERIDADE: Array<[string, string, string, string, string]> = [
  ['1', 'Leve', 'Lesão superficial, só primeiros socorros', 'Desconforto ou efeito transitório sem tratamento', 'Desconforto ou fadiga que cessa com repouso'],
  ['2', 'Menor', 'Lesão com atendimento médico, afastamento até 15 dias', 'Efeito reversível; irritante leve; agente biológico de grupo de risco 1', 'Queixa osteomuscular ou estresse reversível, sem afastamento prolongado'],
  ['3', 'Moderada', 'Fratura, queimadura extensa; afastamento superior a 15 dias sem sequela', 'Doença reversível com tratamento (dermatose, intoxicação aguda moderada); corrosivo; agente de grupo 2', 'DORT ou transtorno mental reversível com tratamento e afastamento'],
  ['4', 'Maior', 'Amputação, perda de função; incapacidade permanente parcial', 'Doença irreversível (PAIR, pneumoconiose, sensibilizante respiratório); carcinogênico suspeito (GHS 2, IARC 2A/2B, ACGIH A2); agente de grupo 3', 'Lesão osteomuscular crônica incapacitante; transtorno mental grave (ex.: após assédio ou evento traumático)'],
  ['5', 'Morte ou incapacidade total', 'Fatalidade, múltiplas vítimas, incapacidade permanente total', 'Carcinogênico comprovado (GHS 1A/1B, IARC 1, ACGIH A1); toxicidade aguda fatal; agente de grupo 4', 'Incapacidade permanente total ou risco à vida']
];

/** Secao 2.4 — Regras comuns da probabilidade. */
export const PGR_PROBABILIDADE_REGRAS: string[] = [
  'Não conformidade legal: descumprimento de requisito específico de NR aplicável ao perigo leva a probabilidade à gradação máxima (P5), conforme subitem 1.5.4.4.5.1 e Manual do GRO do MTE.',
  'Eficácia das medidas: só reduzem a probabilidade medidas implementadas, com funcionamento e manutenção evidenciados. Critério desta organização: EPI isolado reduz no máximo uma gradação; medida sem evidência não reduz.',
  'Ausência de dados: sem informação suficiente, adota-se a maior gradação plausível até que avaliação adicional a justifique reduzir.'
];

/** Secao 2.4 — Agentes fisicos e quimicos. */
export const PGR_PROBABILIDADE_FISICO_QUIMICO: Array<[string, string, string]> = [
  ['1', 'Exposição inferior a 50% do NA', 'Agente presente em quantidade insignificante, contato improvável'],
  ['2', 'De 50% do NA até abaixo do NA', 'Contato eventual, sistema fechado ou controle de engenharia eficaz'],
  ['3', 'Igual ou acima do NA e abaixo do LEO, com controle sistemático eficaz', 'Contato frequente, controles coletivos presentes e mantidos'],
  ['4', 'Igual ou acima do NA e abaixo do LEO sem controle sistemático; ou acima do LEO com EPI adequado e programa de EPI evidenciado', 'Contato habitual, controles deficientes ou apenas EPI'],
  ['5', 'Acima do LEO ou do valor teto sem controle eficaz', 'Contato habitual sem controle; ou não conformidade legal']
];

export const PGR_PROBABILIDADE_REFERENCIAS =
  'NA de agentes químicos = 50% do limite de tolerância; NA de ruído = dose 0,5 ' +
  '(subitem 6.6.1 da NR-09). Vibração: VMB com NA aren 2,5 m/s² e LEO 5 m/s²; VCI ' +
  'com NA aren 0,5 m/s² ou VDVR 9,1 m/s^1,75 e LEO aren 1,1 m/s² ou VDVR 21,0 ' +
  'm/s^1,75 (Anexo I da NR-09). Calor: Quadros 1 e 2 do Anexo III da NR-09, com ' +
  'IBUTG pela NHO 06. Sem limite na NR-15, usa-se a ACGIH.';

/** Secao 2.4 — Agentes biologicos. */
export const PGR_PROBABILIDADE_BIOLOGICO: Array<[string, string]> = [
  ['1', 'Contato improvável com fonte de agente biológico'],
  ['2', 'Contato eventual e indireto; controles eficazes (imunização, EPC, procedimentos)'],
  ['3', 'Contato frequente com material potencialmente contaminado, com controles mantidos'],
  ['4', 'Contato direto frequente com controles deficientes'],
  ['5', 'Contato direto habitual sem controles, ou não conformidade legal (ex.: NR-32)']
];

/** Secao 2.4 — Acidentes. */
export const PGR_PROBABILIDADE_ACIDENTE: Array<[string, string, string]> = [
  ['1', 'Rara (não rotineira, até anual)', 'Eliminação ou proteção coletiva eficaz, NR atendidas'],
  ['2', 'Ocasional (mensal)', 'Proteção coletiva eficaz e mantida'],
  ['3', 'Frequente (semanal)', 'Controles predominantemente administrativos e EPI, eficazes'],
  ['4', 'Diária', 'Apenas EPI ou procedimentos, ou controles com falhas; incidentes registrados'],
  ['5', 'Contínua ou diária', 'Sem controle, controles ineficazes, eventos recorrentes ou não conformidade legal']
];

/** Secao 2.4 — Ergonomicos e psicossociais. */
export const PGR_PROBABILIDADE_ERGONOMICO: Array<[string, string, string, string]> = [
  ['1', 'Eventual', 'Baixa', 'NR-17 integralmente atendida'],
  ['2', 'Eventual ou frequente', 'Baixa a moderada', 'Medidas organizacionais eficazes'],
  ['3', 'Frequente (diária, até metade da jornada)', 'Moderada', 'Medidas parciais'],
  ['4', 'Habitual (mais da metade da jornada)', 'Elevada', 'Medidas insuficientes; queixas ou afastamentos no GES'],
  ['5', 'Habitual ou contínua', 'Elevada', 'Sem medidas; não conformidade com a NR-17 (ex.: pausas do 17.4.3.1, requisitos de assentos do 17.6.6)']
];

/** Secao 2.6 — Regras de decisao. */
export const PGR_REGRAS_DE_DECISAO: string[] = [
  'Um risco só é tolerável se todos os requisitos de NR aplicáveis estiverem atendidos e mantidos. Risco tolerável não significa risco zero: os controles existentes entram no plano de ação como "manter".',
  'Toda não conformidade legal entra no plano de ação independentemente do nível, com o menor prazo entre o da classificação e 90 dias.',
  'Número de trabalhadores atingidos (subitem 1.5.5.2.1.1): dentro do mesmo nível, ordena-se por número de expostos; com 10 ou mais expostos, ou 20% ou mais do efetivo, o prazo passa ao da faixa imediatamente superior.',
  'Riscos com possibilidade de risco grave e iminente são comunicados aos trabalhadores, que podem interromper a atividade (item 1.4.3).'
];

export const PGR_STATUS_DO_PLANO =
  'Status de ação aceita: Não iniciada, Em andamento, Concluída, Concluída - eficácia ' +
  'verificada. "Atrasada" é apurado na emissão, para a ação não concluída com o prazo ' +
  'vencido. Sugestão não aceita e ação descartada não compõem o plano; a descartada ' +
  'permanece no registro com o motivo. A prorrogação de prazo exige motivo: o prazo ' +
  'original e o motivo ficam no histórico da ação e são reproduzidos na seção 5.2.';

/**
 * Secao 7.1 — Checklist de conformidade para a fiscalizacao.
 *
 * MODELOS-1: o checklist nao se autoaprova. Tres estados, alem do
 * "Nao aplicavel" do enquadramento:
 * - "Atendido": o gerador conferiu dado real (campo preenchido, registro
 *   aceito, criterio detalhado no proprio documento, como manda o
 *   1.5.4.4.2.2);
 * - "Com pendencia": ha campo/registro no sistema e ele esta faltando ou
 *   incompleto — a pendencia esta nomeada na secao 7.2;
 * - "A atestar" (`atestar`): nao ha registro no sistema que sustente o
 *   requisito (levantamento preliminar, consulta aos trabalhadores,
 *   integracao com o PCMSO, analise de acidentes, data da ultima revisao,
 *   assinatura e disponibilidade). Sai como "A atestar" E como pendencia
 *   nomeada na 7.2 — nunca como "Atendido" por existir paragrafo generico
 *   sobre o tema. Era assim que o checklist contradizia a propria secao do
 *   levantamento preliminar, que declarava a ausencia de registro.
 */
export const PGR_CHECKLIST: Array<{
  requisito: string;
  norma: string;
  onde: string;
  /**
   * Secoes de DADOS cujo nao preenchimento torna este requisito pendente.
   * Lista vazia = conferido de outro modo: criterio detalhado no documento
   * (2.3 a 2.6), perigos externos pelo campo proprio (o gerador marca pela
   * `norma`) ou hierarquia conferida acao por acao (idem).
   */
  secoes: string[];
  /** Sem registro no sistema: "A atestar", com pendencia nomeada na 7.2. */
  atestar?: string;
}> = [
  { requisito: 'PGR por estabelecimento, abrangendo todos os tipos de risco, inclusive psicossociais', norma: '1.5.3.1.1.1 e 1.5.3.1.4', onde: '1.3, 4', secoes: ['1.3'] },
  { requisito: 'Condições de trabalho da NR-17 consideradas', norma: '1.5.3.2.1', onde: '2.2, 4.4', secoes: ['2.2', '4.4'] },
  { requisito: 'Mecanismos de participação, consulta e comunicação', norma: '1.5.3.3', onde: '6.6', secoes: ['6.6'], atestar: 'sem registro de consulta nem de comunicação no sistema' },
  { requisito: 'Levantamento preliminar e riscos evidentes', norma: '1.5.4.2', onde: '2.1', secoes: ['2.1'], atestar: 'sem registro de realização no sistema' },
  // Pela norma, e nao pela secao: a 3.1 tem edificacoes e entorno, e a
  // lacuna de qualquer outra marcava este requisito.
  { requisito: 'Perigos externos previsíveis', norma: '1.5.4.3.2', onde: '3.1', secoes: [] },
  { requisito: 'Critérios de severidade, probabilidade, níveis, classificação e decisão documentados', norma: '1.5.4.4.2.2', onde: '2.3 a 2.6', secoes: [] },
  { requisito: 'Probabilidade por tipo de perigo e eficácia das medidas', norma: '1.5.4.4.5.1 a 1.5.4.4.5.4', onde: '2.4', secoes: [] },
  { requisito: 'Revisão da avaliação de riscos', norma: '1.5.4.4.6', onde: '6.9', secoes: ['6.9'], atestar: 'data da última revisão da avaliação não registrada' },
  // Plano e registro: risco sem acao aceita (5.1) ou acao aceita com o
  // registro incompleto (5.1 e 5.2) deixa os dois requisitos pendentes.
  { requisito: 'Plano de ação com cronograma, responsáveis, acompanhamento e aferição; prioridade por número de expostos', norma: '1.5.5.2', onde: '2.6, 5', secoes: ['5.1', '5.2'] },
  { requisito: 'Hierarquia de medidas com justificativa', norma: '1.4.1 "g" e 1.5.5.1.2', onde: '5.1', secoes: [] },
  { requisito: 'Registro e acompanhamento das medidas', norma: '1.5.5.3', onde: '5.2, 6.1', secoes: ['5.2', '6.1'] },
  { requisito: 'Integração com o PCMSO', norma: '1.5.5.4', onde: '6.2', secoes: ['6.2'], atestar: 'vínculo com o PCMSO e retorno de dados de saúde sem registro' },
  { requisito: 'Análise de acidentes e eventos perigosos', norma: '1.5.5.5', onde: '6.3', secoes: ['6.3'], atestar: 'análises do período, ou ausência de ocorrência, sem registro' },
  { requisito: 'Emergências e simulados com evidências', norma: '1.5.6', onde: '6.4', secoes: ['6.4'] },
  { requisito: 'Inventário com as alíneas "a" a "i"', norma: '1.5.7.3.2', onde: '4.2', secoes: ['4.2'] },
  { requisito: 'Documentos datados, assinados e disponíveis; histórico de 20 anos', norma: '1.5.7.2 e 1.5.7.3.3.1', onde: 'Capa, 6.10', secoes: ['6.10'], atestar: 'assinatura, guarda e disponibilidade a atestar na entrega' },
  { requisito: 'Contratadas: medidas no PGR ou programas da contratada, troca de informações nos dois sentidos e riscos de interação', norma: '1.5.8', onde: '6.5', secoes: ['6.5'] },
  { requisito: 'Prevenção e combate ao assédio sexual e às demais formas de violência (organizações obrigadas a constituir CIPA)', norma: '1.4.1.1', onde: '6.8', secoes: ['6.8'] }
];
