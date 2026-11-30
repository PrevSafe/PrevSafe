/**
 * Modelo padrao: construcao civil — canteiros de obra (CNAE 41 a 43).
 *
 * NR-18 na redacao da Portaria SEPRT 3.733/2020 (consolidada ate a Portaria
 * MTE 203/2026). Codigos de ementa, graus e tipos do Anexo II da NR-28
 * (consolidada ate a Portaria MTE 1.758/2026); multa pela gradacao do Anexo I
 * (regras MTE-NR28-*), pelo numero de empregados do estabelecimento (a obra).
 *
 * Itens marcados a conferir: grau e tipo do Anexo II conferidos; a
 * correspondencia texto-subitem deve ser revista antes de uso formal.
 */
import type { AreaDoModelo, ItemDoModelo, ModeloDeChecklist } from '@/types/inspecao';
import { item, itensDaIndustria } from '@/lib/inspecao/modeloIndustria';

export const ID_DO_MODELO_CONSTRUCAO = 'modelo-construcao-civil';

/** Copia da industria trocando as placas (ex.: EPI do canteiro com capacete). */
function comPlacas(itens: ItemDoModelo[], placas: string[]): ItemDoModelo[] {
  return itens.map((it) => ({ ...it, placas }));
}

const AREAS: AreaDoModelo[] = [
  {
    id: 'con-area-01-gestao',
    nome: 'Gestão da obra e documentos',
    descricao: 'PGR do canteiro (NR-18), PCMSO, CIPA e capacitação',
    itens: [
      item('con-001', 'PGR do canteiro elaborado e implementado, com riscos e medidas de cada etapa da obra', 'NR-18, 18.4.1 e 18.4.5', 'MTE-NR28-S3', 'Elaborar e implementar o PGR da obra', { ementa: '318141-3' }),
      item('con-002', 'PGR elaborado por profissional legalmente habilitado em segurança do trabalho', 'NR-18, 18.4.2 e 18.4.3.1', 'MTE-NR28-S3', 'Contratar profissional habilitado para o PGR', { ementa: '318142-1' }),
      item('con-003', 'PGR com projetos de proteção coletiva, SPIQ e relação de EPI com especificações', 'NR-18, 18.4.3 a a e', 'MTE-NR28-S2', 'Completar o PGR com projetos e relação de EPI', { ementa: '318143-0' }),
      ...itensDaIndustria(['ind-004', 'ind-006', 'ind-008', 'ind-009'], 'con-i'),
      item('con-004', 'Treinamento básico em segurança (4 h, presencial) na admissão e a cada 2 anos', 'NR-18, 18.14.1.1 e Anexo I', 'MTE-NR28-S3', 'Realizar o treinamento antes do início das atividades', { ementa: '318427-7' }),
      item('con-005', 'Capacitação específica dos operadores de máquinas e equipamentos (grua, guindaste, elevador, betoneira)', 'NR-18, 18.14.2', 'MTE-NR28-S3', 'Capacitar os operadores conforme o Anexo I', { ementa: '318428-5' }),
    ],
  },
  {
    id: 'con-area-02-vivencia',
    nome: 'Áreas de vivência',
    descricao: 'NR-18, 18.5 — sanitários, vestiário, refeições e alojamento',
    itens: [
      item('con-006', 'Instalações sanitárias no canteiro, em número suficiente e limpas', 'NR-18, 18.5.1 a', 'MTE-NR28-S3', 'Instalar sanitários conforme o projeto das áreas de vivência', { ementa: '318150-2' }),
      item('con-007', 'Vestiário com armários', 'NR-18, 18.5.1 b', 'MTE-NR28-S3', 'Instalar vestiário com armários individuais', { ementa: '318151-0' }),
      item('con-008', 'Local para refeições coberto, limpo, com mesas e assentos', 'NR-18, 18.5.1 c', 'MTE-NR28-S3', 'Adequar o local de refeições', { ementa: '318152-9' }),
      item('con-009', 'Alojamento adequado, quando houver trabalhadores alojados', 'NR-18, 18.5.1 d e 18.5.4', 'MTE-NR28-S3', 'Adequar o alojamento', { ementa: '318153-7' }),
      ...itensDaIndustria(['ind-070'], 'con-i'),
    ],
  },
  {
    id: 'con-area-03-eletrica',
    nome: 'Instalações elétricas do canteiro',
    descricao: 'NR-18, 18.6',
    itens: [
      item('con-010', 'Serviços em instalações elétricas só por trabalhadores autorizados', 'NR-18, 18.6.3', 'MTE-NR28-S3', 'Autorizar formalmente os eletricistas (NR-10)', { ementa: '318159-6' }),
      item('con-011', 'Cabos e condutores protegidos contra impacto e umidade, sem emendas expostas nem fios no chão de passagem', 'NR-18, 18.6.5 a a d', 'MTE-NR28-S3', 'Elevar ou proteger os cabos e refazer emendas', { ementa: '318161-8' }),
      item('con-012', 'Sistema de aterramento elétrico de proteção', 'NR-18, 18.6.7', 'MTE-NR28-S3', 'Instalar e medir o aterramento', { ementa: '318163-4' }),
      item('con-013', 'Quadros de distribuição fechados, com partes vivas inacessíveis, identificados e protegidos', 'NR-18, 18.6.10 a a h', 'MTE-NR28-S3', 'Fechar e identificar os quadros', { ementa: '318166-9', placas: ['ID-05', 'AL-03'] }),
    ],
  },
  {
    id: 'con-area-04-escavacao',
    nome: 'Demolição, escavações e fundações',
    descricao: 'NR-18, 18.7.1 e 18.7.2',
    itens: [
      item('con-014', 'Escavação com mais de 1,25 m protegida por talude ou escoramento projetado por profissional habilitado', 'NR-18, 18.7.2.8', 'MTE-NR28-S3', 'Executar talude ou escoramento conforme projeto', { ementa: '318186-3', placas: ['AL-18'] }),
      item('con-015', 'Faixa livre de no mínimo 1 m nas bordas da escavação (sem material nem equipamento)', 'NR-18, 18.7.2.7', 'MTE-NR28-S3', 'Afastar materiais e equipamentos da borda', { ementa: '318185-5', placas: ['AL-18'] }),
      item('con-016', 'Escavação sinalizada e com barreira no perímetro', 'NR-18, 18.7.2.2 e 18.7.2.2.1', 'MTE-NR28-S3', 'Instalar barreira e sinalização', { ementa: '318180-4', placas: ['AL-18'] }),
      item('con-017', 'Plano de demolição elaborado e implementado por profissional habilitado (quando houver demolição)', 'NR-18, 18.7.1.1', 'MTE-NR28-S3', 'Elaborar o plano antes de demolir', { ementa: '318177-4' }),
    ],
  },
  {
    id: 'con-area-05-quedas',
    nome: 'Proteção contra quedas',
    descricao: 'NR-18, 18.9 e 18.7.8; NR-35',
    itens: [
      item('con-018', 'Proteção coletiva onde houver risco de queda (periferia, poços, vãos)', 'NR-18, 18.9.1', 'MTE-NR28-S3', 'Instalar guarda-corpo, tela ou fechamento', { ementa: '318273-8', placas: ['AL-11'] }),
      item('con-019', 'Aberturas no piso fechadas de forma provisória e fixa, ou com proteção contra queda', 'NR-18, 18.9.2 a e b', 'MTE-NR28-S3', 'Fechar as aberturas com tampa fixada', { ementa: '318274-6', placas: ['AL-11'] }),
      item('con-020', 'Guarda-corpo com travessão superior a 1,2 m, intermediário a 0,7 m e rodapé de 0,15 m', 'NR-18, 18.9.4.2', 'MTE-NR28-S3', 'Adequar o guarda-corpo às medidas', { ementa: '318277-0' }),
      item('con-021', 'Plataformas de proteção (bandejas) projetadas por profissional habilitado, quando previstas', 'NR-18, 18.9.4.3 a a c', 'MTE-NR28-S3', 'Instalar bandejas conforme projeto', { ementa: '318278-9', conferir: true }),
      item('con-022', 'Serviço em telhados e coberturas acima de 2 m com medidas contra queda (linha de vida, passarelas)', 'NR-18, 18.7.8.1.1', 'MTE-NR28-S3', 'Instalar linha de vida e passarelas', { ementa: '318252-5', conferir: true, placas: ['OB-17'] }),
      ...comPlacas(itensDaIndustria(['ind-060', 'ind-061'], 'con-i'), ['OB-17', 'AL-11']),
    ],
  },
  {
    id: 'con-area-06-acessos',
    nome: 'Escadas, rampas, passarelas e andaimes',
    descricao: 'NR-18, 18.8 e 18.12',
    itens: [
      item('con-023', 'Escada ou rampa em todo desnível acima de 0,4 m', 'NR-18, 18.8.1', 'MTE-NR28-S3', 'Instalar escada ou rampa', { ementa: '318254-1' }),
      item('con-024', 'Escadas portáteis em bom estado, apoiadas e fixadas, ultrapassando o piso de chegada', 'NR-18, 18.8.3', 'MTE-NR28-S3', 'Substituir escadas danificadas e fixar no uso', { ementa: '318256-8', conferir: true }),
      item('con-025', 'Andaimes com base firme, piso completo, guarda-corpo e projeto quando exigido', 'NR-18, 18.12.1 a a e', 'MTE-NR28-S3', 'Adequar o andaime antes do uso', { ementa: '318371-8', placas: ['AL-11'] }),
      item('con-026', 'Montagem e desmontagem de andaimes por trabalhador capacitado, com proteção contra queda', 'NR-18, 18.12.6 a a d', 'MTE-NR28-S3', 'Capacitar montadores e usar SPIQ na montagem', { ementa: '318378-5', placas: ['OB-17'] }),
      item('con-027', 'Andaime inspecionado e liberado antes do uso, com registro', 'NR-18, 18.12.3', 'MTE-NR28-S3', 'Implantar liberação diária do andaime', { ementa: '318375-0', conferir: true }),
    ],
  },
  {
    id: 'con-area-07-maquinas',
    nome: 'Máquinas, ferramentas e movimentação de cargas',
    descricao: 'NR-18, 18.10 e 18.11; NR-12 e NR-11',
    itens: [
      item('con-028', 'Serra circular com bancada estável, coifa, cutelo divisor e lâmina afiada e travada', 'NR-18, 18.10.1.5 a a h', 'MTE-NR28-S3', 'Adequar a serra circular ou retirar de uso', { ementa: '318290-8', placas: ['OB-12', 'OB-03'] }),
      ...comPlacas(itensDaIndustria(['ind-011'], 'con-i'), ['OB-12', 'AL-04']),
      item('con-029', 'Trabalhadores capacitados e instruídos para usar as ferramentas', 'NR-18, 18.10.2.1', 'MTE-NR28-S3', 'Treinar no uso das ferramentas', { ementa: '318329-7' }),
      item('con-030', 'Ferramentas elétricas manuais com isolamento ou aterramento e em bom estado', 'NR-18, 18.10.2', 'MTE-NR28-S3', 'Retirar de uso ferramentas danificadas', { conferir: true }),
      item('con-031', 'Elevador de obra e equipamentos de guindar instalados, mantidos e operados conforme o item 18.11', 'NR-18, 18.11.3', 'MTE-NR28-S3', 'Regularizar instalação, manutenção e operação', { ementa: '318348-3', conferir: true }),
      item('con-032', 'Área de içamento isolada e sinalizada; ninguém sob carga suspensa', 'NR-18, 18.13.1', 'MTE-NR28-S3', 'Isolar a área de içamento', { ementa: '318425-0', placas: ['AL-19'] }),
      ...itensDaIndustria(['ind-029'], 'con-i'),
    ],
  },
  {
    id: 'con-area-08-sinalizacao-epi',
    nome: 'Sinalização e EPI',
    descricao: 'NR-18, 18.13 e NR-6',
    itens: [
      item('con-033', 'Canteiro sinalizado: saídas, riscos de queda e choque, EPI obrigatório, isolamento de cargas, acesso de veículos', 'NR-18, 18.13.1 a a g', 'MTE-NR28-S3', 'Instalar a sinalização do canteiro', { ementa: '318425-0', placas: ['OB-16', 'OB-01', 'AL-11', 'AL-03', 'EM-06'] }),
      item('con-034', 'Vestimenta de alta visibilidade onde há circulação de veículos e cargas', 'NR-18, 18.13.2', 'MTE-NR28-S2', 'Fornecer e exigir colete refletivo', { ementa: '318426-9' }),
      ...comPlacas(itensDaIndustria(['ind-034', 'ind-035'], 'con-i'), ['OB-16', 'OB-06', 'OB-04']),
      ...itensDaIndustria(['ind-036', 'ind-037', 'ind-038', 'ind-039'], 'con-i'),
    ],
  },
  {
    id: 'con-area-09-incendio',
    nome: 'Prevenção de incêndio e inflamáveis',
    descricao: 'NR-23 e Corpo de Bombeiros (regras da UF)',
    itens: itensDaIndustria(['ind-044', 'ind-045', 'ind-049', 'ind-053'], 'con-i'),
  },
];

export function modeloConstrucao(organizationId = ''): ModeloDeChecklist {
  return {
    id: ID_DO_MODELO_CONSTRUCAO,
    organization_id: organizationId,
    nome: 'Inspeção — Construção civil (canteiro de obra)',
    descricao:
      'Checklist de campo para canteiros de obra pela NR-18: PGR da obra, áreas de vivência, elétrica, escavações, quedas, escadas e andaimes, máquinas e cargas, sinalização e EPI, com multa pela NR-28 e itens do Corpo de Bombeiros da UF.',
    ramo: 'CONSTRUCAO',
    norma_principal: 'NR-18; NR-5, 6, 7, 12, 23 e 35',
    versao: '2026.1',
    areas: JSON.parse(JSON.stringify(AREAS)),
    origem: 'PADRAO_DO_SISTEMA',
    ativo: true,
    created_at: '2026-11-29T00:00:00.000Z',
    updated_at: '2026-11-29T00:00:00.000Z',
  };
}
