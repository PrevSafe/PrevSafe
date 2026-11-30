/**
 * Modelo padrao: transporte e logistica — transporte rodoviario de cargas e
 * passageiros, armazens, centros de distribuicao, operadores logisticos e
 * entregas (CNAE 49 a 53).
 *
 * NR-11 (transporte, movimentacao, armazenagem e manuseio de materiais), NR-1
 * (PGR com riscos da atividade externa e psicossociais), NR-12, NR-17, NR-20
 * (ponto de abastecimento proprio), NR-35 e NR-24. Codigos de ementa, graus e
 * tipos do Anexo II da NR-28 (consolidada ate a Portaria MTE 1.758/2026);
 * multa pela gradacao do Anexo I (regras MTE-NR28-*). Ponto de abastecimento:
 * Lei 9.847/1999 (ANP). Jornada e tempo de direcao do motorista (CLT, arts.
 * 235-A a 235-H) e transporte de produtos perigosos (ANTT) ficam fora deste
 * checklist de SST.
 *
 * Areas que nao existirem (oficina, abastecimento, camara fria) devem ser
 * marcadas como "nao se aplica" na inspecao.
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';
import { itensDoVarejo } from '@/lib/inspecao/modeloVarejoAlimentos';

export const ID_DO_MODELO_TRANSPORTE = 'modelo-transporte';

const AREAS: AreaDoModelo[] = [
  {
    id: 'tra-area-01-gestao',
    nome: 'Gestão de SST e documentos',
    descricao: 'PGR com a atividade externa do motorista e fatores psicossociais, PCMSO, CIPA e treinamentos',
    itens: [
      ...itensDaIndustria(['ind-001', 'ind-003', 'ind-004', 'ind-005', 'ind-006', 'ind-007', 'ind-008', 'ind-009'], 'tra-i'),
      item('tra-001', 'Inventário do PGR com os riscos da atividade externa (direção, assaltos, carga e descarga em clientes, jornada)', 'NR-1, 1.5.7.1 a', 'MTE-NR28-S3', 'Incluir no inventário os riscos de cada rota e função externa', { ementa: '101206-1', conferir: true }),
      item('tra-002', 'GRO abrange os fatores de risco psicossociais (metas e prazos de entrega, violência, isolamento, jornada)', 'NR-1, 1.5.3.1.4', 'MTE-NR28-S3', 'Avaliar os fatores psicossociais e incluir medidas no plano de ação', { ementa: '101137-5', conferir: true }),
    ],
  },
  {
    id: 'tra-area-02-docas',
    nome: 'Pátio, docas e carga e descarga',
    descricao: 'Circulação de veículos e pedestres, docas, calçamento de veículos e manuseio de cargas',
    itens: [
      item('tra-010', 'Pátio com circulação de pedestres separada e sinalizada da circulação de veículos e empilhadeiras', 'PGR (NR-1, 1.5.3.2) — medida de prevenção; NR-26', 'MTE-NR28-S3', 'Demarcar faixas de pedestres e rotas de veículos', { conferir: true, placas: ['TR-01', 'AL-16'] }),
      item('tra-011', 'Borda da doca protegida contra queda quando não há veículo encostado (corrente, cancela ou guarda-corpo)', 'PGR (NR-1, 1.5.3.2) — medida de prevenção', 'MTE-NR28-S3', 'Instalar proteção removível na borda das docas', { conferir: true, gravidade: 'ALTA', placas: ['AL-24'] }),
      item('tra-012', 'Veículo travado (calço ou trava de doca) e motor desligado durante a carga e a descarga', 'PGR (NR-1, 1.5.3.2) — medida de prevenção', 'MTE-NR28-S3', 'Adotar calços e procedimento de liberação da doca', { conferir: true, gravidade: 'ALTA', placas: ['OB-10'] }),
      item('tra-013', 'Transporte manual de sacos e volumes com distância, peso e piso adequados, sem esforço excessivo', 'NR-11, 11.2.2 a 11.2.3.1', 'MTE-NR28-S2', 'Limitar distância e peso e usar carrinhos ou esteiras', { ementa: '111128-0', conferir: true }),
      ...itensDaIndustria(['ind-042'], 'tra-i'),
      item('tra-014', 'Trabalho em cima da carroceria, do baú ou do tanque (lona, amarração, inspeção) com proteção contra queda', 'NR-35, 35.4.1 e 35.5', 'MTE-NR28-S3', 'Instalar linha de vida ou plataforma e capacitar os motoristas', { conferir: true, placas: ['AL-11'] }),
    ],
  },
  {
    id: 'tra-area-03-movimentacao',
    nome: 'Empilhadeiras e equipamentos de movimentação',
    descricao: 'NR-11 — condições dos equipamentos, operador habilitado, buzina e emissões em local fechado',
    itens: [
      ...itensDaIndustria(['ind-029', 'ind-030', 'ind-031'], 'tra-i'),
      item('tra-020', 'Cabos, correntes, garfos, ganchos e roldanas inspecionados e em bom estado', 'NR-11, 11.1.3.1', 'MTE-NR28-S4', 'Implantar o checklist diário do equipamento e trocar peças defeituosas', { ementa: '111039-0' }),
      item('tra-021', 'Equipamentos motorizados com sinal sonoro (buzina e alarme de ré)', 'NR-11, 11.1.7', 'MTE-NR28-S2', 'Instalar e testar buzina e alarme de ré', { ementa: '111046-2' }),
      item('tra-022', 'Empilhadeira a combustão em local fechado só com controle de emissões e ventilação', 'NR-11, 11.1.9 e 11.1.10', 'MTE-NR28-S4', 'Medir CO, regular o motor ou trocar por elétrica', { ementa: '111127-2' }),
      item('tra-023', 'Paleteiras e transpaleteiras em bom estado (rodas, freio, timão)', 'NR-11, 11.1.3', 'MTE-NR28-S4', 'Revisar as paleteiras e retirar as defeituosas', { ementa: '111038-1', conferir: true }),
    ],
  },
  {
    id: 'tra-area-04-armazenagem',
    nome: 'Armazenagem',
    descricao: 'Porta-paletes, empilhamento, acesso a níveis altos e câmara fria (se houver)',
    itens: [
      item('tra-030', 'Porta-paletes e estantes ancorados, sem danos, com protetor de coluna e carga máxima por nível indicada', 'NR-11, 11.3.1', 'MTE-NR28-S3', 'Ancorar, trocar longarinas danificadas e afixar a carga máxima', { ementa: '111058-6', conferir: true, placas: ['ID-07'] }),
      item('tra-031', 'Material empilhado de forma estável e afastado das estruturas laterais, luminárias e sprinklers', 'NR-11, 11.3.2 a 11.3.5', 'MTE-NR28-S3', 'Reorganizar as pilhas e respeitar os afastamentos', { ementa: '111129-9' }),
      ...itensDaIndustria(['ind-032', 'ind-033'], 'tra-i'),
      ...itensDoVarejo(['var-020', 'var-017', 'var-018', 'var-019'], 'tra-v'),
    ],
  },
  {
    id: 'tra-area-05-oficina',
    nome: 'Oficina, lavagem e abastecimento (se houver)',
    descricao: 'Elevador automotivo, químicos, ponto de abastecimento da frota e resíduos',
    itens: [
      item('tra-040', 'Elevador automotivo com trava mecânica e dispositivos de segurança; vala protegida quando fora de uso', 'NR-12, 12.5.1', 'MTE-NR28-S4', 'Revisar as travas do elevador e cobrir a vala', { ementa: '312358-8', conferir: true }),
      ...itensDaIndustria(['ind-063', 'ind-064'], 'tra-i'),
      item('tra-041', 'Ponto de abastecimento da frota com registro na ANP', 'Lei 9.847/1999, art. 3º, I', 'ANP-ART3-I', 'Regularizar o ponto de abastecimento na ANP'),
      item('tra-042', 'Capacitação NR-20 de quem opera o ponto de abastecimento', 'NR-20, 20.12.2', 'MTE-NR28-S3', 'Realizar o curso exigido pela classe da instalação', { ementa: '220254-9', conferir: true }),
      item('tra-043', 'Sinalização de proibição de fontes de ignição no ponto de abastecimento', 'NR-20, 20.13.4', 'MTE-NR28-S4', 'Afixar as placas no ponto de abastecimento', { ementa: '220269-7', placas: ['PR-01', 'PR-04', 'OB-10'] }),
      item('tra-044', 'Óleo usado, filtros e efluentes da lavagem destinados corretamente (caixa separadora e coletor autorizado)', 'Resolução CONAMA 362/2005; Decreto 6.514/2008, art. 62, V', 'AMB-DEC6514-ART62', 'Contratar coletor autorizado e limpar a caixa separadora'),
    ],
  },
  {
    id: 'tra-area-06-epi',
    nome: 'EPI',
    descricao: 'EPI do armazém e do pátio (calçado, luvas, colete refletivo)',
    itens: itensDaIndustria(['ind-034', 'ind-035', 'ind-036', 'ind-038'], 'tra-i'),
  },
  {
    id: 'tra-area-07-ergonomia',
    nome: 'Ergonomia',
    descricao: 'AEP/AET de motoristas, conferentes, separadores e escritório',
    itens: itensDaIndustria(['ind-040', 'ind-041', 'ind-043'], 'tra-i'),
  },
  {
    id: 'tra-area-08-eletrica',
    nome: 'Instalações elétricas',
    descricao: 'Quadros, carregadores de baterias e qualificação (NR-10)',
    itens: [
      ...itensDaIndustria(['ind-023', 'ind-025', 'ind-026', 'ind-028'], 'tra-i'),
      item('tra-050', 'Sala de carga de baterias das empilhadeiras ventilada, sinalizada, sem fontes de ignição e com lava-olhos', 'PGR (NR-1, 1.5.3.2) — medida de prevenção', 'MTE-NR28-S3', 'Adequar a ventilação e instalar lava-olhos', { conferir: true, placas: ['PR-01', 'EM-04'] }),
    ],
  },
  {
    id: 'tra-area-09-incendio',
    nome: 'Prevenção e combate a incêndio',
    descricao: 'Armazém, GLP das empilhadeiras, licença e manutenção',
    itens: itensDaIndustria(['ind-044', 'ind-045', 'ind-046', 'ind-047', 'ind-048', 'ind-049', 'ind-050', 'ind-051', 'ind-052', 'ind-053'], 'tra-i'),
  },
  {
    id: 'tra-area-10-conforto',
    nome: 'Condições sanitárias e de conforto',
    descricao: 'Sanitários, vestiários, refeições, água e sala de espera dos motoristas',
    itens: itensDaIndustria(['ind-067', 'ind-068', 'ind-069', 'ind-070'], 'tra-i'),
  },
];

export function modeloTransporte(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_TRANSPORTE,
    organization_id: organizationId,
    nome: 'Inspeção — Transporte e logística',
    descricao:
      'Checklist de campo para transportadoras, armazéns e centros de distribuição: PGR com a atividade externa e fatores psicossociais, pátio e docas, empilhadeiras (NR-11), armazenagem, oficina e abastecimento, EPI, ergonomia, elétrica, incêndio e conforto, com multa pela NR-28, da ANP, ambiental e do Corpo de Bombeiros da UF.',
    ramo: 'TRANSPORTE',
    norma_principal: 'NR-11; NR-1, 6, 7, 10, 12, 17, 20, 23, 24 e 35',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-30T00:00:00.000Z',
    updated_at: '2026-11-30T00:00:00.000Z',
  };
}
