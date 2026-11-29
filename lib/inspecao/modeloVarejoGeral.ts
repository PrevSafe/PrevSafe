/**
 * Modelo padrao: comercio varejista diverso — lojas de roupas e calcados,
 * eletro e moveis, materiais de construcao, autopecas, papelarias, farmacias,
 * pet shops e afins (CNAE 45 a 47, exceto 47.1 e 47.2, que tem modelo proprio).
 *
 * MTE: graus e ementas do Anexo II da NR-28 (consolidada ate a Portaria MTE
 * 1.758/2026), multa pela gradacao do Anexo I (regras MTE-NR28-*). Areas que
 * nao existirem na loja (ex.: produtos perigosos, mezanino) podem ser
 * marcadas como "nao se aplica" na inspecao.
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';
import { itensDoVarejo } from '@/lib/inspecao/modeloVarejoAlimentos';

export const ID_DO_MODELO_VAREJO_GERAL = 'modelo-varejo-geral';

const AREAS: AreaDoModelo[] = [
  {
    id: 'vg-area-01-gestao',
    nome: 'Gestão de SST e documentos',
    descricao: 'GRO/PGR, ordens de serviço, capacitação, PCMSO e CIPA',
    itens: itensDaIndustria(['ind-001', 'ind-002', 'ind-003', 'ind-004', 'ind-005', 'ind-006', 'ind-007', 'ind-008', 'ind-009', 'ind-010'], 'vg-i'),
  },
  {
    id: 'vg-area-02-loja',
    nome: 'Loja (área de vendas)',
    descricao: 'Expositores, pisos, passagens, saídas e trabalho em pé',
    itens: [
      ...itensDoVarejo(['var-001', 'var-002'], 'vg-v'),
      item('vg-001', 'Vitrines, espelhos e expositores de vidro íntegros, fixados e sem arestas cortantes', 'PGR (NR-1, 1.5.3.2) — medida de prevenção', 'MTE-NR28-S3', 'Fixar e substituir vidros trincados', { conferir: true }),
      item('vg-002', 'Assentos para descanso dos vendedores que trabalham em pé, usáveis nas pausas', 'NR-17, 17.6.7', 'MTE-NR28-S2', 'Disponibilizar assentos na área de apoio', { conferir: true }),
      ...itensDaIndustria(['ind-033', 'ind-046', 'ind-047', 'ind-048'], 'vg-i'),
    ],
  },
  {
    id: 'vg-area-03-caixas',
    nome: 'Caixas',
    descricao: 'NR-17, Anexo I (onde houver autosserviço e checkout) e NR-17 geral',
    itens: [...itensDoVarejo(['var-003', 'var-004', 'var-005', 'var-006'], 'vg-v'), ...itensDaIndustria(['ind-043'], 'vg-i')],
  },
  {
    id: 'vg-area-04-estoque',
    nome: 'Estoque, mezanino e recebimento',
    descricao: 'NR-11, NR-17 (cargas), NR-8 e trabalho em altura',
    itens: [
      ...itensDaIndustria(['ind-029', 'ind-030', 'ind-031', 'ind-032', 'ind-042'], 'vg-i'),
      ...itensDoVarejo(['var-020'], 'vg-v'),
      item('vg-003', 'Mezanino e bordas elevadas com guarda-corpo e rodapé; escada fixa com corrimão', 'NR-8 — proteção contra quedas', 'MTE-NR28-S3', 'Instalar guarda-corpo e corrimão', { conferir: true, placas: ['AL-11'] }),
      item('vg-004', 'Carga máxima do mezanino indicada e respeitada', 'NR-11, 11.3.1', 'MTE-NR28-S3', 'Obter laudo da estrutura e afixar a carga máxima', { ementa: '111058-6', placas: ['ID-07'] }),
      ...itensDaIndustria(['ind-060'], 'vg-i'),
    ],
  },
  {
    id: 'vg-area-05-perigosos',
    nome: 'Produtos perigosos',
    descricao: 'Tintas, solventes, gás, fertilizantes, baterias e produtos químicos (NR-26 e Corpo de Bombeiros)',
    itens: [
      ...itensDaIndustria(['ind-063', 'ind-064', 'ind-065'], 'vg-i'),
      item('vg-005', 'Inflamáveis e GLP armazenados conforme as instruções técnicas (quantidade, abrigo, ventilação)', 'Legislação estadual de SCI — ITs de líquidos inflamáveis e GLP', 'CBM-INFLAMAVEIS', 'Adequar o depósito e limitar a quantidade exposta', { placas: ['AL-02', 'PR-01', 'PR-02'] }),
      item('vg-006', 'Produtos químicos incompatíveis separados e longe de alimentos', 'NR-26, 26.4.3; PGR (NR-1)', 'MTE-NR28-S3', 'Separar por compatibilidade e sinalizar', { conferir: true, placas: ['AL-09', 'AL-01'] }),
    ],
  },
  {
    id: 'vg-area-06-epi',
    nome: 'EPI',
    descricao: 'NR-6 — fornecimento, uso, registro e treinamento',
    itens: itensDaIndustria(['ind-034', 'ind-035', 'ind-036', 'ind-037', 'ind-038', 'ind-039'], 'vg-i'),
  },
  {
    id: 'vg-area-07-eletrica',
    nome: 'Instalações elétricas',
    descricao: 'NR-10 (numeração da redação em vigor; a nova NR-10, Portaria MTE 737/2026, renumera itens)',
    itens: itensDaIndustria(['ind-024', 'ind-025', 'ind-026', 'ind-027', 'ind-028'], 'vg-i'),
  },
  {
    id: 'vg-area-08-incendio',
    nome: 'Prevenção e combate a incêndio',
    descricao: 'NR-23 e Corpo de Bombeiros (regras da UF do estabelecimento)',
    itens: itensDaIndustria(['ind-044', 'ind-045', 'ind-049', 'ind-050', 'ind-051', 'ind-052'], 'vg-i'),
  },
  {
    id: 'vg-area-09-sanitarias',
    nome: 'Condições sanitárias e de conforto',
    descricao: 'NR-24 — sanitários, vestiários, refeições e água potável',
    itens: itensDaIndustria(['ind-067', 'ind-068', 'ind-069', 'ind-070'], 'vg-i'),
  },
  {
    id: 'vg-area-10-licencas',
    nome: 'Licenças de atividades reguladas',
    descricao: 'Farmácia, cosméticos, produtos para saúde, pet shop com alimentos — Vigilância Sanitária',
    itens: [
      item('vg-007', 'Licença sanitária válida, quando a atividade exigir (farmácia, cosméticos, saneantes, produtos para saúde, alimentos)', 'Lei 6.437/1977, art. 10, IV', 'VISA-LEVE', 'Protocolar ou renovar a licença sanitária', { gravidade: 'ALTA' }),
      item('vg-008', 'Produtos vencidos ou avariados fora da venda e identificados', 'Lei 6.437/1977, art. 10, XVIII', 'VISA-LEVE', 'Segregar e identificar os produtos impróprios'),
    ],
  },
];

export function modeloVarejoGeral(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_VAREJO_GERAL,
    organization_id: organizationId,
    nome: 'Inspeção — Comércio varejista (lojas em geral)',
    descricao:
      'Checklist de campo para lojas: área de vendas, caixas, estoque e mezanino, produtos perigosos, EPI, elétrica, incêndio e condições sanitárias, com multas do MTE (NR-28), do Corpo de Bombeiros da UF e, nas atividades reguladas, da Vigilância Sanitária.',
    ramo: 'COMERCIO',
    norma_principal: 'NR-1, 5, 6, 7, 8, 10, 11, 17, 23, 24, 26 e 35',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
