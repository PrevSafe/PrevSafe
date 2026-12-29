/**
 * PrevSafe System Navigation Codes Registry
 * 
 * Permite navegação ultrarrápida por código numérico:
 * Ex: Digitar '100' navega para 'Cadastro de Funcionários & Trabalhadores'
 *     Digitar '10' ou '010' navega para 'Dashboard Executivo'
 *     Digitar '50' navega para 'Ordens de Serviço (OS NR-01)'
 */

export interface NavigationCodeItem {
  code: string;               // Código numérico principal, ex: '100'
  aliases?: string[];         // Aliases adicionais, ex: ['func', 'trabalhadores']
  viewId: string;             // ID da view no app/page.tsx
  subTab?: string;            // Sub-aba se aplicável (ex: 'EMPLOYEES' na Engenharia SST)
  title: string;              // Título legível em português
  category: string;           // Categoria do menu
  description: string;        // Breve descrição do recurso
  iconName?: string;          // Nome de referência do ícone
  badge?: string;             // Badge visual opcional
}

export const NAVIGATION_CODES: NavigationCodeItem[] = [
  // ==========================================
  // 100 - TRABALHADORES & RECURSOS HUMANOS
  // ==========================================
  {
    code: '100',
    aliases: ['101', 'func', 'trabalhadores'],
    viewId: 'sst-engineering',
    subTab: 'EMPLOYEES',
    title: 'Engenharia SST e trabalhadores',
    category: 'ENGENHARIA SST',
    description: 'Gestão de trabalhadores, admissões, matrículas e-Social, fichas de EPI e ASO',
    badge: 'NR-01 / eSocial'
  },
  {
    code: '110',
    aliases: ['111', 'cargos', 'funcoes'],
    viewId: 'sst-engineering',
    subTab: 'HIERARCHY',
    title: 'Cargos, Funções & CBO',
    category: 'ENGENHARIA SST',
    description: 'Cadastro de cargos, atribuições e códigos CBO da empresa',
    badge: 'Hierarquia'
  },
  {
    code: '120',
    aliases: ['121', 'setores', 'unidades'],
    viewId: 'sst-engineering',
    subTab: 'HIERARCHY',
    title: 'Setores, Unidades & Estabelecimentos',
    category: 'ENGENHARIA SST',
    description: 'Estrutura organizacional, plantas físicas e setores de trabalho',
    badge: 'Hierarquia'
  },
  {
    code: '130',
    aliases: ['131', 'ghe', 'grupos'],
    viewId: 'sst-engineering',
    subTab: 'GHE_RISKS',
    title: 'GHE & Grupos Homogêneos de Exposição',
    category: 'ENGENHARIA SST',
    description: 'Inventário de riscos por GHE para PGR e LTCAT',
    badge: 'PGR / LTCAT'
  },
  {
    code: '140',
    aliases: ['141', 'treinamentos', 'capacitacao'],
    viewId: 'sst-engineering',
    subTab: 'INTEGRATION_TRAINING',
    title: 'Treinamentos de Integração & NRs',
    category: 'ENGENHARIA SST',
    description: 'Capacitações obrigatórias de NRs, certificados e validades',
    badge: 'NR-01'
  },
  {
    code: '150',
    aliases: ['151', 'assinaturas', 'biometria'],
    viewId: 'sst-engineering',
    subTab: 'SIGNATURES',
    title: 'Assinaturas Digitais & Fichas SST',
    category: 'ENGENHARIA SST',
    description: 'Controle de assinaturas de Ordens de Serviço, EPIs e termos',
    badge: 'Digital'
  },
  {
    code: '160',
    aliases: ['exames-aplicados', 'exames-realizados'],
    viewId: 'exams-applied',
    title: 'Exames aplicados',
    category: 'ENGENHARIA SST',
    description: 'Consultar, cadastrar e alterar os exames realizados nos ASOs dos trabalhadores',
    badge: 'NR-07'
  },
  {
    code: '175',
    aliases: ['gestao-pgr', 'pgr-gestao'],
    viewId: 'pgr-management',
    title: 'Gestão do PGR',
    category: 'ENGENHARIA SST',
    description: 'Levantamento preliminar, inspeções, integração com o PCMSO, análise de acidentes, consulta aos trabalhadores, revisão da avaliação e guarda dos documentos do PGR',
    badge: 'NR-01'
  },

  // ==========================================
  // 010 a 040 - DASHBOARDS EXECUTIVOS & BI
  // ==========================================
  {
    code: '010',
    aliases: ['10', 'dash', 'executivo'],
    viewId: 'dashboard-exec',
    title: 'Painel do dia',
    category: 'OPERAÇÃO',
    description: 'O que pede ação hoje: exceções, indicadores do mês e fila de pendências',
    badge: 'Entrada'
  },
  {
    code: '020',
    aliases: ['20', 'operacional', 'sla'],
    viewId: 'dashboard-oper',
    title: 'Visão operacional',
    category: 'ANÁLISES',
    description: 'Monitoramento de ordens de serviço, capacidade técnica e prazos',
    badge: 'Operação'
  },
  {
    code: '030',
    aliases: ['30', 'comercial', 'vendas'],
    viewId: 'dashboard-comm',
    title: 'Visão comercial',
    category: 'ANÁLISES',
    description: 'Funil de propostas, conversão e desempenho comercial',
    badge: 'Comercial'
  },
  {
    code: '040',
    aliases: ['40', 'qualidade', 'nps'],
    viewId: 'dashboard-qual',
    title: 'Visão de qualidade',
    category: 'ANÁLISES',
    description: 'NPS, satisfação e reincidência de retrabalho',
    badge: 'Qualidade'
  },

  // ==========================================
  // 050 a 090 - OPERAÇÕES, OS & DOCUMENTOS
  // ==========================================
  {
    code: '050',
    aliases: ['50', 'os', 'servicos'],
    viewId: 'service-orders',
    title: 'Ordens de serviço',
    category: 'OPERAÇÃO',
    description: 'Abertura, acompanhamento de etapas, laudos e fechamento de serviços',
    badge: 'Principal'
  },
  {
    code: '060',
    aliases: ['60', 'pgr', 'pcmso', 'ltcat'],
    viewId: 'sst-engineering',
    subTab: 'HIERARCHY',
    title: 'Engenharia SST — PGR e PCMSO',
    category: 'ENGENHARIA SST',
    description: 'Ambiente completo de engenharia de segurança e medicina ocupacional',
    badge: 'NR-01/07/09'
  },
  {
    code: '070',
    aliases: ['70', 'riscos', 'tabela24'],
    viewId: 'occupational-risks-catalog',
    title: 'Catálogo de riscos',
    category: 'ENGENHARIA SST',
    description: 'Banco de agentes físicos, químicos, biológicos, ergonômicos e mecânicos',
    badge: 'Tabela 24'
  },
  {
    code: '075',
    aliases: ['75', 'catalogo-exames', 'exames-catalogo'],
    viewId: 'exam-catalog',
    title: 'Catálogo de exames',
    category: 'ENGENHARIA SST',
    description: 'Padrões de exame do PCMSO: periodicidade e tipos ADM, DEM, RET, PER e MRO',
    badge: 'Tabela 27'
  },
  {
    code: '080',
    aliases: ['80', 'documentos', 'laudos'],
    viewId: 'documents',
    title: 'Documentos e laudos',
    category: 'ENGENHARIA SST',
    description: 'Gestão de arquivos técnicos, laudos emitidos e acervo digital',
    badge: 'Documentos'
  },
  {
    code: '090',
    aliases: ['90', 'templates', 'catalogo'],
    viewId: 'service-templates',
    title: 'Catálogo de serviços e NRs',
    category: 'ENGENHARIA SST',
    description: 'Modelos de serviços pré-configurados para propostas e OSs',
    badge: 'Serviços'
  },

  {
    code: '095',
    aliases: ['95', 'ambientes', 'ambiente'],
    viewId: 'environment-types',
    title: 'Tipos de ambiente físico',
    category: 'ENGENHARIA SST',
    description: 'Opções do campo Tipo de Ambiente Físico: cadastro padrão e de cada empresa',
    badge: 'Cadastro'
  },

  // ==========================================
  // 200 a 290 - PROTEÇÃO, CIPA & PREVENÇÃO
  // ==========================================
  {
    code: '200',
    aliases: ['epi', 'ca'],
    viewId: 'epi-management',
    title: 'EPI e biometria',
    category: 'ENGENHARIA SST',
    description: 'Controle de CA, entrega de equipamentos de proteção e biometria',
    badge: 'NR-06'
  },
  {
    code: '210',
    aliases: ['cipa', 'eleicao'],
    viewId: 'cipa-management',
    title: 'CIPA e eleições',
    category: 'ENGENHARIA SST',
    description: 'Dimensionamento, atas de reunião, votação secreta e posse',
    badge: 'NR-05'
  },
  {
    code: '220',
    aliases: ['pcmso', 'exames', 'aso'],
    viewId: 'sst-engineering',
    subTab: 'EXAMS_PCMSO',
    title: 'Exames ocupacionais e ASO',
    category: 'ENGENHARIA SST',
    description: 'Protocolos de exames complementares, clínicos e convocação de ASO',
    badge: 'NR-07'
  },

  {
    code: '230',
    aliases: ['inspecao', 'vistoria', 'multas', 'checklist'],
    viewId: 'field-inspections',
    title: 'Inspeções de campo',
    category: 'OPERAÇÃO',
    description: 'Checklist por área com fotos (offline), relatório PDF e tabelas de multas versionadas',
    badge: 'NR-31'
  },

  // ==========================================
  // 300 a 390 - SINISTRALIDADE & EVENTOS eSOCIAL
  // ==========================================
  {
    code: '300',
    aliases: ['cat', 'afastamentos'],
    viewId: 'cat-absences',
    title: 'CAT e afastamentos',
    category: 'eSOCIAL E SINISTRALIDADE',
    description: 'Emissão de Comunicado de Acidente de Trabalho e atestados médicos',
    badge: 'S-2210 / 2230'
  },
  {
    code: '310',
    aliases: ['acidentes', 'investigacao', 'ishikawa'],
    viewId: 'accidents-incidents',
    title: 'Acidentes e incidentes',
    category: 'eSOCIAL E SINISTRALIDADE',
    description: 'Investigação profunda de causas com 5W2H, Ishikawa e Pirâmide de Bird',
    badge: 'NBR 14280'
  },
  {
    code: '320',
    aliases: ['esocial', 'robo', 'transmissao'],
    viewId: 'esocial',
    title: 'Eventos eSocial',
    category: 'eSOCIAL E SINISTRALIDADE',
    description: 'Robô de transmissão de lotes XML (S-2210, S-2220 e S-2240) com A1',
    badge: 'Governo'
  },

  // ==========================================
  // 400 a 490 - COMERCIAL, CRM & FINANCEIRO
  // ==========================================
  {
    code: '400',
    aliases: ['clientes', 'crm'],
    viewId: 'crm-clients',
    title: 'Clientes e unidades',
    category: 'COMERCIAL E FINANCEIRO',
    description: 'Base de empresas contratantes, filiais, graus de risco e contatos',
    badge: 'Clientes'
  },
  {
    code: '410',
    aliases: ['leads', 'funil'],
    viewId: 'crm-leads',
    title: 'Leads e oportunidades',
    category: 'COMERCIAL E FINANCEIRO',
    description: 'Prospecção, etapas de qualificação e pipeline de novos negócios',
    badge: 'CRM'
  },
  {
    code: '420',
    aliases: ['propostas', 'orcamentos'],
    viewId: 'proposals',
    title: 'Propostas',
    category: 'COMERCIAL E FINANCEIRO',
    description: 'Gerador de propostas com precificação por funcionário/NR e link de aceite',
    badge: 'Propostas'
  },
  {
    code: '430',
    aliases: ['contratos', 'assinatura'],
    viewId: 'contracts',
    title: 'Contratos e assinaturas',
    category: 'COMERCIAL E FINANCEIRO',
    description: 'Gestão de contratos ativos, reajustes, vigências e assinatura digital',
    badge: 'Contratos'
  },
  {
    code: '450',
    aliases: ['financeiro', 'caixa', 'dre'],
    viewId: 'financial',
    title: 'Financeiro e fluxo de caixa',
    category: 'COMERCIAL E FINANCEIRO',
    description: 'Contas a pagar e receber, fluxo de caixa diário e DRE operacional',
    badge: 'Finanças'
  },

  // ==========================================
  // 500 a 590 - DEMANDAS, RELATÓRIOS & COMUNICAÇÃO
  // ==========================================
  {
    code: '500',
    aliases: ['relatorios', 'bi', 'excel', 'pdf'],
    viewId: 'reports',
    title: 'Relatórios e BI',
    category: 'ANÁLISES',
    description: 'Exportação em lote de laudos em PDF e planilhas analíticas em Excel',
    badge: 'XLSX / PDF'
  },
  {
    code: '510',
    aliases: ['pendencias', 'chamados', 'sla'],
    viewId: 'requests',
    title: 'Pendências e SLA',
    category: 'OPERAÇÃO',
    description: 'Tickets de suporte, chamados internos e controle de tempo de resposta',
    badge: 'Chamados'
  },
  {
    code: '520',
    aliases: ['comunicacao', 'whatsapp', 'email'],
    viewId: 'communications',
    title: 'Comunicação e cobrança',
    category: 'OPERAÇÃO',
    description: 'Disparos automáticos de avisos de vencimento de ASO e laudos',
    badge: 'WhatsApp'
  },
  {
    code: '530',
    aliases: ['notificacoes', 'webhooks'],
    viewId: 'notifications',
    title: 'Notificações e webhooks',
    category: 'GOVERNANÇA',
    description: 'Configuração de alertas em tempo real e integrações externas',
    badge: 'Alertas'
  },

  // ==========================================
  // 600 a 690 - GOVERNANÇA, USUÁRIOS & SAAS
  // ==========================================
  {
    code: '600',
    aliases: ['usuarios', 'perfis', 'rbac'],
    viewId: 'users-management',
    title: 'Usuários e perfis',
    category: 'GOVERNANÇA',
    description: 'Controle RBAC, concessão de permissões e convites para a plataforma',
    badge: 'Segurança'
  },
  {
    code: '610',
    aliases: ['saas', 'tenants', 'assinantes'],
    viewId: 'saas-management',
    title: 'Assinantes SaaS',
    category: 'GOVERNANÇA',
    description: 'Controle de planos, limites de usuários e isolamento de dados',
    badge: 'SaaS'
  },
  {
    code: '620',
    aliases: ['auditoria', 'logs', 'audit'],
    viewId: 'audit-logs',
    title: 'Auditoria do sistema',
    category: 'GOVERNANÇA',
    description: 'Trilha de auditoria com IP, data/hora e registros imutáveis de operações',
    badge: 'Auditoria'
  },
  {
    code: '650',
    aliases: ['site', 'blog', 'conteudo', 'publicacao', 'artigo', 'noticia', 'landing', 'marketing'],
    viewId: 'site-content',
    title: 'Site e conteúdo',
    category: 'GOVERNANÇA',
    description: 'Publicações e páginas de serviço do site público prevsafe.com.br',
    badge: 'Público'
  },
  {
    code: '640',
    aliases: [
      'configuracoes', 'parametros', 'settings', 'empresa', 'dados da empresa',
      'responsavel tecnico', 'responsabilidade tecnica', 'crea', 'art', 'crm',
      'medico do pcmso', 'cnpj', 'razao social'
    ],
    viewId: 'settings',
    title: 'Configurações da empresa',
    category: 'GOVERNANÇA',
    description: 'Dados da empresa, responsabilidade técnica dos laudos e conexão com o banco',
    badge: 'Config'
  },

  // ==========================================
  // 700 a 790 - EXPERIÊNCIAS ESPECIAIS & SUPORTE
  // ==========================================
  {
    code: '700',
    aliases: ['portal', 'portal-cliente'],
    viewId: 'client-portal',
    title: 'Portal do cliente',
    category: 'AJUDA E PORTAIS',
    description: 'Interface exclusiva para empresas contratantes visualizarem seus laudos',
    badge: 'Externo'
  },
  {
    code: '710',
    aliases: ['pwa', 'campo', 'tecnico'],
    viewId: 'technician-field',
    title: 'App de campo (PWA)',
    category: 'AJUDA E PORTAIS',
    description: 'Aplicativo mobile para vistorias em campo com modo 100% offline',
    badge: 'Mobile'
  },
  {
    code: '720',
    aliases: ['ajuda', 'tutoriais', 'help'],
    viewId: 'help-center',
    title: 'Central de ajuda',
    category: 'AJUDA E PORTAIS',
    description: 'Tutoriais ilustrados, vídeos demonstrativos e guias de normas',
    badge: 'Tutoriais'
  }
];

/**
 * Busca um item pelo código numérico exato ou alias
 */
export function findNavigationByCode(codeOrAlias: string): NavigationCodeItem | undefined {
  if (!codeOrAlias) return undefined;
  const clean = codeOrAlias.trim().toLowerCase();
  return NAVIGATION_CODES.find(item => 
    item.code.toLowerCase() === clean || 
    (item.aliases && item.aliases.some(a => a.toLowerCase() === clean))
  );
}

/**
 * Filtra itens por busca textual (código, título ou categoria)
 */
export function searchNavigationCodes(term: string): NavigationCodeItem[] {
  if (!term || !term.trim()) return NAVIGATION_CODES;
  const clean = term.trim().toLowerCase();
  return NAVIGATION_CODES.filter(item => 
    item.code.includes(clean) ||
    item.title.toLowerCase().includes(clean) ||
    item.category.toLowerCase().includes(clean) ||
    (item.aliases && item.aliases.some(a => a.toLowerCase().includes(clean)))
  );
}
