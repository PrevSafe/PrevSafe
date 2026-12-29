/**
 * Catalogo de telas do sistema, com o codigo de cada uma.
 *
 * Mora aqui, e nao dentro da Sidebar, porque duas partes precisam da mesma
 * lista: o menu lateral e o campo de atalho da barra superior. Com a lista
 * em dois lugares os codigos acabariam divergindo -- o campo mandaria para
 * uma tela e o menu mostraria outra.
 *
 * Os cronicos (badge) dependem do contexto, entao o catalogo e montado por
 * uma funcao que recebe os dados. Quem nao precisa de cronico chama sem
 * argumento: as contagens sao todas guardadas com `|| []`.
 *
 * ORDEM DOS GRUPOS (revisao de 13/12/2026)
 * Antes eram nove grupos, todos fechados, e o item mais usado do dia (Ordens
 * de Servico) ficava no quinto. A ordem agora segue a frequencia de uso, nao
 * a estrutura da empresa: o que se abre todo dia vem primeiro, o que se abre
 * uma vez por mes (governanca) vem depois, e ajuda e portais ficam no fim.
 *
 * O que NAO mudou: todo `id` e todo `code`. Sao eles que o atalho numerico
 * (lib/navigationCodes.ts), o acesso rapido do painel e as telas usam. Mudar
 * um id aqui quebraria os tres.
 */
import React from 'react';
import { normalizarPapel, podeLerResultadosDeExame } from '@/lib/acessoPorPapel';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  Award,
  BarChart3,
  BellRing,
  BookOpen,
  Briefcase,
  Building2,
  CheckSquare,
  DollarSign,
  FileSignature,
  FileSpreadsheet,
  FolderKanban,
  HardHat,
  HeartPulse,
  History,
  Layers,
  MessageSquare,
  Newspaper,
  Settings,
  ShieldCheck,
  Smartphone,
  Star,
  Stethoscope,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Vote,
  Warehouse,
  ClipboardCheck,
  Gauge,
} from 'lucide-react';

export interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  code?: string;
  /** Contagem ou etiqueta curta. Contagem aparece como pilula; texto so no title. */
  badge?: string;
  badgeColor?: string;
  highlight?: boolean;
  /**
   * Etiqueta tecnica (norma, formato). Vai para o `title` do botao e nao
   * ocupa a linha do menu: "NR-01/07/09" e "Tabela 24 / NRs" em toda linha
   * empurravam o nome da tela para "Engenhari...".
   */
  hint?: string;
  /** Agrupamento secundario dentro do grupo, para separar assunto (ex.: CIPA, EPI). */
  subgrupo?: string;
  /**
   * Restringe ESTE item dentro da secao (interseccao com os papeis da secao).
   * Existe para o App de campo: ele mora em AJUDA E PORTAIS, que a conta de
   * cliente enxerga, mas e o aplicativo do tecnico -- cliente nao entra.
   */
  roles?: string[];
}

export interface MenuSection {
  title: string;
  /** Uma linha explicando o grupo, mostrada como `title` do cabecalho. */
  hint?: string;
  roles: string[];
  /** Verdadeiro no grupo que a conta de cliente enxerga (portais). */
  paraClientes?: boolean;
  items: MenuItem[];
}

export type ProgramaEncontrado = MenuItem & { grupo: string };

interface DadosDeCronico {
  serviceOrders?: { status?: string; due_date?: string }[];
  proposals?: { status?: string }[];
  contracts?: unknown[];
  requests?: { status?: string }[];
  transactions?: unknown[];
  esocialEvents?: { status?: string }[];
  profiles?: unknown[];
  tenants?: unknown[];
  employees?: { next_aso_date?: string; periodic_exam_due_date?: string; status?: string }[];
  pgrActionPlan?: { status?: string }[];
}

/** Papeis da equipe da consultoria: todos, menos as contas de cliente. */
export const PAPEIS_DA_EQUIPE = [
  'ADMIN',
  'GESTOR',
  'COMERCIAL',
  'TÉCNICO',
  'FINANCEIRO',
  'SAUDE',
];

/**
 * GOVERNANCA (usuarios, assinantes SaaS, auditoria, notificacoes, site e
 * configuracoes) e so ADMIN e GESTOR. Antes COMERCIAL e FINANCEIRO tambem
 * viam a secao inteira -- inclusive Configuracoes, de onde se apagava a
 * organizacao. Decisao da Fase 0 (trava de papel): governanca e de quem
 * administra o sistema, nao de quem vende ou cobra.
 */
export const PAPEIS_DE_GOVERNANCA = ['ADMIN', 'GESTOR'];

const TODOS = [
  'ADMIN',
  'GESTOR',
  'COMERCIAL',
  'TÉCNICO',
  'FINANCEIRO',
  'SAUDE',
  'CLIENTE_ADMIN',
  'CLIENTE_USER',
];

/** Como a barra superior conta uma OS que ainda pede trabalho. */
function osEmAberto(serviceOrders: DadosDeCronico['serviceOrders'] = []) {
  return serviceOrders.filter(
    (o) => o?.status !== 'COMPLETED' && o?.status !== 'CANCELLED' && o?.status !== 'ACCEPTED'
  ).length;
}

function osVencidas(serviceOrders: DadosDeCronico['serviceOrders'] = []) {
  const hoje = new Date().toISOString().slice(0, 10);
  return serviceOrders.filter(
    (o) =>
      o?.status !== 'COMPLETED' &&
      o?.status !== 'CANCELLED' &&
      o?.status !== 'ACCEPTED' &&
      !!o?.due_date &&
      String(o.due_date).slice(0, 10) < hoje
  ).length;
}

export function montarCatalogo({
  serviceOrders,
  proposals,
  contracts,
  requests,
  transactions,
  esocialEvents,
  profiles,
  tenants,
  employees,
  pgrActionPlan,
}: DadosDeCronico = {}): MenuSection[] {
  const abertas = osEmAberto(serviceOrders);
  const vencidas = osVencidas(serviceOrders);
  const pendenciasAbertas = (requests || []).filter((r) => r?.status === 'OPEN').length;
  const esocialPendente = (esocialEvents || []).filter(
    (e) =>
      e?.status === 'DRAFT' ||
      e?.status === 'VALIDATED' ||
      e?.status === 'READY_TO_SEND' ||
      e?.status === 'REJECTED'
  ).length;
  const examesVencendo = (employees || []).filter((e) => {
    if (e?.status && e.status !== 'ACTIVE') return false;
    const data = e?.next_aso_date || e?.periodic_exam_due_date;
    if (!data) return false;
    const hoje = new Date().toISOString().slice(0, 10);
    const limite = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    return String(data).slice(0, 10) <= limite;
  }).length;
  const planosAbertos = (pgrActionPlan || []).filter(
    (p) =>
      p?.status !== 'CONCLUIDA' && p?.status !== 'EFICACIA_VERIFICADA' && p?.status !== 'DESCARTADA'
  ).length;

  return [
    /* ------------------------------------------------------------------ */
    {
      title: 'OPERAÇÃO',
      hint: 'O que se abre todo dia: o painel, as ordens de serviço e o que está pendente.',
      roles: ['ADMIN', 'GESTOR', 'COMERCIAL', 'FINANCEIRO', 'TÉCNICO', 'SAUDE'],
      items: [
        { id: 'dashboard-exec', label: 'Painel do dia', icon: Gauge, code: '010' },
        {
          id: 'service-orders',
          label: 'Ordens de serviço',
          icon: Briefcase,
          code: '050',
          badge: abertas ? `${abertas}` : vencidas ? `${vencidas}` : undefined,
          badgeColor: vencidas ? 'bg-rose-100 text-rose-700' : 'bg-superficie-3 text-tinta-2',
          hint: 'Serviços contratados, SLA e entregas',
        },
        {
          id: 'requests',
          label: 'Pendências e SLA',
          icon: CheckSquare,
          code: '510',
          badge: pendenciasAbertas ? `${pendenciasAbertas}` : undefined,
          badgeColor: 'bg-amber-100 text-amber-800',
        },
        { id: 'field-inspections', label: 'Inspeções de campo', icon: ClipboardCheck, code: '230', hint: 'NR-31 · checklist offline' },
        { id: 'communications', label: 'Comunicação e cobrança', icon: MessageSquare, code: '520', hint: 'WhatsApp e e-mail' },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      title: 'ENGENHARIA SST',
      hint: 'PGR, PCMSO, trabalhadores, documentos e programas por norma.',
      roles: ['ADMIN', 'GESTOR', 'TÉCNICO', 'SAUDE'],
      items: [
        {
          id: 'sst-engineering',
          label: 'Engenharia SST e trabalhadores',
          icon: HardHat,
          code: '100',
          hint: 'PGR, GHE, ASO, fichas e treinamentos',
        },
        {
          id: 'exams-applied',
          label: 'Exames aplicados',
          icon: HeartPulse,
          code: '160',
          hint: 'Exames realizados e resultados',
          // Dado de saude: a tela mostra o resultado clinico, que a RLS so
          // entrega a ADMIN e SAUDE (colecao examResults). GESTOR e TECNICO
          // veem a Engenharia, mas nao esta tela.
          roles: ['ADMIN', 'SAUDE'],
        },
        {
          id: 'pgr-management',
          label: 'Gestão do PGR',
          icon: ClipboardCheck,
          code: '175',
          hint: 'NR-01, item 1.5',
          // Sem roles proprios, como os catalogos (070/075): e registro de
          // gestao do programa (levantamento, inspecoes, consulta, guarda),
          // nao resultado clinico. Quem entra na secao Engenharia SST entra
          // aqui.
        },
        {
          id: 'occupational-risks-catalog',
          label: 'Catálogo de riscos',
          icon: AlertTriangle,
          code: '070',
          hint: 'Tabela 24 e NRs',
        },
        {
          id: 'exam-catalog',
          label: 'Catálogo de exames',
          icon: Stethoscope,
          code: '075',
          hint: 'Tabela 27 e NR-07',
          // Sem roles proprios, como o catalogo de riscos (070): e
          // configuracao tecnica (periodicidade e tipos), nao resultado
          // clinico. Quem entra na secao Engenharia SST entra aqui.
        },
        {
          id: 'environment-types',
          label: 'Tipos de ambiente físico',
          icon: Warehouse,
          code: '095',
          hint: 'Cadastro de setor',
        },
        { id: 'documents', label: 'Documentos e laudos', icon: FolderKanban, code: '080' },
        {
          id: 'epi-management',
          label: 'EPI e biometria',
          icon: ShieldCheck,
          code: '200',
          hint: 'NR-06',
        },
        { id: 'cipa-management', label: 'CIPA e eleições', icon: Vote, code: '210', hint: 'NR-05, NR-31 e NR-22' },
        { id: 'service-templates', label: 'Catálogo de serviços e NRs', icon: Layers, code: '090' },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      title: 'eSOCIAL E SINISTRALIDADE',
      hint: 'Eventos S-2210 a S-2240, afastamentos e acidentes.',
      roles: ['ADMIN', 'GESTOR', 'TÉCNICO', 'SAUDE'],
      items: [
        {
          id: 'esocial',
          label: 'Eventos eSocial',
          icon: ShieldCheck,
          code: '320',
          badge: esocialPendente ? `${esocialPendente}` : undefined,
          badgeColor: 'bg-teal-100 text-teal-800',
          hint: 'S-2210, S-2220, S-2230 e S-2240',
        },
        {
          id: 'cat-absences',
          label: 'CAT e afastamentos',
          icon: AlertOctagon,
          code: '300',
          hint: 'S-2210 e S-2230',
        },
        { id: 'accidents-incidents', label: 'Acidentes e incidentes', icon: AlertTriangle, code: '310', hint: 'NBR 14280' },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      title: 'COMERCIAL E FINANCEIRO',
      hint: 'Da prospecção ao recebimento.',
      roles: ['ADMIN', 'GESTOR', 'COMERCIAL', 'FINANCEIRO'],
      items: [
        { id: 'crm-clients', label: 'Clientes e unidades', icon: Users, code: '400' },
        { id: 'crm-leads', label: 'Leads e oportunidades', icon: Target, code: '410' },
        { id: 'proposals', label: 'Propostas', icon: FileSpreadsheet, code: '420' },
        {
          id: 'contracts',
          label: 'Contratos e assinaturas',
          icon: FileSignature,
          code: '430',
          badge: (contracts || []).length ? `${(contracts || []).length}` : undefined,
        },
        {
          id: 'financial',
          label: 'Financeiro e fluxo de caixa',
          icon: DollarSign,
          code: '450',
          badge: Array.isArray(transactions) ? `${transactions.length}` : undefined,
          badgeColor: 'bg-marca-suave text-marca-escura',
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      title: 'ANÁLISES',
      hint: 'Visões por área e relatórios. O dia a dia fica em Operação.',
      roles: ['ADMIN', 'GESTOR', 'COMERCIAL', 'FINANCEIRO', 'TÉCNICO'],
      items: [
        { id: 'dashboard-oper', label: 'Visão operacional', icon: Activity, code: '020', badge: abertas ? `${abertas}` : undefined },
        {
          id: 'dashboard-comm',
          label: 'Visão comercial',
          icon: TrendingUp,
          code: '030',
          badge: (proposals || []).filter((p) => p?.status === 'SENT').length
            ? `${(proposals || []).filter((p) => p?.status === 'SENT').length}`
            : undefined,
        },
        { id: 'dashboard-qual', label: 'Visão de qualidade', icon: Award, code: '040' },
        { id: 'reports', label: 'Relatórios e BI', icon: BarChart3, code: '500', hint: 'Excel e PDF' },
        { id: 'evaluations', label: 'Avaliações e pós-venda', icon: Star },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      title: 'GOVERNANÇA',
      hint: 'Acesso, auditoria, automações e conteúdo. Uso mensal.',
      roles: PAPEIS_DE_GOVERNANCA,
      items: [
        { id: 'users-management', label: 'Usuários e perfis', icon: UserCheck, code: '600', badge: profiles ? `${profiles.length}` : undefined, badgeColor: 'bg-teal-100 text-teal-800' },
        {
          id: 'saas-management',
          label: 'Assinantes SaaS',
          icon: Building2,
          code: '610',
          badge: tenants ? `${tenants.length}` : undefined,
          badgeColor: 'bg-teal-100 text-teal-800',
        },
        { id: 'audit-logs', label: 'Auditoria do sistema', icon: History, code: '620' },
        { id: 'digital-certificates', label: 'Certificados digitais', icon: ShieldCheck, code: '630', roles: ['ADMIN'], hint: 'Cofre A1' },
        { id: 'notifications', label: 'Notificações e webhooks', icon: BellRing, code: '530' },
        { id: 'site-content', label: 'Site e conteúdo', icon: Newspaper, code: '650', hint: 'Público' },
        { id: 'settings', label: 'Configurações da empresa', icon: Settings, code: '640' },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      title: 'AJUDA E PORTAIS',
      hint: 'Manuais, portal do cliente e aplicativo de campo.',
      roles: TODOS,
      paraClientes: true,
      items: [
        { id: 'help-center', label: 'Central de ajuda', icon: BookOpen, code: '720', hint: 'Prints e vídeos' },
        { id: 'client-portal', label: 'Portal do cliente', icon: UserCheck, code: '700', hint: 'Visão externa' },
        {
          id: 'technician-field',
          label: 'App de campo (PWA)',
          icon: Smartphone,
          code: '710',
          hint: 'Offline',
          // App do tecnico: fora do menu da conta de cliente, embora a secao
          // AJUDA E PORTAIS seja visivel para ela (portal e ajuda).
          roles: PAPEIS_DA_EQUIPE,
        },
      ],
    },
  ].map((secao) => ({
    ...secao,
    items: secao.items.map((item) => ({
      ...item,
      // O que era etiqueta fixa ("NR-06", "Tabela 24 / NRs") virou dica: o
      // menu ficava com uma segunda linha de texto tecnico em 13 dos 33 itens.
      hint: item.hint,
    })),
  }));
}

/** O item aparece para este papel? Secao E item precisam admitir o papel. */
export function itemVisivelParaPapel(secao: MenuSection, item: MenuItem, papel: string): boolean {
  const p = normalizarPapel(papel);
  if (!p || !secao.roles.includes(p)) return false;
  return !item.roles || item.roles.includes(p);
}

/**
 * Hierarquia de papeis, do mais amplo ao mais restrito. Espelho do
 * NIVEL_DO_PAPEL do contexto (switchRole): serve para saber se o papel em
 * uso e uma descida legitima do papel real da conta ou um resto de cache
 * mais amplo que ela.
 */
const NIVEL_DO_PAPEL: Record<string, number> = {
  ADMIN: 6,
  GESTOR: 5,
  COMERCIAL: 4,
  FINANCEIRO: 4,
  'TÉCNICO': 3,
  SAUDE: 3,
  CLIENTE_ADMIN: 2,
  CLIENTE_USER: 1,
};

/**
 * Papel que vale para decidir tela: o papel REAL da conta (prevsafe_members,
 * exposto pelo contexto como papelDaConta) e o teto; o papel em uso
 * (currentRole) so vale quando e o proprio papel da conta ou uma descida
 * dele (switchRole/impersonacao de ADMIN).
 *
 * Sem isto a trava furava na janela entre o login e a leitura do vinculo:
 * currentRole nasce do perfil em cache (ou TECNICO, quando nao ha cache) e
 * uma conta de cliente num aparelho novo era "tecnico" ate o vinculo
 * chegar. Papel da conta ainda nao lido (null) devolve null: nenhuma tela
 * restrita abre, so as livres (ajuda e portal).
 */
export function papelEfetivoParaTelas(
  papelEmUso: string | null | undefined,
  papelDaConta: string | null | undefined
): string | null {
  const conta = normalizarPapel(papelDaConta);
  if (!conta || !(conta in NIVEL_DO_PAPEL)) return null;

  const emUso = normalizarPapel(papelEmUso);
  if (!emUso || emUso === conta) return conta;
  if (!(emUso in NIVEL_DO_PAPEL)) return conta;
  // SAUDE e lateral: so assume quem ja le resultado de exame (SAUDE/ADMIN).
  if (emUso === 'SAUDE' && !podeLerResultadosDeExame(conta)) return conta;
  // Em uso mais amplo que a conta: resto de cache ou perfil trocado. Vale a conta.
  if (NIVEL_DO_PAPEL[emUso] > NIVEL_DO_PAPEL[conta]) return conta;
  return emUso;
}

/** Papeis que a conta pode assumir na troca de perfil (so desce). */
export function podeAssumirPapel(
  papelDesejado: string,
  papelDaConta: string | null | undefined
): boolean {
  const conta = normalizarPapel(papelDaConta);
  const desejado = normalizarPapel(papelDesejado);
  if (!conta || !(desejado in NIVEL_DO_PAPEL)) return false;
  if (desejado === 'SAUDE' && !podeLerResultadosDeExame(conta)) return false;
  return NIVEL_DO_PAPEL[desejado] <= (NIVEL_DO_PAPEL[conta] ?? 0);
}

/** Telas que abrem sem papel confirmado: ajuda e o portal (filtrado pela RLS). */
const TELAS_LIVRES = new Set(['login', 'help-center', 'client-portal']);

/** Aliases antigos do roteador (app/sistema/page.tsx) e a tela canonica de cada um. */
const ALIASES_DE_TELA: Record<string, string> = {
  'risks-catalog': 'occupational-risks-catalog',
  epi: 'epi-management',
  cat: 'cat-absences',
  absences: 'cat-absences',
  accidents: 'accidents-incidents',
  inspecoes: 'field-inspections',
};

/**
 * Telas fora do catalogo do menu, com os papeis que as alcancam. Tela fora
 * do catalogo E fora daqui nao abre para ninguem (falha fechada): tela nova
 * precisa entrar no catalogo ou nesta lista, declarando quem entra.
 */
const TELAS_FORA_DO_CATALOGO: Record<string, string[]> = {
  // Antigo painel executivo, alcancado pelo Painel do dia: mesma audiencia
  // da secao ANALISES.
  'dashboard-analise': ['ADMIN', 'GESTOR', 'COMERCIAL', 'FINANCEIRO', 'TÉCNICO'],
  // Modais da casca, nao telas: IA, guia de fluxo e nova OS sao da equipe
  // (a rota /api/gemini tambem exige papel de equipe no servidor).
  'ai-copilot': PAPEIS_DA_EQUIPE,
  'fast-track': PAPEIS_DA_EQUIPE,
  'quick-new-os': PAPEIS_DA_EQUIPE,
};

/**
 * A trava de papel das telas, num lugar so: menu, campo de codigo, salto
 * numerico, paleta Ctrl+K e o roteador perguntam aqui, com o papel efetivo
 * (papelEfetivoParaTelas). Quem decide o dado continua sendo a RLS; isto
 * impede a tela de abrir -- inclusive Configuracoes, Usuarios, Auditoria e
 * Assinantes SaaS para conta de cliente, comercial e financeiro.
 */
export function podeAcessarTela(viewId: string, papelEfetivo: string | null | undefined): boolean {
  const id = ALIASES_DE_TELA[viewId] || viewId;
  if (TELAS_LIVRES.has(id)) return true;

  const papel = normalizarPapel(papelEfetivo);
  if (!papel) return false;

  const foraDoCatalogo = TELAS_FORA_DO_CATALOGO[id];
  if (foraDoCatalogo) return foraDoCatalogo.includes(papel);

  for (const secao of montarCatalogo()) {
    const item = secao.items.find((i) => i.id === id);
    if (item) return itemVisivelParaPapel(secao, item, papel);
  }
  return false;
}

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * Busca por codigo ou por nome, na ordem em que a pessoa espera: o codigo
 * exato primeiro (digitou 010 e quer a 010), depois os codigos que comecam
 * com o que ela digitou, depois o nome e o grupo. Sem acento e sem caixa.
 */
export function buscarProgramas(termo: string, papel: string): ProgramaEncontrado[] {
  const todos = montarCatalogo().flatMap((s) =>
    s.items
      .filter((item) => itemVisivelParaPapel(s, item, papel))
      .map((item) => ({ ...item, grupo: s.title }))
  );

  const t = normalizar(termo);
  if (!t) return todos;

  const exato = todos.filter((p) => p.code === t);
  const resto = todos.filter(
    (p) =>
      p.code !== t &&
      (p.code?.startsWith(t) || normalizar(`${p.label} ${p.grupo} ${p.hint || ''}`).includes(t))
  );
  return [...exato, ...resto];
}

/**
 * Resolve uma lista de telas pelos seus ids, na ordem pedida, filtrando as
 * que o papel nao alcanca.
 *
 * Serve ao acesso rapido do painel: o rotulo, o icone e o codigo vem do
 * mesmo catalogo do menu, entao um atalho nunca mostra um nome ou um codigo
 * diferente do que o menu mostra para a mesma tela.
 */
export function programasPorId(ids: string[], papel: string): ProgramaEncontrado[] {
  const porId = new Map(
    montarCatalogo().flatMap((s) =>
      s.items
        .filter((item) => itemVisivelParaPapel(s, item, papel))
        .map((item) => [item.id, { ...item, grupo: s.title }] as const)
    )
  );
  return ids.map((id) => porId.get(id)).filter((p): p is ProgramaEncontrado => !!p);
}

/** Titulo do grupo a que uma tela pertence. Usado no "voce esta em". */
export function grupoDaTela(viewId: string): string | null {
  const secao = montarCatalogo().find((s) => s.items.some((i) => i.id === viewId));
  return secao?.title ?? null;
}
