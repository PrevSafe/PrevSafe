/**
 * Modelo padrao: mineracao — minas a ceu aberto, subterraneas, pedreiras e
 * areais (CNAE 05 a 09).
 *
 * NR-22 na redacao da Portaria MTE 225/2024, alterada pelas Portarias MTE
 * 105/2026 e 261/2026. Codigos de ementa, graus e tipos do Anexo II da NR-28
 * (consolidada ate a Portaria MTE 1.758/2026); multa pela gradacao do Anexo I.
 * ANM: Decreto 9.406/2018, art. 53 (red. Decreto 11.197/2022) e Resolucao ANM
 * 122/2022; barragens pela Lei 12.334/2010.
 *
 * Areas que nao existirem (subsolo, explosivos, barragem) devem ser marcadas
 * como "nao se aplica" na inspecao.
 */
import type { AreaDoModelo, ItemDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';

export const ID_DO_MODELO_MINERACAO = 'modelo-mineracao';

function comPlacas(itens: ItemDoModelo[], placas: string[]): ItemDoModelo[] {
  return itens.map((it) => ({ ...it, placas }));
}

const AREAS: AreaDoModelo[] = [
  {
    id: 'min-area-01-gestao',
    nome: 'Gestão de SST da mina',
    descricao: 'PGR da mineração, PAE, CIPAMIN, PCMSO e capacitação (NR-22)',
    itens: [
      item('min-001', 'PGR da mineração elaborado e implementado, com todos os riscos e medidas da mina', 'NR-22, 22.4.1.1 e 22.4.1.2', 'MTE-NR28-S4', 'Elaborar e implementar o PGR com equipe multidisciplinar', { ementa: '322023-0', conferir: true }),
      item('min-002', 'Plano de Atendimento a Emergências (PAE) elaborado, implementado e com simulados', 'NR-22, 22.30.1', 'MTE-NR28-S4', 'Elaborar o PAE, treinar e simular', { ementa: '322627-1', placas: ['EM-02', 'EM-05'] }),
      item('min-003', 'CIPAMIN constituída e em funcionamento', 'NR-22, 22.33.1', 'MTE-NR28-S4', 'Constituir a CIPAMIN e realizar reuniões', { ementa: '322659-0' }),
      item('min-004', 'Capacitação e treinamento introdutório e específico conforme o Anexo II da NR-22', 'NR-22, Anexo II, 2.1', 'MTE-NR28-S4', 'Programar os treinamentos com a carga horária do Anexo II', { ementa: '322721-9', conferir: true }),
      ...itensDaIndustria(['ind-004', 'ind-006', 'ind-008'], 'min-i'),
    ],
  },
  {
    id: 'min-area-02-lavra',
    nome: 'Lavra a céu aberto e estabilidade',
    descricao: 'NR-22, 22.13 — bancadas, taludes e cristas',
    itens: [
      item('min-005', 'Bancadas e taludes monitorados e controlados', 'NR-22, 22.13.2 c', 'MTE-NR28-S4', 'Implantar monitoramento geotécnico com registros', { ementa: '322262-4' }),
      item('min-006', 'Material e equipamentos afastados da crista das bancadas', 'NR-22, 22.13.4', 'MTE-NR28-S4', 'Demarcar a faixa de segurança junto à crista', { ementa: '322269-1', placas: ['AL-11'] }),
    ],
  },
  {
    id: 'min-area-03-vias',
    nome: 'Vias e transporte',
    descricao: 'NR-22, 22.7 — vias de circulação, leiras e poeira',
    itens: [
      item('min-007', 'Vias com bordas sinalizadas', 'NR-22, 22.7.6 a', 'MTE-NR28-S4', 'Sinalizar as bordas das vias', { ementa: '322074-5', placas: ['TR-01'] }),
      item('min-008', 'Largura da via: no mínimo 2 vezes o maior veículo (mão única) ou 3 vezes (mão dupla)', 'NR-22, 22.7.6 b', 'MTE-NR28-S4', 'Alargar as vias ou restringir o tráfego', { ementa: '322075-3' }),
      item('min-009', 'Leiras de proteção com altura de no mínimo metade do diâmetro do maior pneu', 'NR-22, 22.7.6 c', 'MTE-NR28-S4', 'Recompor as leiras nas bordas', { ementa: '322076-1' }),
      item('min-010', 'Vias não pavimentadas umidificadas para controle de poeira', 'NR-22, 22.7.5', 'MTE-NR28-S4', 'Programar a aspersão das vias', { ementa: '322073-7' }),
    ],
  },
  {
    id: 'min-area-04-correias',
    nome: 'Transportadores contínuos e beneficiamento',
    descricao: 'NR-22, 22.8 e 22.12 (NR-12)',
    itens: [
      item('min-011', 'Cabo de parada de emergência ao longo da correia, funcionando sob tração', 'NR-22, 22.8.3', 'MTE-NR28-S4', 'Instalar e testar o cabo de emergência', { ementa: '322135-0', placas: ['OB-12'] }),
      item('min-012', 'Dispositivos de parada por ruptura, deslizamento, desalinhamento e sobrecarga da correia', 'NR-22, 22.8.4 a a d', 'MTE-NR28-S4', 'Instalar as chaves de segurança da correia', { ementa: '322136-9' }),
      ...comPlacas(itensDaIndustria(['ind-011', 'ind-017'], 'min-i'), ['OB-12', 'AL-04', 'PR-09']),
      item('min-013', 'Trabalhadores capacitados para usar as ferramentas', 'NR-22, 22.12.19', 'MTE-NR28-S3', 'Treinar e registrar', { ementa: '322229-2' }),
    ],
  },
  {
    id: 'min-area-05-explosivos',
    nome: 'Explosivos e detonação',
    descricao: 'NR-22, 22.19',
    itens: [
      item('min-014', 'Manuseio e uso de explosivos só por blaster habilitado', 'NR-22, 22.19.3', 'MTE-NR28-S4', 'Designar blaster habilitado e registrar', { ementa: '322363-9', placas: ['AL-20'] }),
      item('min-015', 'Área de risco evacuada e vigiada antes da detonação, com sinal de alerta', 'NR-22, 22.19.5 d', 'MTE-NR28-S4', 'Implantar procedimento de evacuação e vigias', { ementa: '322368-0', placas: ['PR-11'] }),
      item('min-016', 'Explosivos e acessórios armazenados em paiol conforme a NR-22', 'NR-22, 22.19.6 e 22.19.8', 'MTE-NR28-S4', 'Adequar o paiol e o controle de estoque', { ementa: '322382-5', placas: ['AL-20', 'PR-01', 'PR-03'] }),
    ],
  },
  {
    id: 'min-area-06-subsolo',
    nome: 'Subsolo (se houver)',
    descricao: 'NR-22, 22.22 — ventilação e atmosfera',
    itens: [
      item('min-017', 'Ventilação mecânica projetada por profissional habilitado', 'NR-22, 22.22.1', 'MTE-NR28-S4', 'Elaborar e implantar o projeto de ventilação', { ementa: '322852-5' }),
      item('min-018', 'Oxigênio de no mínimo 19% nas frentes, com medição registrada', 'NR-22, 22.22.9', 'MTE-NR28-S4', 'Monitorar a atmosfera e registrar', { ementa: '322471-6' }),
    ],
  },
  {
    id: 'min-area-07-eletrica-acessos',
    nome: 'Elétrica, acessos e quedas',
    descricao: 'NR-22, 22.18, 22.6 e 22.10',
    itens: [
      item('min-019', 'Manutenção elétrica com bloqueio por cadeado e etiqueta', 'NR-22, 22.18.7', 'MTE-NR28-S4', 'Implantar bloqueio e etiquetagem', { ementa: '322335-3', placas: ['PR-09'] }),
      ...itensDaIndustria(['ind-025', 'ind-028'], 'min-i'),
      item('min-020', 'Guarda-corpo com travessão superior de 1,1 a 1,2 m, intermediário a 70 cm e rodapé de 20 cm', 'NR-22, 22.6.5 a', 'MTE-NR28-S4', 'Adequar os guarda-corpos', { ementa: '322057-5', placas: ['AL-11'] }),
      item('min-021', 'Escadas verticais acima de 2 m com proteção contra queda (NR-35)', 'NR-22, 22.10.2', 'MTE-NR28-S4', 'Instalar gaiola ou linha de vida', { ementa: '322184-9', placas: ['OB-17'] }),
      item('min-022', 'Acessos às áreas de trabalho sinalizados', 'NR-22, 22.6.2', 'MTE-NR28-S3', 'Sinalizar os acessos', { ementa: '322043-5', placas: ['PR-03'] }),
    ],
  },
  {
    id: 'min-area-08-rejeitos',
    nome: 'Estéril, rejeitos e barragens',
    descricao: 'NR-22, 22.24; ANM e Lei 12.334/2010',
    itens: [
      item('min-023', 'Pilhas e depósitos de estéril e rejeitos projetados e mantidos sob responsabilidade de profissional habilitado', 'NR-22, 22.24.1', 'MTE-NR28-S4', 'Obter projeto e responsável técnico', { ementa: '322864-9' }),
      item('min-024', 'Barragem de rejeitos com Plano de Segurança, inspeções regulares e declarações de estabilidade em dia', 'Lei 12.334/2010; Decreto 9.406/2018, art. 54-C', 'ANM-INFRACAO', 'Atualizar o PSB e as inspeções no SIGBM', { gravidade: 'CRITICA' }),
    ],
  },
  {
    id: 'min-area-09-geral',
    nome: 'Sinalização, incêndio, EPI e conforto',
    descricao: 'NR-22, 22.17, 22.26 e 22.34; NR-6',
    itens: [
      item('min-025', 'Sinalização mantida em perfeito estado de conservação', 'NR-22, 22.17.1', 'MTE-NR28-S2', 'Repor as placas danificadas', { ementa: '322312-4' }),
      item('min-026', 'Prevenção e combate a incêndio nas instalações e equipamentos da mina', 'NR-22, 22.26.1', 'MTE-NR28-S4', 'Instalar extintores e sistemas nos equipamentos', { ementa: '322578-0', conferir: true, placas: ['EM-01'] }),
      item('min-027', 'Instalações sanitárias e de conforto nas frentes de trabalho', 'NR-22, 22.34.2', 'MTE-NR28-S4', 'Instalar sanitários e abrigos nas frentes', { ementa: '322883-5', conferir: true }),
      ...comPlacas(itensDaIndustria(['ind-034', 'ind-035'], 'min-i'), ['OB-16', 'OB-02', 'OB-05', 'OB-06']),
      ...itensDaIndustria(['ind-036', 'ind-038'], 'min-i'),
      ...itensDaIndustria(['ind-049', 'ind-050', 'ind-053'], 'min-i'),
    ],
  },
  {
    id: 'min-area-10-anm',
    nome: 'Título minerário e obrigações na ANM',
    descricao: 'Código de Mineração e regulamento (Decreto 9.406/2018)',
    itens: [
      item('min-028', 'Lavra dentro da área do título e conforme o plano aprovado', 'Decreto-Lei 227/1967; Decreto 9.406/2018, art. 54', 'ANM-INFRACAO', 'Regularizar o título ou ajustar a frente de lavra', { gravidade: 'CRITICA' }),
      item('min-029', 'Relatório Anual de Lavra (RAL) entregue no prazo', 'Decreto 9.406/2018, art. 54', 'ANM-INFRACAO', 'Entregar o RAL até o prazo da ANM'),
    ],
  },
];

export function modeloMineracao(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_MINERACAO,
    organization_id: organizationId,
    nome: 'Inspeção — Mineração (céu aberto, subsolo, pedreiras)',
    descricao:
      'Checklist de campo para mineração pela NR-22: gestão (PGR, PAE, CIPAMIN), estabilidade, vias e leiras, correias, explosivos, subsolo, elétrica e acessos, rejeitos e barragens, com multa pela NR-28 e itens da ANM.',
    ramo: 'MINERACAO',
    norma_principal: 'NR-22; NR-6, 7, 10, 12 e 35; Código de Mineração',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
