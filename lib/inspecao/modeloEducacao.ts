/**
 * Modelo padrao: educacao — escolas de educacao infantil, ensino fundamental
 * e medio, cursos tecnicos e livres, faculdades e creches (CNAE 85).
 *
 * Foco nos trabalhadores (professores, merendeiras, auxiliares de limpeza e
 * de sala, porteiros, manutencao): NR-1 (PGR com fatores psicossociais),
 * NR-17 (conforto acustico e uso da voz, mobiliario), NR-26 (laboratorios e
 * limpeza), NR-35, NR-24 e cozinha/merenda (NR-12 e RDC 216/2004). Codigos de
 * ementa, graus e tipos do Anexo II da NR-28 (consolidada ate a Portaria MTE
 * 1.758/2026); multa pela gradacao do Anexo I (regras MTE-NR28-*).
 * Corpo de Bombeiros: Lei 13.425/2017 e lei estadual. Capacitacao em
 * primeiros socorros (Lei 13.722/2018 — Lei Lucas) nao tem multa federal
 * fixada e fica como item de PGR.
 *
 * Areas que nao existirem (laboratorio, cozinha propria) devem ser marcadas
 * como "nao se aplica" na inspecao.
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';
import { itensDaAlimentacao } from '@/lib/inspecao/modeloAlimentacao';
import { itensDoVarejo } from '@/lib/inspecao/modeloVarejoAlimentos';

export const ID_DO_MODELO_EDUCACAO = 'modelo-educacao';

const AREAS: AreaDoModelo[] = [
  {
    id: 'esc-area-01-gestao',
    nome: 'Gestão de SST e documentos',
    descricao: 'GRO/PGR com fatores psicossociais, PCMSO, CIPA e treinamentos',
    itens: [
      ...itensDaIndustria(['ind-001', 'ind-002', 'ind-003', 'ind-004', 'ind-005', 'ind-006', 'ind-008', 'ind-009'], 'esc-i'),
      item('esc-001', 'GRO abrange os fatores de risco psicossociais (violência e conflitos com alunos e famílias, sobrecarga, jornada em várias escolas)', 'NR-1, 1.5.3.1.4', 'MTE-NR28-S3', 'Avaliar os fatores psicossociais e criar protocolo de apoio a incidentes', { ementa: '101137-5', conferir: true }),
      item('esc-002', 'Funcionários capacitados em primeiros socorros, com reciclagem anual e kit disponível (Lei 13.722/2018)', 'PGR (NR-1, 1.5.3.2); Lei 13.722/2018, art. 1º', 'MTE-NR28-S3', 'Realizar o curso anual de primeiros socorros e montar o kit', { conferir: true, placas: ['EM-03'] }),
    ],
  },
  {
    id: 'esc-area-02-salas',
    nome: 'Salas de aula e ergonomia',
    descricao: 'Uso da voz, conforto acústico e térmico, mobiliário e trabalho em pé',
    itens: [
      item('esc-010', 'Salas com conforto acústico, térmico e iluminação adequados; uso intenso da voz avaliado (amplificador, hidratação, pausas)', 'NR-17, 17.8.4', 'MTE-NR28-S3', 'Avaliar ruído e reverberação, fornecer amplificador e garantir água na sala', { conferir: true }),
      item('esc-011', 'Auxiliares de educação infantil com mobiliário e trocadores na altura adequada (sem curvar o tronco para trocar e carregar crianças)', 'NR-17, 17.5.1', 'MTE-NR28-S4', 'Adequar a altura dos trocadores e prever apoio para carregar crianças', { ementa: '117259-0', conferir: true }),
      ...itensDaIndustria(['ind-040', 'ind-041', 'ind-043'], 'esc-i'),
      item('esc-012', 'Assentos para descanso de quem trabalha em pé (professores, inspetores, porteiros), usáveis nas pausas', 'NR-17, 17.6.7', 'MTE-NR28-S2', 'Disponibilizar assentos', { conferir: true }),
    ],
  },
  {
    id: 'esc-area-03-laboratorios',
    nome: 'Laboratórios e oficinas (se houver)',
    descricao: 'Produtos químicos, EPI, chuveiro e lava-olhos e máquinas das oficinas',
    itens: [
      ...itensDaIndustria(['ind-063', 'ind-064', 'ind-065', 'ind-066'], 'esc-i'),
      item('esc-020', 'Jaleco, óculos e luvas fornecidos e usados no laboratório', 'NR-6, 6.5.1 c', 'MTE-NR28-S4', 'Fornecer os EPIs e afixar a obrigação na porta', { ementa: '206051-5', placas: ['OB-19'] }),
      item('esc-021', 'Máquinas das oficinas (técnicas, marcenaria, mecânica) com proteções e parada de emergência', 'NR-12, 12.5.1', 'MTE-NR28-S4', 'Instalar as proteções e a parada de emergência', { ementa: '312358-8', conferir: true }),
    ],
  },
  {
    id: 'esc-area-04-cozinha',
    nome: 'Cozinha, merenda e cantina (se houver)',
    descricao: 'Equipamentos, EPI das merendeiras, gás e boas práticas',
    itens: [
      ...itensDaAlimentacao(['res-001', 'res-002', 'res-004', 'res-006', 'res-007', 'res-008', 'res-009', 'res-010', 'res-012'], 'esc-r'),
      ...itensDoVarejo(['var-021', 'var-022', 'var-023', 'var-024', 'var-027', 'var-028'], 'esc-v'),
    ],
  },
  {
    id: 'esc-area-05-limpeza-manutencao',
    nome: 'Limpeza, portaria e manutenção',
    descricao: 'Pisos, escadas, trabalho em altura e produtos de limpeza',
    itens: [
      ...itensDoVarejo(['var-002'], 'esc-v'),
      item('esc-030', 'Escadas com corrimão, guarda-corpos de mezaninos e passarelas íntegros', 'NR-8, 8.3.1', 'MTE-NR28-S3', 'Reparar corrimãos e guarda-corpos', { ementa: '108031-8', conferir: true }),
      ...itensDaIndustria(['ind-060', 'ind-061', 'ind-034', 'ind-036', 'ind-038'], 'esc-i'),
    ],
  },
  {
    id: 'esc-area-06-eletrica',
    nome: 'Instalações elétricas',
    descricao: 'Quadros, tomadas e instalações (NR-10)',
    itens: itensDaIndustria(['ind-023', 'ind-025', 'ind-026', 'ind-028'], 'esc-i'),
  },
  {
    id: 'esc-area-07-incendio',
    nome: 'Prevenção e combate a incêndio',
    descricao: 'Brigada, plano de abandono, saídas, licença e manutenção (Lei 13.425/2017)',
    itens: [
      item('esc-040', 'Brigada de incêndio formada e plano de abandono com simulado periódico envolvendo alunos e funcionários', 'Lei 13.425/2017; legislação estadual de SCI — IT de brigada', 'CBM-MEDIDAS-AUSENTES', 'Formar a brigada e realizar o simulado de abandono'),
      ...itensDaIndustria(['ind-044', 'ind-045', 'ind-046', 'ind-047', 'ind-048', 'ind-049', 'ind-050', 'ind-051', 'ind-052', 'ind-053'], 'esc-i'),
    ],
  },
  {
    id: 'esc-area-08-conforto',
    nome: 'Condições sanitárias, conforto e licenças',
    descricao: 'Sanitários dos funcionários, sala dos professores, refeições e água',
    itens: [
      ...itensDaIndustria(['ind-067', 'ind-068', 'ind-069', 'ind-070'], 'esc-i'),
    ],
  },
];

export function modeloEducacao(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_EDUCACAO,
    organization_id: organizationId,
    nome: 'Inspeção — Escolas e educação',
    descricao:
      'Checklist de campo para escolas, creches, cursos e faculdades: PGR com fatores psicossociais, primeiros socorros, salas de aula e uso da voz (NR-17), laboratórios e oficinas, cozinha e merenda, limpeza e manutenção, elétrica, brigada e abandono, e conforto, com multa pela NR-28, do Corpo de Bombeiros da UF e da Lei 6.437/1977.',
    ramo: 'EDUCACAO',
    norma_principal: 'NR-1, 6, 7, 8, 10, 12, 17, 23, 24, 26 e 35; Lei 13.425/2017; RDC 216/2004',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-30T00:00:00.000Z',
    updated_at: '2026-11-30T00:00:00.000Z',
  };
}
