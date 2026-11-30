/**
 * Modelo padrao: Geral — base comum para qualquer empresa sem modelo proprio
 * (escritorios, servicos, educacao, hotelaria, bancos, transporte, etc.).
 *
 * Reune os itens que valem para quase todo estabelecimento (NR-1, 5, 6, 7,
 * 10, 17, 23, 24 e Corpo de Bombeiros), mais blocos opcionais para quem tiver
 * maquinas, movimentacao de cargas, produtos quimicos ou teleatendimento
 * (NR-17, Anexo II). Areas que nao existirem: "nao se aplica".
 *
 * Graus, tipos e ementas: Anexo II da NR-28 (consolidada ate a Portaria MTE
 * 1.758/2026); multa pela gradacao do Anexo I (regras MTE-NR28-*).
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';
import { itensDoVarejo } from '@/lib/inspecao/modeloVarejoAlimentos';

export const ID_DO_MODELO_GERAL = 'modelo-geral';

const AREAS: AreaDoModelo[] = [
  {
    id: 'ger-area-01-gestao',
    nome: 'Gestão de SST e documentos',
    descricao: 'GRO/PGR, ordens de serviço, capacitação, PCMSO e CIPA',
    itens: itensDaIndustria(['ind-001', 'ind-002', 'ind-003', 'ind-004', 'ind-005', 'ind-006', 'ind-007', 'ind-008', 'ind-009', 'ind-010'], 'ger-i'),
  },
  {
    id: 'ger-area-02-ambientes',
    nome: 'Ambientes de trabalho e circulação',
    descricao: 'Pisos, passagens, escadas, armazenamento',
    itens: [...itensDoVarejo(['var-002', 'var-020'], 'ger-v'), ...itensDaIndustria(['ind-033'], 'ger-i')],
  },
  {
    id: 'ger-area-03-ergonomia',
    nome: 'Ergonomia e postos de trabalho',
    descricao: 'NR-17 — AEP, AET, mobiliário, cargas e trabalho em pé',
    itens: [
      ...itensDaIndustria(['ind-040', 'ind-041', 'ind-043', 'ind-042'], 'ger-i'),
      item('ger-001', 'Assentos para descanso de quem trabalha em pé, usáveis nas pausas', 'NR-17, 17.6.7', 'MTE-NR28-S2', 'Disponibilizar assentos na área de apoio', { conferir: true }),
    ],
  },
  {
    id: 'ger-area-04-teleatendimento',
    nome: 'Teleatendimento / call center (se houver)',
    descricao: 'NR-17, Anexo II',
    itens: [
      item('ger-002', 'Posto de teleatendimento com mobiliário adequado (bancada, cadeira, apoio, espaço)', 'NR-17, Anexo II, 3.1 a a i', 'MTE-NR28-S2', 'Adequar os postos de atendimento', { ementa: '117291-3' }),
      item('ger-003', 'Headset individual, em bom estado, com higienização e substituição', 'NR-17, Anexo II, 4.1 a 4.4', 'MTE-NR28-S4', 'Fornecer headset individual e controlar a troca', { ementa: '117293-0' }),
      item('ger-004', 'Pausas e tempo de trabalho conforme o Anexo II (pausas fora do posto, sem desconto)', 'NR-17, Anexo II, 6.4 a 6.4.3', 'MTE-NR28-S4', 'Implantar a escala de pausas e registrar', { ementa: '117299-9', conferir: true }),
      item('ger-005', 'Operadores capacitados conforme o Anexo II', 'NR-17, Anexo II, 7.1 a 7.3', 'MTE-NR28-S3', 'Capacitar e registrar', { ementa: '117322-7' }),
    ],
  },
  {
    id: 'ger-area-05-maquinas',
    nome: 'Máquinas, equipamentos e cargas (se houver)',
    descricao: 'NR-12 e NR-11',
    itens: itensDaIndustria(['ind-011', 'ind-016', 'ind-017', 'ind-022', 'ind-029', 'ind-030', 'ind-031', 'ind-032'], 'ger-i'),
  },
  {
    id: 'ger-area-06-quimicos',
    nome: 'Produtos químicos (se houver)',
    descricao: 'NR-26 — rótulo, FDS e treinamento',
    itens: itensDaIndustria(['ind-063', 'ind-064', 'ind-065'], 'ger-i'),
  },
  {
    id: 'ger-area-07-epi',
    nome: 'EPI',
    descricao: 'NR-6 — fornecimento, uso, registro e treinamento',
    itens: itensDaIndustria(['ind-034', 'ind-035', 'ind-036', 'ind-037', 'ind-038', 'ind-039'], 'ger-i'),
  },
  {
    id: 'ger-area-08-eletrica',
    nome: 'Instalações elétricas',
    descricao: 'NR-10 (numeração da redação em vigor; a nova NR-10, Portaria MTE 737/2026, renumera itens)',
    itens: itensDaIndustria(['ind-024', 'ind-025', 'ind-026', 'ind-027', 'ind-028'], 'ger-i'),
  },
  {
    id: 'ger-area-09-incendio',
    nome: 'Prevenção e combate a incêndio',
    descricao: 'NR-23 e Corpo de Bombeiros (regras da UF do estabelecimento)',
    itens: itensDaIndustria(['ind-044', 'ind-045', 'ind-046', 'ind-047', 'ind-048', 'ind-049', 'ind-050', 'ind-051', 'ind-052', 'ind-053'], 'ger-i'),
  },
  {
    id: 'ger-area-10-sanitarias',
    nome: 'Condições sanitárias e de conforto',
    descricao: 'NR-24 — sanitários, vestiários, refeições e água potável',
    itens: itensDaIndustria(['ind-067', 'ind-068', 'ind-069', 'ind-070'], 'ger-i'),
  },
  {
    id: 'ger-area-11-licencas',
    nome: 'Licenças de atividades reguladas (se houver)',
    descricao: 'Vigilância Sanitária, quando a atividade exigir',
    itens: [
      item('ger-006', 'Licença sanitária válida, quando a atividade exigir (alimentos, saúde, estética, academia, escola com cozinha)', 'Lei 6.437/1977, art. 10', 'VISA-LEVE', 'Protocolar ou renovar a licença sanitária', { gravidade: 'ALTA' }),
    ],
  },
];

export function modeloGeral(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_GERAL,
    organization_id: organizationId,
    nome: 'Inspeção — Geral (qualquer empresa)',
    descricao:
      'Base comum para empresas sem modelo próprio (escritórios, serviços, educação, hotelaria, bancos, transporte e outras): gestão de SST, ambientes, ergonomia, teleatendimento, máquinas, químicos, EPI, elétrica, incêndio e conforto. Marque como "não se aplica" o que a empresa não tiver.',
    ramo: 'GERAL',
    norma_principal: 'NR-1, 5, 6, 7, 10, 11, 12, 17, 23, 24 e 26',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
