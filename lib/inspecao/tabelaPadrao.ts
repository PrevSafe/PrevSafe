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
 *  - CBMBA: Lei estadual 12.929/2013, art. 12, na redacao da Lei 15.066/2025
 *    (1a multa de ocupacoes em geral entre R$ 718,57 e R$ 7.185,70; licenca
 *    vencida R$ 718,57; multas sucessivas em dobro).
 *  - ANP: Lei 9.847/1999, arts. 3o, 4o e 8o.
 *  - MAPA/ADAB: Lei 14.785/2023, art. 55. Sem tabela de valores da ADAB
 *    publicada; usa-se a faixa federal.
 *  - Ambiental: Decreto 6.514/2008, arts. 11, 61, 62 e 64.
 */
import type { RegraDeMulta, TabelaDeMultas } from '@/types/inspecao';

export const ID_DA_TABELA_PADRAO = 'tabela-multas-2026-1';

const CBMBA_FAIXA = { valor_minimo: 718.57, valor_maximo: 7185.7 };
const CBMBA_SANCOES =
  'Multas sucessivas em dobro se não regularizar no prazo dado (intervalo mínimo de 120 dias, até 3 vezes); interdição possível. Valores reajustáveis anualmente até o IPCA.';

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
  {
    codigo: 'CBMBA-ART12-I',
    orgao: 'CBMBA',
    descricao: 'Medidas de segurança contra incêndio e pânico não adotadas',
    base_legal: 'Lei 12.929/2013, art. 12, I (red. Lei 15.066/2025)',
    tipo: 'FAIXA',
    ...CBMBA_FAIXA,
    fator_reincidencia: 2,
    outras_sancoes: CBMBA_SANCOES,
    observacao: 'O Regulamento (Decreto 16.302/2015) gradua por risco, área e altura; aqui vale a faixa geral da 1ª multa.',
  },
  {
    codigo: 'CBMBA-ART12-VI',
    orgao: 'CBMBA',
    descricao: 'Edificação ou área de risco sem licença do CBMBA (AVCB, CLCB, DDRCB ou TAAC)',
    base_legal: 'Lei 12.929/2013, art. 12, VI (red. Lei 15.066/2025)',
    tipo: 'FAIXA',
    ...CBMBA_FAIXA,
    fator_reincidencia: 2,
    outras_sancoes: CBMBA_SANCOES,
  },
  {
    codigo: 'CBMBA-ART12-VII',
    orgao: 'CBMBA',
    descricao: 'Licença do CBMBA vencida',
    base_legal: 'Lei 12.929/2013, art. 12, VII (red. Lei 15.066/2025)',
    tipo: 'FIXO',
    valor_unitario: 718.57,
    fator_reincidencia: 2,
    outras_sancoes: 'Cumulável com outras infrações (até 3). ' + CBMBA_SANCOES,
  },
  {
    codigo: 'CBMBA-ART12-MANUT',
    orgao: 'CBMBA',
    descricao: 'Medidas instaladas sem manutenção ou inoperantes',
    base_legal: 'Lei 12.929/2013, art. 12; Decreto 16.302/2015, art. 21',
    tipo: 'FAIXA',
    ...CBMBA_FAIXA,
    fator_reincidencia: 2,
    outras_sancoes: CBMBA_SANCOES,
    observacao: 'Confira o enquadramento na IT 02/2016 (processo administrativo infracional).',
  },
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
    nome: 'Tabela de multas — SST rural e órgãos estaduais',
    versao: '2026.1',
    vigencia_inicio: '2026-01-30',
    ato_normativo:
      'Portaria MTE 1.131/2025 e NR-28 (Portaria MTE 104/2026); Lei BA 12.929/2013 (red. Lei 15.066/2025); Lei 9.847/1999; Lei 14.785/2023; Decreto 6.514/2008',
    situacao: 'PUBLICADA',
    regras: JSON.parse(JSON.stringify(REGRAS_PADRAO)),
    origem: 'PADRAO_DO_SISTEMA',
    notas_da_versao:
      'Versão inicial, levantada em novembro de 2026. Os valores do CBMBA da Lei 15.066/2025 vigoram 90 dias após a publicação (DOE-BA de 20/12/2025).',
    publicada_em: '2026-11-29T00:00:00.000Z',
    publicada_por: 'PrevSafe',
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
