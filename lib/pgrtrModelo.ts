/**
 * Modelo do PGRTR (NR-31) — conteudo normativo e regras puras.
 *
 * MODELOS-2 — PGRTR DE VERDADE (29/12/2026, aprovado pelo responsavel tecnico)
 *
 * O gerador anterior era um esqueleto de duas tabelas: sem plano de acao
 * (subitem 31.3.3.2, alinea "b"), sem criterios (31.3.3.2.1, "f"), sem
 * classificacao ("e"), sem as medidas do item 31.3.5, sem a saude
 * ocupacional dos itens 31.3.6 a 31.3.12 (inclusive a unidade de saude que
 * o subitem 31.3.10.1 manda indicar NO PGRTR), sem SESTR/CIPATR, sem
 * assinatura, minuta ou pendencias — e saia "concluido" mesmo vazio, com
 * "VIGENCIA RURAL: {ano corrente}" e "Data Avaliacao: {hoje}" inventadas e
 * citacoes da numeracao antiga da NR-31 ("31.10 trabalho a ceu aberto",
 * "31.14 agentes biologicos e animais peconhentos"; no texto vigente 31.10
 * e Instalacoes Eletricas e 31.14 e Movimentacao e Armazenamento de
 * Materiais).
 *
 * Agora o PGRTR reaproveita a maquina do PGR enxuto (Modelos-1): inventario
 * rastreavel, plano de acao so com acao aceita, pendencia nomeada, minuta
 * com marca d'agua, revisao ancorada na emissao registrada (REVnn) — com o
 * conteudo proprio da NR-31 por cima. Pelo subitem 31.2.1.1, nas atividades
 * da NR-31 aplica-se somente a NR-31, salvo remissoes expressas: nao e o
 * PGR da NR-01 com capa rural. Os criterios S x P sao os mesmos do PGR
 * (lib/pgrModelo.ts), declarados como reaproveitados no documento, porque a
 * alinea "f" do subitem 31.3.3.2.1 pede os criterios adotados, nao uma
 * matriz propria da NR-31 — que nao existe.
 *
 * FONTE NORMATIVA CONFERIDA (29/12/2026): texto vigente da NR-31 publicado
 * pelo Ministerio do Trabalho e Emprego (gov.br, normas regulamentadoras
 * vigentes, arquivo nr-31-atualizada-2022-atlz.pdf): redacao dada pela
 * Portaria SEPRT n. 22.677, de 22/10/2020, retificada pela Portaria MTP
 * n. 698, de 04/04/2022, com alteracoes das Portarias MTP n. 4.219 (CIPATR
 * e assedio, 31.2.6 e 31.5), n. 4.223 e n. 4.371, de dezembro/2022. Item
 * citado neste arquivo e no gerador = item conferido nesse texto. Quem
 * precisar acrescentar citacao deve conferir no texto oficial, nao deduzir.
 *
 * REGRA DESTE ARQUIVO: funcao pura, sem import. O gerador de PDF e a
 * simulacao de conferencia leem as mesmas regras daqui — duas copias da
 * regra de dimensionamento divergem, e a que diverge e a do documento.
 */

export const PGRTR_NORMA_DE_REGENCIA =
  'NR-31 — Segurança e Saúde no Trabalho na Agricultura, Pecuária, Silvicultura, ' +
  'Exploração Florestal e Aquicultura, item 31.3 (PGRTR), redação da Portaria ' +
  'SEPRT nº 22.677/2020, retificada pela Portaria MTP nº 698/2022 e alterada ' +
  'pelas Portarias MTP nº 4.219, nº 4.223 e nº 4.371/2022';

/** Os cinco tipos que o PGRTR deve contemplar (subitem 31.3.2). */
export type TipoDeRiscoNR31 = 'QUIMICO' | 'FISICO' | 'BIOLOGICO' | 'ACIDENTES' | 'ERGONOMICO';

export const TIPOS_31_3_2: Array<{ tipo: TipoDeRiscoNR31; rotulo: string }> = [
  { tipo: 'QUIMICO', rotulo: 'Riscos químicos' },
  { tipo: 'FISICO', rotulo: 'Riscos físicos' },
  { tipo: 'BIOLOGICO', rotulo: 'Riscos biológicos' },
  { tipo: 'ACIDENTES', rotulo: 'Riscos de acidentes' },
  { tipo: 'ERGONOMICO', rotulo: 'Aspectos ergonômicos' }
];

/**
 * Tipo NR-31 de um risco do inventario, pela categoria gravada
 * (RiskCategoryType aceita com e sem acento). null: categoria fora dos
 * cinco tipos (ex.: AUSENCIA_RISCO) — nao conta como cobertura de tipo
 * nenhum, e o gerador diz isso em vez de somar em silencio.
 */
export function tipoDoRiscoNR31(categoria: unknown): TipoDeRiscoNR31 | null {
  const c = String(categoria ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .trim();
  if (c.startsWith('QUIMIC')) return 'QUIMICO';
  if (c.startsWith('FISIC')) return 'FISICO';
  if (c.startsWith('BIOLOGIC')) return 'BIOLOGICO';
  if (c.startsWith('ACIDENT')) return 'ACIDENTES';
  if (c.startsWith('ERGONOMIC')) return 'ERGONOMICO';
  return null;
}

/** Cobertura dos cinco tipos do subitem 31.3.2, contada do inventario. */
export function coberturaDosTipos(
  riscos: Array<{ risk_category?: unknown }>
): Array<{ tipo: TipoDeRiscoNR31; rotulo: string; registros: number }> {
  return TIPOS_31_3_2.map(({ tipo, rotulo }) => ({
    tipo,
    rotulo,
    registros: (riscos || []).filter((r) => tipoDoRiscoNR31(r?.risk_category) === tipo).length
  }));
}

/**
 * As medidas que o PGRTR deve estabelecer (item 31.3.5, alineas "a" a "f").
 * O cadastro nao tem campo para nenhuma delas: cada alinea sai como
 * pendencia nomeada ate existir registro — nunca como paragrafo generico
 * no presente do indicativo afirmando o que ninguem registrou.
 */
export const MEDIDAS_31_3_5: Array<{ alinea: string; tema: string; exigencia: string }> = [
  {
    alinea: 'a',
    tema: 'Trabalhos com animais',
    exigencia:
      'imunização dos trabalhadores, manipulação e eliminação de secreções, excreções e ' +
      'restos de animais, formas corretas e locais adequados de aproximação, contato e ' +
      'imobilização, reconhecimento e precauções quanto a doenças transmissíveis'
  },
  {
    alinea: 'b',
    tema: 'Condições climáticas extremas',
    exigencia:
      'orientação aos trabalhadores sobre os procedimentos a adotar e a interrupção das ' +
      'atividades quando a segurança estiver comprometida'
  },
  {
    alinea: 'c',
    tema: 'Organização do trabalho e esforço físico',
    exigencia:
      'atividades de maior esforço físico, quando possível, no período da manhã ou no ' +
      'final da tarde, e minimização dos impactos em terrenos acidentados'
  },
  {
    alinea: 'd',
    tema: 'Trânsito interno de trabalhadores e veículos',
    exigencia:
      'condições seguras nas vias internas de circulação, com sinalização visível e ' +
      'proteções físicas onde houver risco de queda de veículos'
  },
  {
    alinea: 'e',
    tema: 'Resíduos dos processos produtivos',
    exigencia:
      'eliminação, dos locais de trabalho, dos resíduos que possam gerar riscos à ' +
      'segurança e à saúde dos trabalhadores'
  },
  {
    alinea: 'f',
    tema: 'Trabalhos em faixa de linhas de energia elétrica',
    exigencia:
      'medidas para trabalhos em faixa de segurança de linhas de distribuição de energia ' +
      'elétrica, considerados os possíveis riscos de acidentes'
  }
];

/**
 * Temas proprios da NR-31 (itens 31.6 a 31.17), na numeracao vigente.
 * A verificacao tematica do PGRTR e uma tabela curta por tema: evidencia do
 * cadastro quando existe (quimicos e maquinas cadastrados, por exemplo),
 * pendencia ou nao-aplicavel fundamentado quando nao existe. Ausencia de
 * apontamento nao e conformidade.
 */
export const TEMAS_31_6_A_31_17: Array<{ item: string; tema: string }> = [
  { item: '31.6', tema: 'Medidas de proteção pessoal (EPI)' },
  { item: '31.7', tema: 'Agrotóxicos, aditivos, adjuvantes e produtos afins' },
  { item: '31.8', tema: 'Ergonomia' },
  { item: '31.9', tema: 'Transporte de trabalhadores' },
  { item: '31.10', tema: 'Instalações elétricas' },
  { item: '31.11', tema: 'Ferramentas manuais' },
  { item: '31.12', tema: 'Máquinas, equipamentos e implementos' },
  { item: '31.13', tema: 'Secadores, silos e espaços confinados' },
  { item: '31.14', tema: 'Movimentação e armazenamento de materiais' },
  { item: '31.15', tema: 'Trabalho em altura' },
  { item: '31.16', tema: 'Edificações rurais' },
  { item: '31.17', tema: 'Condições sanitárias e de conforto no trabalho rural' }
];

/** Ocasiões de exame do subitem 31.3.7, com a regra de prazo da norma. */
export const EXAMES_31_3_7: Array<{ ocasiao: string; regra: string }> = [
  { ocasiao: 'Admissional', regra: 'antes de o trabalhador assumir suas atividades (31.3.7, "a")' },
  {
    ocasiao: 'Periódico',
    regra:
      'anualmente ou em intervalos menores, quando disposto em acordo ou convenção ' +
      'coletiva ou a critério médico (31.3.7, "b")'
  },
  {
    ocasiao: 'Retorno ao trabalho',
    regra:
      'no primeiro dia do retorno, após ausência igual ou superior a 30 dias por doença ' +
      'ou acidente (31.3.7, "c")'
  },
  {
    ocasiao: 'Mudança de risco ocupacional',
    regra: 'antes da data da mudança, adequando o controle médico aos novos riscos (31.3.7, "d")'
  },
  {
    ocasiao: 'Demissional',
    regra:
      'exame clínico em até 10 dias do término do contrato; dispensável se o exame clínico ' +
      'mais recente tiver menos de 90 dias, salvo acordo ou convenção coletiva (31.3.7, "e")'
  }
];

export interface DimensionamentoSestr {
  /** O que a norma exige para este efetivo, em uma frase. */
  texto: string;
  /** Obrigacao de constituir SESTR pelo subitem 31.4.6. */
  obrigatorio: boolean;
  /** Dispensa do subitem 31.4.10 (11 a 50, com capacitacao). */
  dispensaCondicionada: boolean;
}

/**
 * SESTR (item 31.4): obrigatorio com 51 ou mais trabalhadores contratados
 * por prazo indeterminado (31.4.6), dimensionado pelo Quadro 1; de 11 a 50
 * empregados, dispensa condicionada a capacitacao do empregador ou preposto
 * (31.4.10, conteudo dos subitens 31.5.24 e 31.5.25); sem a capacitacao,
 * SESTR individual minimo ou coletivo (31.4.10.1).
 *
 * LIMITE: o cadastro nao distingue contrato por prazo determinado de
 * indeterminado. Quem chama passa o efetivo que conhece e declara a
 * limitacao no documento — este dimensionamento e sobre o numero passado,
 * nao uma afirmacao sobre o vinculo de cada trabalhador.
 */
export function dimensionarSestr(trabalhadores: number): DimensionamentoSestr {
  const n = Math.max(0, Math.trunc(trabalhadores || 0));
  if (n >= 51) {
    const quadro =
      n <= 100
        ? '1 técnico em segurança do trabalho em tempo parcial (20 h semanais)'
        : n <= 150
          ? '1 técnico em segurança do trabalho em tempo integral (36 h semanais)'
          : n <= 300
            ? '1 técnico em segurança do trabalho e 1 auxiliar/técnico em enfermagem do trabalho, em tempo integral'
            : n <= 500
              ? '1 médico do trabalho em tempo parcial (15 h semanais), 2 técnicos em segurança do trabalho e 1 auxiliar/técnico em enfermagem do trabalho'
              : n <= 1000
                ? '1 engenheiro de segurança, 1 médico do trabalho, 2 técnicos em segurança, 1 enfermeiro do trabalho e 1 auxiliar/técnico em enfermagem do trabalho'
                : n <= 3000
                  ? '1 engenheiro de segurança, 1 médico do trabalho, 3 técnicos em segurança, 1 enfermeiro do trabalho e 2 auxiliares/técnicos em enfermagem do trabalho'
                  : 'Quadro 1 da NR-31: para cada grupo de 2.000 trabalhadores ou fração acima de 3.000, 1 engenheiro de segurança, 1 médico do trabalho, 3 técnicos em segurança, 1 enfermeiro do trabalho e 2 auxiliares/técnicos em enfermagem do trabalho';
    return {
      obrigatorio: true,
      dispensaCondicionada: false,
      texto:
        `SESTR obrigatório (subitem 31.4.6: 51 ou mais trabalhadores por prazo ` +
        `indeterminado), dimensionado pelo Quadro 1 da NR-31 para ${n} trabalhador(es): ${quadro}.`
    };
  }
  if (n >= 11) {
    return {
      obrigatorio: false,
      dispensaCondicionada: true,
      texto:
        `Dispensa de constituir SESTR condicionada (subitem 31.4.10: de 11 a 50 empregados): ` +
        `só vale com capacitação do empregador rural ou preposto sobre prevenção de acidentes ` +
        `e doenças relacionadas ao trabalho, com carga horária e conteúdo dos subitens 31.5.24 ` +
        `e 31.5.25. Sem essa capacitação, o subitem 31.4.10.1 obriga SESTR individual com, no ` +
        `mínimo, um técnico em segurança do trabalho, ou SESTR coletivo.`
    };
  }
  return {
    obrigatorio: false,
    dispensaCondicionada: false,
    texto:
      `Sem obrigação de constituir SESTR neste efetivo (${n} trabalhador(es)): a obrigação do ` +
      `subitem 31.4.6 começa em 51 trabalhadores por prazo indeterminado, e a dispensa ` +
      `condicionada do subitem 31.4.10 alcança de 11 a 50 empregados.`
  };
}

export interface DimensionamentoCipatr {
  texto: string;
  obrigatoria: boolean;
  /** Representantes de cada bancada (Quadro 2), quando obrigatoria. */
  membrosPorBancada: number | null;
}

/**
 * CIPATR (item 31.5): obrigatoria com 20 ou mais empregados contratados por
 * prazo indeterminado, por estabelecimento (31.5.2), composicao paritaria
 * pelo Quadro 2 (31.5.3). Mesmo limite do SESTR: o cadastro nao distingue o
 * prazo do contrato.
 */
export function dimensionarCipatr(trabalhadores: number): DimensionamentoCipatr {
  const n = Math.max(0, Math.trunc(trabalhadores || 0));
  if (n < 20) {
    return {
      obrigatoria: false,
      membrosPorBancada: null,
      texto:
        `CIPATR não obrigatória neste efetivo (${n} trabalhador(es)): a obrigação do subitem ` +
        `31.5.2 começa em 20 empregados contratados por prazo indeterminado, por estabelecimento.`
    };
  }
  const membros = n <= 35 ? 1 : n <= 70 ? 2 : n <= 100 ? 3 : n <= 500 ? 4 : n <= 1000 ? 5 : 6;
  return {
    obrigatoria: true,
    membrosPorBancada: membros,
    texto:
      `CIPATR obrigatória (subitem 31.5.2: 20 ou mais empregados por prazo indeterminado, por ` +
      `estabelecimento), com ${membros} representante(s) dos trabalhadores e ${membros} do ` +
      `empregador (Quadro 2 da NR-31, para ${n} trabalhador(es)), mandato de 2 anos (31.5.6).`
  };
}
