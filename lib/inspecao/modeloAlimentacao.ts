/**
 * Modelo padrao: alimentacao fora do lar — restaurantes, lanchonetes, bares,
 * pizzarias, cozinhas e afins (CNAE 56).
 *
 * MTE: graus e ementas do Anexo II da NR-28 (consolidada ate a Portaria MTE
 * 1.758/2026), multa pela gradacao do Anexo I (regras MTE-NR28-*). O Anexo
 * VII da NR-12 vale tambem para bares e restaurantes (amaciador, moedor,
 * serra de fita).
 *
 * Vigilancia Sanitaria: RDC ANVISA 216/2004 (servicos de alimentacao) e Lei
 * 6.437/1977; codigo sanitario estadual ou municipal, quando houver,
 * prevalece (cadastre a regra com a UF).
 *
 * Itens marcados a conferir: grau e tipo do Anexo II conferidos; a
 * correspondencia texto-subitem deve ser revista antes de uso formal.
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';
import { itensDoVarejo } from '@/lib/inspecao/modeloVarejoAlimentos';

export const ID_DO_MODELO_ALIMENTACAO = 'modelo-alimentacao';

const AREAS: AreaDoModelo[] = [
  {
    id: 'res-area-01-gestao',
    nome: 'Gestão de SST e documentos',
    descricao: 'GRO/PGR, ordens de serviço, capacitação, PCMSO e CIPA',
    itens: itensDaIndustria(['ind-001', 'ind-002', 'ind-003', 'ind-004', 'ind-005', 'ind-006', 'ind-007', 'ind-008', 'ind-009', 'ind-010'], 'res-i'),
  },
  {
    id: 'res-area-02-cozinha',
    nome: 'Cozinha e área de preparo',
    descricao: 'Fogões, fornos, fritadeiras, coifa, facas e piso',
    itens: [
      item('res-001', 'Fogões, fornos, chapas e fritadeiras em bom estado, estáveis e com superfícies quentes sinalizadas', 'NR-12, 12.5.1', 'MTE-NR28-S4', 'Corrigir defeitos e sinalizar superfícies quentes', { ementa: '312358-8', conferir: true, placas: ['AL-07'] }),
      item('res-002', 'Luvas térmicas, avental e calçado antiderrapante fornecidos e em uso na cozinha', 'NR-6, 6.5.1 c', 'MTE-NR28-S4', 'Fornecer e exigir o EPI da cozinha', { ementa: '206051-5', placas: ['OB-04', 'OB-06'] }),
      item('res-003', 'Coifa e dutos de exaustão limpos (sem acúmulo de gordura), com limpeza registrada', 'Legislação estadual de SCI — manutenção das medidas; PGR (NR-1)', 'CBM-SEM-MANUTENCAO', 'Contratar limpeza periódica da coifa e guardar o comprovante'),
      item('res-004', 'Piso da cozinha antiderrapante, sem buracos, com ralos e limpeza imediata de derramamentos', 'NR-8, 8.3.1', 'MTE-NR28-S3', 'Reparar o piso e usar cavalete de piso molhado', { ementa: '108031-8', conferir: true, placas: ['AL-15'] }),
      item('res-005', 'Facas e utensílios de corte em bom estado, guardados em local próprio', 'PGR (NR-1, 1.5.3.2) — medida de prevenção', 'MTE-NR28-S3', 'Organizar suporte para facas e treinar o manuseio', { conferir: true }),
      item('res-006', 'Ventilação e conforto térmico na cozinha (exaustão funcionando, calor avaliado no PGR)', 'NR-1, 1.5.7.1 a; NR-15, Anexo III', 'MTE-NR28-S3', 'Avaliar o calor no PGR e melhorar a exaustão', { ementa: '101206-1', conferir: true }),
    ],
  },
  {
    id: 'res-area-03-maquinas',
    nome: 'Máquinas da cozinha',
    descricao: 'NR-12, Anexo VII (amaciador, moedor, serra de fita) e demais máquinas',
    itens: [
      ...itensDoVarejo(['var-008', 'var-009', 'var-010', 'var-007'], 'res-v'),
      item('res-007', 'Liquidificador industrial, processador, multiprocessador e cortador de frios com proteções e parada segura', 'NR-12, 12.5.1', 'MTE-NR28-S4', 'Manter tampas intertravadas e protetores; substituir máquinas sem proteção', { ementa: '312358-8', placas: ['OB-12'] }),
      ...itensDaIndustria(['ind-017', 'ind-022'], 'res-i'),
    ],
  },
  {
    id: 'res-area-04-glp',
    nome: 'Gás (GLP) e inflamáveis',
    descricao: 'Central de GLP, botijões, mangueiras e óleo de fritura',
    itens: [
      item('res-008', 'Botijões e cilindros de GLP fora da cozinha, em abrigo ventilado, protegido e sinalizado', 'Legislação estadual de SCI — IT de GLP', 'CBM-INFLAMAVEIS', 'Instalar abrigo ou central de GLP conforme a IT', { placas: ['AL-02', 'PR-01', 'PR-02'] }),
      item('res-009', 'Mangueiras, reguladores e registros de gás certificados, dentro da validade e sem vazamento', 'Legislação estadual de SCI — IT de GLP', 'CBM-INFLAMAVEIS', 'Trocar mangueiras vencidas e testar vazamentos', { placas: ['AL-02'] }),
      item('res-010', 'Extintor adequado à cozinha (classe K ou indicado no projeto) perto da fritadeira', 'Legislação estadual de SCI — IT de extintores', 'CBM-MEDIDAS-AUSENTES', 'Instalar o extintor indicado e sinalizar', { placas: ['EM-01', 'EM-01-PISO'] }),
    ],
  },
  {
    id: 'res-area-05-frio',
    nome: 'Câmaras frias, freezers e estoque',
    descricao: 'Frio, vestimenta térmica, estoque seco e cargas',
    itens: [
      ...itensDoVarejo(['var-017', 'var-018'], 'res-v'),
      ...itensDaIndustria(['ind-032', 'ind-033', 'ind-042'], 'res-i'),
    ],
  },
  {
    id: 'res-area-06-salao',
    nome: 'Salão de atendimento e bar',
    descricao: 'Circulação, saídas, lotação e trabalho em pé',
    itens: [
      ...itensDaIndustria(['ind-046', 'ind-047', 'ind-048'], 'res-i'),
      item('res-011', 'Assentos para descanso dos garçons e atendentes que trabalham em pé, usáveis nas pausas', 'NR-17, 17.6.7', 'MTE-NR28-S2', 'Disponibilizar assentos na área de apoio', { conferir: true }),
      ...itensDaIndustria(['ind-050', 'ind-051', 'ind-052'], 'res-i'),
    ],
  },
  {
    id: 'res-area-07-epi',
    nome: 'EPI',
    descricao: 'NR-6 — fornecimento, uso, registro e treinamento',
    itens: itensDaIndustria(['ind-035', 'ind-036', 'ind-037', 'ind-038', 'ind-039'], 'res-i'),
  },
  {
    id: 'res-area-08-eletrica',
    nome: 'Instalações elétricas',
    descricao: 'NR-10 (numeração da redação em vigor; a nova NR-10, Portaria MTE 737/2026, renumera itens)',
    itens: itensDaIndustria(['ind-025', 'ind-026', 'ind-027', 'ind-028'], 'res-i'),
  },
  {
    id: 'res-area-09-ergonomia-incendio',
    nome: 'Ergonomia e brigada',
    descricao: 'NR-17 e NR-23',
    itens: itensDaIndustria(['ind-040', 'ind-043', 'ind-044', 'ind-045'], 'res-i'),
  },
  {
    id: 'res-area-10-sanitarias',
    nome: 'Condições sanitárias e de conforto',
    descricao: 'NR-24 — sanitários, vestiários, refeições e água potável',
    itens: itensDaIndustria(['ind-067', 'ind-068', 'ind-069', 'ind-070'], 'res-i'),
  },
  {
    id: 'res-area-11-boas-praticas',
    nome: 'Boas práticas e Vigilância Sanitária',
    descricao: 'RDC ANVISA 216/2004 e Lei 6.437/1977 (ou código sanitário estadual/municipal)',
    itens: [
      ...itensDoVarejo(['var-021', 'var-022', 'var-023', 'var-024'], 'res-v'),
      item('res-012', 'Alimento quente mantido acima de 60 °C e frio abaixo de 5 °C, com temperatura registrada', 'RDC 216/2004, 4.8 e 4.10; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Instalar termômetros e planilha de registro por turno'),
      item('res-013', 'Descongelamento sob refrigeração e alimentos preparados identificados (nome, data, validade)', 'RDC 216/2004, 4.8; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Etiquetar preparações e descongelar em geladeira'),
      item('res-014', 'Óleo de fritura trocado quando alterado e descartado por coleta adequada (sem ralo)', 'RDC 216/2004, 4.8; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Definir critério de troca e contratar coleta do óleo usado'),
      item('res-015', 'Hortifrutícolas higienizados com produto regularizado, conforme POP', 'RDC 216/2004, 4.8; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Implantar POP de higienização com produto registrado'),
      ...itensDoVarejo(['var-026', 'var-027', 'var-028', 'var-029', 'var-030'], 'res-v'),
    ],
  },
];

export function modeloAlimentacao(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_ALIMENTACAO,
    organization_id: organizationId,
    nome: 'Inspeção — Restaurantes, lanchonetes e bares',
    descricao:
      'Checklist de campo para alimentação fora do lar: cozinha, máquinas (NR-12 Anexo VII), GLP, câmaras frias, salão e boas práticas da Vigilância Sanitária (RDC 216/2004), com multas do MTE (NR-28), do Corpo de Bombeiros da UF e da Lei 6.437/1977.',
    ramo: 'ALIMENTACAO',
    norma_principal: 'NR-1, 5, 6, 7, 8, 10, 12, 17, 23 e 24; RDC 216/2004',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}

/** Copia itens deste modelo para outro (id com o prefixo novo no lugar de 'res-'). */
export function itensDaAlimentacao(ids: string[], prefixo: string) {
  const todos = AREAS.flatMap((a) => a.itens);
  return ids.map((id) => {
    const it = todos.find((x) => x.id === id);
    if (!it) throw new Error(`Item ${id} não existe no modelo de alimentação`);
    return { ...JSON.parse(JSON.stringify(it)), id: id.replace(/^res-/, prefixo) };
  });
}
