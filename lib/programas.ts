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
  History,
  Layers,
  MessageSquare,
  Newspaper,
  Settings,
  ShieldCheck,
  Smartphone,
  Star,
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
          id: 'occupational-risks-catalog',
          label: 'Catálogo de riscos',
          icon: AlertTriangle,
          code: '070',
          hint: 'Tabela 24 e NRs',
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
      roles: ['ADMIN', 'GESTOR', 'COMERCIAL', 'FINANCEIRO'],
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
        { id: 'technician-field', label: 'App de campo (PWA)', icon: Smartphone, code: '710', hint: 'Offline' },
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
  const todos = montarCatalogo()
    .filter((s) => s.roles.includes(papel))
    .flatMap((s) => s.items.map((item) => ({ ...item, grupo: s.title })));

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
    montarCatalogo()
      .filter((s) => s.roles.includes(papel))
      .flatMap((s) => s.items.map((item) => [item.id, { ...item, grupo: s.title }] as const))
  );
  return ids.map((id) => porId.get(id)).filter((p): p is ProgramaEncontrado => !!p);
}

/** Titulo do grupo a que uma tela pertence. Usado no "voce esta em". */
export function grupoDaTela(viewId: string): string | null {
  const secao = montarCatalogo().find((s) => s.items.some((i) => i.id === viewId));
  return secao?.title ?? null;
}
