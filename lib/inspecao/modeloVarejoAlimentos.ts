/**
 * Modelo padrao: varejo de alimentos — supermercado, mercearia, padaria,
 * acougue e hortifruti (CNAE 47.1 e 47.2, e similares).
 *
 * MTE: graus, tipos e ementas do Anexo II da NR-28 (consolidada ate a
 * Portaria MTE 1.758/2026), multa pela gradacao do Anexo I (regras
 * MTE-NR28-*). NR-12 Anexo VII (serra de fita, amaciador, moedor) e Anexo VI
 * (amassadeira, batedeira, cilindro); NR-17 Anexo I (operadores de checkout).
 *
 * Vigilancia Sanitaria: RDC ANVISA 216/2004 (boas praticas em servicos de
 * alimentacao) e Lei 6.437/1977. A classe da infracao (leve, grave,
 * gravissima) depende das circunstancias; o modelo parte de "leve". Codigo
 * sanitario estadual ou municipal, quando houver, prevalece: cadastre a regra
 * com a UF na tabela.
 *
 * Itens marcados a conferir: grau e tipo do Anexo II conferidos; a
 * correspondencia texto-subitem deve ser revista antes de uso formal.
 */
import type { AreaDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';

export const ID_DO_MODELO_VAREJO_ALIMENTOS = 'modelo-varejo-alimentos';

const AREAS: AreaDoModelo[] = [
  {
    id: 'var-area-01-gestao',
    nome: 'Gestão de SST e documentos',
    descricao: 'GRO/PGR, ordens de serviço, capacitação, PCMSO e CIPA',
    itens: itensDaIndustria(['ind-001', 'ind-002', 'ind-003', 'ind-004', 'ind-005', 'ind-006', 'ind-007', 'ind-008', 'ind-009', 'ind-010'], 'var-i'),
  },
  {
    id: 'var-area-02-loja',
    nome: 'Loja (salão de vendas) e circulação',
    descricao: 'Gôndolas, pisos, passagens e saídas',
    itens: [
      item('var-001', 'Gôndolas e prateleiras estáveis, fixadas, com carga dentro da capacidade', 'NR-11, 11.3.1', 'MTE-NR28-S3', 'Fixar estruturas, indicar a carga máxima e redistribuir o estoque', { ementa: '111058-6', placas: ['ID-07'] }),
      item('var-002', 'Pisos sem buracos ou saliências; área molhada sinalizada e limpa logo', 'NR-8, 8.3.1', 'MTE-NR28-S3', 'Reparar o piso e usar cavalete de piso molhado', { ementa: '108031-8', conferir: true, placas: ['AL-15'] }),
      ...itensDaIndustria(['ind-033', 'ind-046', 'ind-047', 'ind-048'], 'var-i'),
    ],
  },
  {
    id: 'var-area-03-checkout',
    nome: 'Caixas (checkout)',
    descricao: 'NR-17, Anexo I — trabalho dos operadores de checkout',
    itens: [
      item('var-003', 'Posto do checkout adequado: alturas, alcances, espaço para pernas, assento regulável e apoio para os pés', 'NR-17, Anexo I, 3.1', 'MTE-NR28-S3', 'Adequar o mobiliário do checkout e fornecer assento e apoio', { ementa: '117276-0', conferir: true }),
      item('var-004', 'Manipulação de mercadorias sem esforço excessivo (esteira, leitor, ensacador, peso limitado)', 'NR-17, Anexo I, 4.1', 'MTE-NR28-S3', 'Instalar esteira e leitor adequados e apoio de empacotador', { ementa: '117280-8', conferir: true }),
      item('var-005', 'Organização do trabalho no caixa: pausas, rodízio e sem pressão por produtividade individual', 'NR-17, Anexo I, 5.1', 'MTE-NR28-S3', 'Implantar escala de pausas e rodízio', { ementa: '117285-9', conferir: true }),
      item('var-006', 'Operadores de checkout informados e treinados sobre os riscos e as medidas do Anexo I', 'NR-17, Anexo I, 7.1 a 7.6', 'MTE-NR28-S3', 'Treinar e registrar com conteúdo do Anexo I', { ementa: '117321-9', conferir: true }),
    ],
  },
  {
    id: 'var-area-04-acougue',
    nome: 'Açougue e peixaria',
    descricao: 'NR-12, Anexo VII (serra de fita, amaciador, moedor) e EPI de corte',
    itens: [
      item('var-007', 'Serra de fita com a fita protegida no entorno das polias e nas partes perigosas, com empurrador e mesa', 'NR-12, Anexo VII, 2.2', 'MTE-NR28-S4', 'Adequar a serra de fita ao Anexo VII ou substituir', { ementa: '312588-2', placas: ['OB-12', 'OB-15'] }),
      item('var-008', 'Amaciador de bife com a zona dos rolos protegida', 'NR-12, Anexo VII, 3.2', 'MTE-NR28-S4', 'Adequar ou substituir o amaciador', { ementa: '312600-5', conferir: true, placas: ['OB-12'] }),
      item('var-009', 'Moedor de carne com bocal que impede o acesso da mão à rosca e uso de empurrador', 'NR-12, Anexo VII, 4.2', 'MTE-NR28-S4', 'Adequar o bocal e fornecer empurrador', { ementa: '312603-0', conferir: true, placas: ['OB-12'] }),
      item('var-010', 'Fatiador de frios e demais máquinas com proteção da lâmina e das partes móveis', 'NR-12, 12.5.1', 'MTE-NR28-S4', 'Manter o protetor da lâmina e o empurrador', { ementa: '312358-8', placas: ['OB-12', 'AL-04'] }),
      item('var-011', 'Luva de malha de aço, avental e calçado antiderrapante fornecidos e em uso no corte e na desossa', 'NR-6, 6.5.1 c', 'MTE-NR28-S4', 'Fornecer e exigir o EPI de corte', { ementa: '206051-5', placas: ['OB-15', 'OB-06'] }),
      ...itensDaIndustria(['ind-017'], 'var-i'),
    ],
  },
  {
    id: 'var-area-05-padaria',
    nome: 'Padaria e confeitaria',
    descricao: 'NR-12, Anexo VI (amassadeira, batedeira, cilindro), fornos e GLP',
    itens: [
      item('var-012', 'Amassadeira com proteção móvel intertravada na zona do batedor', 'NR-12, Anexo VI, 2.2', 'MTE-NR28-S4', 'Instalar proteção intertravada com interface de segurança', { ementa: '312540-8', placas: ['OB-12', 'AL-04'] }),
      item('var-013', 'Batedeira com proteção na zona do batedor e parada com a tampa aberta', 'NR-12, Anexo VI, 3.2', 'MTE-NR28-S4', 'Adequar a batedeira ao Anexo VI', { ementa: '312546-7', conferir: true, placas: ['OB-12'] }),
      item('var-014', 'Cilindro de massa com proteção da zona dos rolos (não é permitido operar sem a proteção)', 'NR-12, Anexo VI, 4.2', 'MTE-NR28-S4', 'Adequar ou substituir o cilindro', { ementa: '312558-0', conferir: true, placas: ['OB-12', 'AL-04'] }),
      item('var-015', 'Modeladora, laminadora e demais máquinas de panificação conforme o Anexo VI', 'NR-12, Anexo VI, 5 a 9', 'MTE-NR28-S4', 'Verificar cada máquina contra o Anexo VI', { conferir: true, placas: ['OB-12'] }),
      item('var-016', 'Luva térmica para manusear fornos e assadeiras', 'NR-6, 6.5.1 c', 'MTE-NR28-S4', 'Fornecer luvas térmicas e sinalizar superfícies quentes', { ementa: '206051-5', placas: ['AL-07', 'OB-04'] }),
      ...itensDaIndustria(['ind-053'], 'var-i'),
    ],
  },
  {
    id: 'var-area-06-camaras',
    nome: 'Câmaras frias e congelados',
    descricao: 'Frio, vestimenta térmica e saída de emergência da câmara',
    itens: [
      item('var-017', 'Trabalhadores da câmara fria com vestimenta térmica completa (japona, calça, luvas, botas)', 'NR-6, 6.5.1 c', 'MTE-NR28-S4', 'Fornecer o conjunto térmico e controlar a entrega', { ementa: '206051-5', placas: ['AL-17', 'OB-01'] }),
      item('var-018', 'Câmara com abertura da porta pelo lado de dentro, iluminação e alarme interno', 'PGR (NR-1, 1.5.3.2) — medida de prevenção', 'MTE-NR28-S3', 'Instalar dispositivo de abertura interna e alarme', { conferir: true, placas: ['AL-17'] }),
      item('var-019', 'Exposição ao frio avaliada no PGR, com pausas para recuperação térmica (CLT, art. 253)', 'NR-1, 1.5.7.1 a; CLT, art. 253', 'MTE-NR28-S3', 'Incluir o frio no inventário de riscos e implantar as pausas', { ementa: '101206-1', conferir: true }),
    ],
  },
  {
    id: 'var-area-07-deposito',
    nome: 'Depósito, docas e recebimento',
    descricao: 'NR-11 (paleteiras e empilhadeiras), NR-17 (cargas) e armazenagem',
    itens: [
      ...itensDaIndustria(['ind-029', 'ind-030', 'ind-031', 'ind-032', 'ind-042'], 'var-i'),
      item('var-020', 'Escadas e meios de acesso a estoques elevados seguros (sem escalar prateleiras)', 'NR-8, 8.3.1 / NR-12, Anexo III', 'MTE-NR28-S3', 'Fornecer escada com guarda-corpo e proibir escalar estruturas', { conferir: true, placas: ['AL-11'] }),
    ],
  },
  {
    id: 'var-area-08-epi',
    nome: 'EPI',
    descricao: 'NR-6 — fornecimento, uso, registro e treinamento',
    itens: itensDaIndustria(['ind-035', 'ind-036', 'ind-037', 'ind-038', 'ind-039'], 'var-i'),
  },
  {
    id: 'var-area-09-eletrica',
    nome: 'Instalações elétricas',
    descricao: 'NR-10 (numeração da redação em vigor; a nova NR-10, Portaria MTE 737/2026, renumera itens)',
    itens: itensDaIndustria(['ind-024', 'ind-025', 'ind-026', 'ind-027', 'ind-028'], 'var-i'),
  },
  {
    id: 'var-area-10-incendio',
    nome: 'Prevenção e combate a incêndio',
    descricao: 'NR-23 e Corpo de Bombeiros (regras da UF do estabelecimento)',
    itens: itensDaIndustria(['ind-044', 'ind-045', 'ind-049', 'ind-050', 'ind-051', 'ind-052'], 'var-i'),
  },
  {
    id: 'var-area-11-sanitarias',
    nome: 'Condições sanitárias e de conforto',
    descricao: 'NR-24 — sanitários, vestiários, refeitório e água potável',
    itens: itensDaIndustria(['ind-067', 'ind-068', 'ind-069', 'ind-070'], 'var-i'),
  },
  {
    id: 'var-area-12-boas-praticas',
    nome: 'Boas práticas e Vigilância Sanitária',
    descricao: 'RDC ANVISA 216/2004 e Lei 6.437/1977 (ou código sanitário estadual/municipal)',
    itens: [
      item('var-021', 'Licença sanitária (alvará da Vigilância Sanitária) válida e exposta', 'Lei 6.437/1977, art. 10, IV', 'VISA-LEVE', 'Protocolar ou renovar a licença sanitária', { gravidade: 'CRITICA' }),
      item('var-022', 'Manual de Boas Práticas e POPs implantados e disponíveis', 'RDC 216/2004, 4.11; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Elaborar o Manual e os POPs com responsável técnico'),
      item('var-023', 'Manipuladores com uniforme limpo, touca, sem adornos, e capacitados em boas práticas', 'RDC 216/2004, 4.6; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Fornecer uniforme e touca e capacitar os manipuladores', { placas: ['OB-13', 'OB-14'] }),
      item('var-024', 'Lavatório exclusivo para as mãos na área de manipulação, com sabonete e papel', 'RDC 216/2004, 4.1; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Instalar lavatório com acionamento sem contato manual', { placas: ['OB-14'] }),
      item('var-025', 'Temperatura de câmaras, balcões e expositores controlada e registrada', 'RDC 216/2004, 4.8 e 4.10; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Instalar termômetros e planilha de registro diário'),
      item('var-026', 'Produtos vencidos, avariados ou impróprios fora da área de venda e identificados', 'Lei 6.437/1977, art. 10, XVIII', 'VISA-LEVE', 'Retirar e segregar os produtos impróprios em área identificada', { gravidade: 'CRITICA' }),
      item('var-027', 'Controle integrado de pragas por empresa especializada, com comprovante', 'RDC 216/2004, 4.3; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Contratar empresa licenciada e guardar os certificados'),
      item('var-028', 'Reservatório de água higienizado a cada 6 meses, com registro', 'RDC 216/2004, 4.4; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Higienizar o reservatório e guardar o comprovante'),
      item('var-029', 'Resíduos em coletores com tampa e pedal, retirados com frequência, em área separada', 'RDC 216/2004, 4.5; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Adequar coletores e área de resíduos'),
      item('var-030', 'Área de manipulação com acesso restrito, separada da circulação de clientes', 'RDC 216/2004, 4.1; Lei 6.437/1977, art. 10, XXIX', 'VISA-LEVE', 'Restringir e sinalizar o acesso', { placas: ['PR-03', 'PR-05'] }),
    ],
  },
];

/** Copia itens deste modelo para outro, com id novo ('var-' trocado pelo prefixo). */
export function itensDoVarejo(ids: string[], prefixo: string) {
  const todos = AREAS.flatMap((a) => a.itens);
  return ids.map((id) => {
    const it = todos.find((x) => x.id === id);
    if (!it) throw new Error(`Item ${id} não existe no modelo do varejo de alimentos`);
    return { ...JSON.parse(JSON.stringify(it)), id: id.replace(/^var-/, prefixo) };
  });
}

export function modeloVarejoAlimentos(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_VAREJO_ALIMENTOS,
    organization_id: organizationId,
    nome: 'Inspeção — Varejo de alimentos (supermercado, padaria, açougue)',
    descricao:
      'Checklist de campo para comércio varejista de alimentos: loja, caixas (NR-17 Anexo I), açougue e padaria (NR-12 Anexos VI e VII), câmaras frias, depósito, e boas práticas da Vigilância Sanitária, com multas do MTE (NR-28), do Corpo de Bombeiros da UF e da Lei 6.437/1977.',
    ramo: 'COMERCIO_ALIMENTOS',
    norma_principal: 'NR-1, 5, 6, 7, 8, 10, 11, 12, 17, 23 e 24; RDC 216/2004',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
