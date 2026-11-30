/**
 * Modelo padrao: hotelaria e hospedagem — hoteis, pousadas, resorts, apart-
 * hoteis, albergues e afins (CNAE 55).
 *
 * NR-1 (PGR com fatores psicossociais), NR-17 (governanca: arrumacao de
 * camas, carrinhos, levantamento de cargas), NR-12 (lavanderia e cozinha),
 * NR-13 (caldeiras e aquecedores), NR-35 (manutencao), NR-26 (quimicos de
 * limpeza e da piscina) e NR-24. Codigos de ementa, graus e tipos do Anexo II
 * da NR-28 (consolidada ate a Portaria MTE 1.758/2026); multa pela gradacao
 * do Anexo I (regras MTE-NR28-*). Vigilancia Sanitaria: Lei 6.437/1977
 * (cozinha, piscina, licenca); codigo sanitario estadual ou municipal
 * prevalece quando houver.
 *
 * Areas que nao existirem (restaurante, piscina, caldeira, lavanderia
 * propria) devem ser marcadas como "nao se aplica" na inspecao.
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';
import { itensDaAlimentacao } from '@/lib/inspecao/modeloAlimentacao';
import { itensDoVarejo } from '@/lib/inspecao/modeloVarejoAlimentos';

export const ID_DO_MODELO_HOTELARIA = 'modelo-hotelaria';

const AREAS: AreaDoModelo[] = [
  {
    id: 'hot-area-01-gestao',
    nome: 'Gestão de SST e documentos',
    descricao: 'GRO/PGR com fatores psicossociais, PCMSO, CIPA e treinamentos',
    itens: [
      ...itensDaIndustria(['ind-001', 'ind-002', 'ind-003', 'ind-004', 'ind-005', 'ind-006', 'ind-008', 'ind-009'], 'hot-i'),
      item('hot-001', 'GRO abrange os fatores de risco psicossociais (assédio ou violência de hóspedes, turnos e trabalho noturno, picos de ocupação)', 'NR-1, 1.5.3.1.4', 'MTE-NR28-S3', 'Avaliar os fatores psicossociais e definir canal e conduta para incidentes com hóspedes', { ementa: '101137-5', conferir: true }),
    ],
  },
  {
    id: 'hot-area-02-governanca',
    nome: 'Governança e camareiras',
    descricao: 'Arrumação dos quartos, carrinhos, produtos de limpeza e pisos molhados',
    itens: [
      item('hot-010', 'Arrumação dos quartos sem esforço excessivo: número de quartos por turno, camas com altura adequada ou elevadores de cama, trabalho em dupla para colchões', 'NR-17, 17.5.1', 'MTE-NR28-S4', 'Revisar a meta de quartos por turno e adotar auxílios para a arrumação', { ementa: '117259-0', conferir: true }),
      item('hot-011', 'Carrinhos de governança e de roupa com rodízios em bom estado e altura que evite flexão do tronco', 'NR-17, 17.5.1', 'MTE-NR28-S4', 'Trocar rodízios e adequar os carrinhos', { ementa: '117259-0', conferir: true }),
      ...itensDaIndustria(['ind-042', 'ind-063', 'ind-064', 'ind-065'], 'hot-i'),
      ...itensDoVarejo(['var-002'], 'hot-v'),
      item('hot-012', 'Recolhimento de roupa suja e de resíduos dos quartos com luvas e sem contato com perfurocortantes descartados por hóspedes', 'PGR (NR-1, 1.5.3.2) — medida de prevenção', 'MTE-NR28-S3', 'Fornecer luvas e definir a conduta para agulhas e objetos cortantes', { conferir: true }),
    ],
  },
  {
    id: 'hot-area-03-lavanderia',
    nome: 'Lavanderia (se própria)',
    descricao: 'Calandras, secadoras e centrífugas, calor e separação da roupa suja',
    itens: [
      item('hot-020', 'Calandra, centrífuga e secadora com proteções nas zonas de perigo e intertravamento da porta', 'NR-12, 12.5.1', 'MTE-NR28-S4', 'Instalar proteção na entrada da calandra e intertravar as portas', { ementa: '312358-8', conferir: true, placas: ['AL-04', 'AL-07'] }),
      ...itensDaIndustria(['ind-012'], 'hot-i'),
      item('hot-021', 'Calor da lavanderia e da área de passadoria avaliado no PGR, com exaustão e pausas', 'NR-1, 1.5.7.1 a; NR-15, Anexo III', 'MTE-NR28-S3', 'Avaliar o IBUTG e instalar exaustão', { ementa: '101206-1', conferir: true }),
    ],
  },
  {
    id: 'hot-area-04-cozinha',
    nome: 'Cozinha e restaurante (se houver)',
    descricao: 'Equipamentos, EPI da cozinha, gás e boas práticas',
    itens: [
      ...itensDaAlimentacao(['res-001', 'res-002', 'res-003', 'res-004', 'res-007', 'res-008', 'res-009', 'res-010', 'res-012'], 'hot-r'),
      ...itensDoVarejo(['var-022', 'var-023', 'var-024', 'var-027', 'var-028'], 'hot-v'),
    ],
  },
  {
    id: 'hot-area-05-manutencao',
    nome: 'Manutenção predial',
    descricao: 'Trabalho em altura, eletricidade, bloqueio de energias e ferramentas',
    itens: itensDaIndustria(['ind-060', 'ind-061', 'ind-027', 'ind-017', 'ind-028'], 'hot-i'),
  },
  {
    id: 'hot-area-06-caldeiras',
    nome: 'Caldeiras, aquecedores e vasos de pressão (se houver)',
    descricao: 'NR-13 — dispositivos de segurança, identificação e documentação',
    itens: itensDaIndustria(['ind-054', 'ind-055', 'ind-056', 'ind-057'], 'hot-i'),
  },
  {
    id: 'hot-area-07-piscina',
    nome: 'Piscina e áreas de lazer (se houver)',
    descricao: 'Casa de máquinas, produtos de tratamento da água e controle sanitário',
    itens: [
      item('hot-030', 'Produtos da piscina (cloro, ácidos, algicidas) em local ventilado, trancado, sinalizado, com oxidantes separados de ácidos', 'PGR (NR-1, 1.5.3.2) — medida de prevenção; NR-26', 'MTE-NR28-S3', 'Separar os produtos incompatíveis e restringir o acesso', { conferir: true, placas: ['AL-09', 'PR-03'] }),
      item('hot-031', 'Dosagem e manuseio dos produtos com luvas, óculos e respirador quando indicado na FDS', 'NR-6, 6.5.1 c', 'MTE-NR28-S4', 'Fornecer o EPI indicado na FDS e treinar o piscineiro', { ementa: '206051-5', placas: ['OB-03', 'OB-04'] }),
      item('hot-032', 'Casa de máquinas com bombas e quadro elétrico protegidos contra umidade e partes móveis', 'NR-10, 10.4.1', 'MTE-NR28-S4', 'Proteger o quadro e as partes móveis das bombas', { ementa: '210042-8', conferir: true, placas: ['AL-03'] }),
      item('hot-033', 'Água da piscina tratada e analisada conforme o código sanitário, com registros', 'Código sanitário estadual ou municipal; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Registrar as análises de cloro e pH e as análises periódicas'),
    ],
  },
  {
    id: 'hot-area-08-epi',
    nome: 'EPI',
    descricao: 'Fornecimento, registro e CA',
    itens: itensDaIndustria(['ind-034', 'ind-036', 'ind-038'], 'hot-i'),
  },
  {
    id: 'hot-area-09-eletrica',
    nome: 'Instalações elétricas',
    descricao: 'Quadros e instalações (NR-10)',
    itens: itensDaIndustria(['ind-023', 'ind-025', 'ind-026'], 'hot-i'),
  },
  {
    id: 'hot-area-10-incendio',
    nome: 'Prevenção e combate a incêndio',
    descricao: 'Plano de emergência, rotas de fuga dos andares, licença e manutenção',
    itens: [
      item('hot-040', 'Planta de evacuação nos quartos e rotas de fuga dos andares sinalizadas e iluminadas', 'Legislação estadual de SCI — IT de saídas e sinalização', 'CBM-MEDIDAS-AUSENTES', 'Afixar a planta atrás da porta e revisar a iluminação de emergência', { placas: ['EM-06'] }),
      item('hot-041', 'Brigada de incêndio formada e treinada para todos os turnos, com plano de emergência', 'Legislação estadual de SCI — IT de brigada', 'CBM-MEDIDAS-AUSENTES', 'Formar a brigada por turno e programar o simulado'),
      ...itensDaIndustria(['ind-045', 'ind-048', 'ind-049', 'ind-050', 'ind-051', 'ind-052', 'ind-053'], 'hot-i'),
    ],
  },
  {
    id: 'hot-area-11-conforto',
    nome: 'Condições sanitárias, conforto e licenças',
    descricao: 'Sanitários e vestiários dos empregados, refeitório, água e licença sanitária',
    itens: [
      ...itensDaIndustria(['ind-067', 'ind-068', 'ind-069', 'ind-070'], 'hot-i'),
      item('hot-050', 'Licença sanitária válida (hospedagem, restaurante, piscina), quando exigida pelo município ou estado', 'Lei 6.437/1977, art. 10, IV', 'VISA-LEVE', 'Regularizar a licença na Vigilância Sanitária'),
    ],
  },
];

export function modeloHotelaria(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_HOTELARIA,
    organization_id: organizationId,
    nome: 'Inspeção — Hotelaria e hospedagem',
    descricao:
      'Checklist de campo para hotéis, pousadas e resorts: PGR com fatores psicossociais, governança e camareiras (NR-17), lavanderia, cozinha, manutenção predial, caldeiras e aquecedores (NR-13), piscina, EPI, elétrica, incêndio e conforto, com multa pela NR-28, do Corpo de Bombeiros da UF e da Lei 6.437/1977.',
    ramo: 'HOTELARIA',
    norma_principal: 'NR-1, 6, 7, 10, 12, 13, 17, 23, 24, 26 e 35; RDC 216/2004',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-30T00:00:00.000Z',
    updated_at: '2026-11-30T00:00:00.000Z',
  };
}
