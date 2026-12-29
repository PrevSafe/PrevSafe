'use client';
import { estadoDaOrdemDeServico, prioridadeEmTexto } from '@/components/ui/estados';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { papelEfetivoParaTelas, podeAcessarTela } from '@/lib/programas';
import { PriorityLevel, ServiceOrder } from '@/types';
import confetti from 'canvas-confetti';
import {
  Search,
  Plus,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  Shield,
  FileText,
  Users,
  CheckSquare,
  Sparkles,
  BarChart3,
  HardHat,
  ShieldCheck,
  AlertTriangle,
  PlayCircle,
  GraduationCap,
  Settings,
  FolderKanban,
  FileSignature,
  DollarSign,
  Smartphone,
  Vote,
  History,
  X,
  ArrowRight,
  Command,
  CornerDownLeft,
  Keyboard,
  UserCheck,
  Target
} from 'lucide-react';

interface GlobalCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: string) => void;
  onOpenNewOS: () => void;
  onOpenCopilot: () => void;
  onOpenFastTrack: () => void;
}

interface CommandItem {
  id: string;
  /** Tela (ou modal da casca) que o item abre: a paleta filtra pelo papel. */
  viewId: string;
  title: string;
  subtitle?: string;
  category: 'ACTIONS' | 'MODULES' | 'SERVICE_ORDERS' | 'CLIENTS';
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  shortcut?: string;
  action: () => void;
}

export const GlobalCommandPalette: React.FC<GlobalCommandPaletteProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onOpenNewOS,
  onOpenCopilot,
  onOpenFastTrack
}) => {
  const { serviceOrders = [], clients = [], currentRole, papelDaConta } = usePrevSafe();
  // Mesma trava do menu/roteador (lib/programas.ts): item de tela fora do
  // alcance do papel efetivo nao aparece na paleta. Antes a lista era fixa e
  // qualquer autenticado abria Configuracoes/Usuarios/Auditoria por aqui.
  const papelEfetivo = papelEfetivoParaTelas(currentRole, papelDaConta);
  const visivelParaPapel = useCallback(
    (item: CommandItem) => podeAcessarTela(item.viewId, papelEfetivo),
    [papelEfetivo]
  );
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Catalog of system navigation modules
  // A lista nasce tipada e so depois filtra: encadear .filter() direto no
  // literal perde a tipagem contextual e category vira string, que nao e
  // atribuivel a uniao de CommandItem (erro de tipo do build).
  const moduleItems: CommandItem[] = useMemo(() => {
    const itens: CommandItem[] = [
    {
      id: 'mod-dashboard-exec',
      viewId: 'dashboard-exec',
      title: 'Painel Executivo',
      subtitle: 'Indicadores gerais, faturamento e visão macro',
      category: 'MODULES',
      icon: BarChart3,
      badge: 'Dashboard',
      action: () => { onNavigate('dashboard-exec'); onClose(); }
    },
    {
      id: 'mod-dashboard-oper',
      viewId: 'dashboard-oper',
      title: 'Painel Operacional & SLA',
      subtitle: 'Monitoramento de prazos, gargalos e capacidade técnica',
      category: 'MODULES',
      icon: Clock,
      badge: 'Operação',
      action: () => { onNavigate('dashboard-oper'); onClose(); }
    },
    {
      id: 'mod-employees',
      viewId: 'sst-engineering',
      title: 'Cadastro de Funcionários & Trabalhadores',
      subtitle: 'Trabalhadores, matrículas eSocial, fichas de EPI e ASO',
      category: 'MODULES',
      icon: Users,
      badge: 'NR-01 / RH',
      shortcut: '100',
      action: () => { onNavigate('sst-engineering'); onClose(); }
    },
    {
      id: 'mod-service-orders',
      viewId: 'service-orders',
      title: 'Ordens de Serviço (OS)',
      subtitle: 'Controle de estágios, tarefas de campo e entregas',
      category: 'MODULES',
      icon: Briefcase,
      badge: 'Principal',
      shortcut: '050',
      action: () => { onNavigate('service-orders'); onClose(); }
    },
    {
      id: 'mod-occupational-risks',
      viewId: 'occupational-risks-catalog',
      title: 'Catálogo de Riscos Ocupacionais',
      subtitle: 'Banco de riscos Físicos, Químicos, Biológicos, Ergonômicos e Acidentes',
      category: 'MODULES',
      icon: AlertTriangle,
      badge: 'SST / NRs',
      action: () => { onNavigate('occupational-risks-catalog'); onClose(); }
    },
    {
      id: 'mod-sst-engineering',
      viewId: 'sst-engineering',
      title: 'Engenharia SST Unificada',
      subtitle: 'PGR, PCMSO, LTCAT, Hierarquia e GHEs',
      category: 'MODULES',
      icon: HardHat,
      badge: 'Engenharia',
      action: () => { onNavigate('sst-engineering'); onClose(); }
    },
    {
      id: 'mod-cipa',
      viewId: 'cipa-management',
      title: 'Gestão de CIPA (NR-05)',
      subtitle: 'Dimensionamento legal, cronograma eleitoral e votação',
      category: 'MODULES',
      icon: Vote,
      badge: 'NR-05',
      action: () => { onNavigate('cipa-management'); onClose(); }
    },
    {
      id: 'mod-epi',
      viewId: 'epi-management',
      title: 'Gestão de EPIs & CA (NR-06)',
      subtitle: 'Controle de Certificados de Aprovação e fichas de entrega',
      category: 'MODULES',
      icon: ShieldCheck,
      badge: 'NR-06',
      action: () => { onNavigate('epi-management'); onClose(); }
    },
    {
      id: 'mod-cat',
      viewId: 'cat-absences',
      title: 'CAT & Afastamentos',
      subtitle: 'Comunicações de acidentes e controle de atestados médicos',
      category: 'MODULES',
      icon: Shield,
      badge: 'Previdenciário',
      action: () => { onNavigate('cat-absences'); onClose(); }
    },
    {
      id: 'mod-accidents',
      viewId: 'accidents-incidents',
      title: 'Acidentes e Quase Acidentes',
      subtitle: 'Investigação com Diagrama de Ishikawa e Pirâmide de Bird',
      category: 'MODULES',
      icon: AlertTriangle,
      badge: 'Investigação',
      action: () => { onNavigate('accidents-incidents'); onClose(); }
    },
    {
      id: 'mod-esocial',
      viewId: 'esocial',
      title: 'Eventos eSocial SST',
      subtitle: 'S-2210 (CAT), S-2220 (ASO) e S-2240 (Condições Ambientais)',
      category: 'MODULES',
      icon: ShieldCheck,
      badge: 'Governo',
      action: () => { onNavigate('esocial'); onClose(); }
    },
    {
      id: 'mod-crm-clients',
      viewId: 'crm-clients',
      title: 'Clientes & CRM',
      subtitle: 'Cadastro de empresas contratantes, CNAE, grau de risco e unidades',
      category: 'MODULES',
      icon: Building2,
      badge: 'Comercial',
      action: () => { onNavigate('crm-clients'); onClose(); }
    },
    {
      id: 'mod-proposals',
      viewId: 'proposals',
      title: 'Propostas Comerciais',
      subtitle: 'Elaboração, precificação e envio com aceite digital',
      category: 'MODULES',
      icon: FileText,
      badge: 'Vendas',
      action: () => { onNavigate('proposals'); onClose(); }
    },
    {
      id: 'mod-contracts',
      viewId: 'contracts',
      title: 'Gestão de Contratos',
      subtitle: 'Contratos vigentes, faturamento e serviços acordados',
      category: 'MODULES',
      icon: FileSignature,
      badge: 'Contratos',
      action: () => { onNavigate('contracts'); onClose(); }
    },
    {
      id: 'mod-financial',
      viewId: 'financial',
      title: 'Módulo Financeiro',
      subtitle: 'Contas a receber, fluxo de caixa e DRE operacional',
      category: 'MODULES',
      icon: DollarSign,
      badge: 'Finanças',
      action: () => { onNavigate('financial'); onClose(); }
    },
    {
      id: 'mod-reports',
      viewId: 'reports',
      title: 'Central de Relatórios & Laudos',
      subtitle: 'Geração e exportação em PDF de PGR, PCMSO e OS',
      category: 'MODULES',
      icon: FolderKanban,
      badge: 'Documentos',
      action: () => { onNavigate('reports'); onClose(); }
    },
    {
      id: 'mod-technician-field',
      viewId: 'technician-field',
      title: 'PWA Técnico de Campo',
      subtitle: 'Checklists offline, coleta de fotos e assinaturas no local',
      category: 'MODULES',
      icon: Smartphone,
      badge: 'Mobile PWA',
      action: () => { onNavigate('technician-field'); onClose(); }
    },
    {
      id: 'mod-help-center',
      viewId: 'help-center',
      title: 'Central de Ajuda & Tutoriais',
      subtitle: 'Manuais passo a passo com prints, vídeos e infográficos',
      category: 'MODULES',
      icon: GraduationCap,
      badge: 'Treinamento',
      action: () => { onNavigate('help-center'); onClose(); }
    },
    {
      id: 'mod-settings',
      viewId: 'settings',
      title: 'Configurações da Empresa',
      subtitle: 'Dados da empresa, responsabilidade técnica dos laudos e banco de dados',
      category: 'MODULES',
      icon: Settings,
      badge: 'Admin',
      action: () => { onNavigate('settings'); onClose(); }
    },
    {
      id: 'mod-users-management',
      viewId: 'users-management',
      title: 'Central de Usuários & Perfis',
      subtitle: 'Controle de acessos, papéis RBAC e segurança',
      category: 'MODULES',
      icon: UserCheck,
      badge: 'Admin / RBAC',
      shortcut: '600',
      action: () => { onNavigate('users-management'); onClose(); }
    },
    {
      id: 'mod-audit',
      viewId: 'audit-logs',
      title: 'Auditoria & Logs',
      subtitle: 'Trilha de auditoria imutável e acessos de usuários',
      category: 'MODULES',
      icon: History,
      badge: 'Segurança',
      action: () => { onNavigate('audit-logs'); onClose(); }
    }
    ];
    return itens.filter(visivelParaPapel);
  }, [onNavigate, onClose, visivelParaPapel]);

  // Quick Action items (mesma tipagem da lista de modulos, acima)
  const actionItems: CommandItem[] = useMemo(() => {
    const itens: CommandItem[] = [
    {
      id: 'act-new-os',
      viewId: 'quick-new-os',
      title: 'Nova Ordem de Serviço (OS)',
      subtitle: 'Cadastrar e iniciar imediatamente uma nova OS técnica de SST',
      category: 'ACTIONS',
      icon: Plus,
      badge: 'Atalho Direto',
      shortcut: 'Ctrl+N',
      action: () => {
        onClose();
        onOpenNewOS();
      }
    },
    {
      id: 'act-copilot',
      viewId: 'ai-copilot',
      title: 'Abrir IA Copilot SST',
      subtitle: 'Consultar agente de IA sobre NRs, agentes químicos e enquadramentos',
      category: 'ACTIONS',
      icon: Sparkles,
      badge: 'Inteligência Artificial',
      action: () => {
        onClose();
        onOpenCopilot();
      }
    },
    {
      id: 'act-fast-track',
      viewId: 'fast-track',
      title: 'Simular Fluxo Master SST',
      subtitle: 'Demonstração automatizada do ciclo Lead → Proposta → OS → Conclusão',
      category: 'ACTIONS',
      icon: PlayCircle,
      badge: 'Simulação',
      action: () => {
        onClose();
        onOpenFastTrack();
      }
    },
    {
      id: 'act-help',
      viewId: 'help-center',
      title: 'Abrir Central de Ajuda & Tutoriais',
      subtitle: 'Ver passo a passo detalhado de todas as operações administrativas',
      category: 'ACTIONS',
      icon: GraduationCap,
      badge: 'Tutoriais',
      action: () => {
        onClose();
        onNavigate('help-center');
      }
    }
    ];
    return itens.filter(visivelParaPapel);
  }, [onClose, onOpenNewOS, onOpenCopilot, onOpenFastTrack, onNavigate, visivelParaPapel]);

  // Filtered Service Orders items
  const osItems: CommandItem[] = useMemo(() => {
    return serviceOrders.slice(0, 10).map((os: ServiceOrder) => {
      const client = clients.find(c => c.id === os.client_id);
      return {
        id: `os-${os.id}`,
        viewId: 'service-orders',
        title: `${os.os_number || 'OS'}: ${os.title}`,
        subtitle: `Cliente: ${client?.trade_name || client?.legal_name || 'Empresa'} • ${estadoDaOrdemDeServico(os).rotulo} • Prioridade ${prioridadeEmTexto(os.priority).rotulo.toLowerCase()}`,
        category: 'SERVICE_ORDERS' as const,
        icon: Briefcase,
        badge: os.priority,
        action: () => {
          onNavigate('service-orders');
          onClose();
        }
      };
    }).filter(visivelParaPapel);
  }, [serviceOrders, clients, onNavigate, onClose, visivelParaPapel]);

  // Filtered Clients items
  const clientItems: CommandItem[] = useMemo(() => {
    return clients.slice(0, 8).map(client => ({
      id: `client-${client.id}`,
      viewId: 'crm-clients',
      title: client.trade_name || client.legal_name,
      subtitle: `CNPJ: ${client.document_number || 'Não informado'} • Grau de Risco: ${client.risk_degree || 'não classificado'} • ${client.cnae_description || 'atividade não informada'}`,
      category: 'CLIENTS' as const,
      icon: Building2,
      badge: 'Empresa',
      action: () => {
        onNavigate('crm-clients');
        onClose();
      }
    })).filter(visivelParaPapel);
  }, [clients, onNavigate, onClose, visivelParaPapel]);

  // Combined and filtered search results
  const filteredItems = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) {
      // Default view: Actions first, followed by key Modules, recent OS, and Clients
      return [...actionItems, ...moduleItems.slice(0, 8), ...osItems.slice(0, 4)];
    }

    const matches = (text?: string) => text ? text.toLowerCase().includes(q) : false;

    const matchedActions = actionItems.filter(
      item => matches(item.title) || matches(item.subtitle) || matches(item.shortcut)
    );

    const matchedModules = moduleItems.filter(
      item => matches(item.title) || matches(item.subtitle) || matches(item.badge) || matches(item.shortcut)
    );

    const matchedOS = osItems.filter(
      item => matches(item.title) || matches(item.subtitle)
    );

    const matchedClients = clientItems.filter(
      item => matches(item.title) || matches(item.subtitle)
    );

    return [...matchedActions, ...matchedModules, ...matchedOS, ...matchedClients];
  }, [query, actionItems, moduleItems, osItems, clientItems]);

  // Clamp selection index when query changes
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Handle keyboard navigation inside the command palette
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  // Ensure active item is visible in scroll container
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector('[data-selected="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-fundo backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-2xl bg-superficie border border-borda rounded-2xl shadow-sm overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-150"
        onClick={e => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Bar Input */}
        <div className="flex items-center px-4 py-3.5 border-b border-borda bg-superficie gap-3">
          <Search className="w-5 h-5 text-marca-escura flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar telas, ordens de serviço, clientes ou ações rápidas..."
            className="w-full bg-transparent text-sm sm:text-base text-tinta placeholder-tinta-3 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-tinta-2 hover:text-tinta rounded-lg hover:bg-superficie-2 transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="hidden sm:flex items-center gap-1.5 flex-shrink-0">
            <span className="text-[11px] uppercase font-mono px-2 py-0.5 rounded bg-superficie-2 border border-borda text-tinta-2">
              Esc
            </span>
            <span className="text-xs text-tinta-2">fechar</span>
          </div>
        </div>

        {/* Results List */}
        <div 
          ref={listRef}
          className="flex-1 overflow-y-auto p-2 divide-y divide-borda"
        >
          {filteredItems.length === 0 ? (
            <div className="py-12 px-6 text-center text-tinta-2">
              <Search className="w-8 h-8 mx-auto mb-3 text-tinta-2" />
              <p className="text-sm font-medium text-tinta">Nenhum resultado encontrado para &quot;{query}&quot;</p>
              <p className="text-xs text-tinta-2 mt-1">Tente buscar por &quot;OS&quot;, &quot;PGR&quot;, &quot;CIPA&quot;, &quot;EPI&quot;, ou pressione <span className="font-mono text-marca-escura">Ctrl+N</span> para criar uma OS.</p>
            </div>
          ) : (
            <div className="space-y-1">
              {filteredItems.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                const IconComponent = item.icon;
                return (
                  <button
                    key={item.id}
                    data-selected={isSelected}
                    onClick={() => item.action()}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${
                      isSelected 
                        ? 'bg-marca-suave border border-marca-borda text-tinta' 
                        : 'text-tinta hover:bg-superficie-2 hover:text-tinta border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        item.category === 'ACTIONS'
                          ? 'bg-marca-suave text-marca-escura'
                          : item.category === 'SERVICE_ORDERS'
                          ? 'bg-teal-500/20 text-teal-800'
                          : item.category === 'CLIENTS'
                          ? 'bg-amber-500/20 text-amber-800'
                          : 'bg-superficie-2 text-tinta'
                      }`}>
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold tracking-tight text-tinta truncate">
                            {item.title}
                          </span>
                          {item.badge && (
                            <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-superficie-2 text-tinta-2 border border-borda">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        {item.subtitle && (
                          <p className="text-xs text-tinta-2 truncate mt-0.5">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {item.shortcut && (
                        <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-marca-suave text-marca-escura border border-marca-borda">
                          {item.shortcut}
                        </span>
                      )}
                      {isSelected && (
                        <div className="flex items-center gap-1 text-[11px] text-marca-escura font-medium">
                          <span>Selecionar</span>
                          <CornerDownLeft className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer with Global Shortcut Guides */}
        <div className="px-4 py-2.5 bg-fundo border-t border-borda text-[11px] text-tinta-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-superficie-2 border border-borda font-mono text-[11px] text-tinta">↑</kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-superficie-2 border border-borda font-mono text-[11px] text-tinta">↓</kbd>
              <span>Navegar</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-superficie-2 border border-borda font-mono text-[11px] text-tinta">↵</kbd>
              <span>Abrir</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-superficie-2 border border-borda font-mono text-[11px] text-tinta">Esc</kbd>
              <span>Fechar</span>
            </span>
          </div>

          <div className="flex items-center gap-2 text-marca-escura">
            <kbd className="px-1.5 py-0.5 rounded bg-marca-suave border border-marca-borda font-mono text-[11px] text-marca-escura">
              Ctrl+N
            </kbd>
            <span>Nova OS Direta</span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface QuickNewOSModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (view: string) => void;
}

export const QuickNewOSModal: React.FC<QuickNewOSModalProps> = ({
  isOpen,
  onClose,
  onNavigate
}) => {
  const { clients = [], serviceTemplates = [], createServiceOrderManual } = usePrevSafe();

  const [clientId, setClientId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('HIGH');
  const [dueDate, setDueDate] = useState('');
  const [technicalResp, setTechnicalResp] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Pre-fill fields on modal open
  useEffect(() => {
    if (isOpen) {
      const defaultClient = clients[0]?.id || '';
      const defaultTemplate = serviceTemplates[0]?.id || '';
      setClientId(defaultClient);
      setTemplateId(defaultTemplate);
      setTitle('');
      setPriority('HIGH');
      // 20 days default SLA
      const d = new Date();
      d.setDate(d.getDate() + 20);
      setDueDate(d.toISOString().split('T')[0]);
      setTechnicalResp('');
      setNotes('');
      setErrorMsg('');
    }
  }, [isOpen, clients, serviceTemplates]);

  // When template changes, auto-suggest title
  const handleTemplateChange = (tmplId: string) => {
    setTemplateId(tmplId);
    const tmpl = serviceTemplates.find(t => t.id === tmplId);
    if (tmpl) {
      setTitle(`${tmpl.name} 2026`);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!clientId) {
      setErrorMsg('Por favor, selecione uma empresa contratante (cliente).');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Por favor, defina um título para a Ordem de Serviço.');
      return;
    }

    try {
      createServiceOrderManual({
        client_id: clientId,
        service_template_id: templateId || undefined,
        title: title.trim(),
        priority,
        due_date: dueDate || new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
        technical_responsible_name: technicalResp.trim() || undefined
      });

      // Joyful feedback
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 }
      });

      onClose();
      onNavigate('service-orders');
    } catch {
      setErrorMsg('Não foi possível criar a Ordem de Serviço. Verifique os dados inseridos.');
    }
  };

  // Keyboard support: Ctrl+Enter saves, Esc closes
  const handleModalKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-fundo backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-xl bg-superficie border border-borda rounded-2xl shadow-sm overflow-hidden flex flex-col animate-in zoom-in-95 duration-150"
        onClick={e => e.stopPropagation()}
        onKeyDown={handleModalKeyDown}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-borda bg-superficie">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-marca-suave text-marca-escura flex items-center justify-center border border-marca-borda">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-tinta tracking-tight">
                  Nova Ordem de Serviço (OS)
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-marca-suave text-marca-escura border border-marca-borda">
                  Ctrl + N
                </span>
              </div>
              <p className="text-xs text-tinta-2">Atalho rápido para abertura e alocação de equipe técnica</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-tinta-2 hover:text-tinta rounded-lg hover:bg-superficie-2 transition"
            title="Fechar (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl text-rose-800 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Cliente */}
          <div>
            <label className="block text-xs font-semibold text-tinta mb-1.5">
              Empresa Contratante / Cliente <span className="text-marca-escura">*</span>
            </label>
            <select
              value={clientId}
              onChange={e => setClientId(e.target.value)}
              className="w-full bg-superficie-2 border border-borda rounded-xl px-3.5 py-2.5 text-sm text-tinta focus:outline-none focus:border-marca-escura"
              required
              autoFocus
            >
              <option value="">Selecione um cliente contratante...</option>
              {clients.map(client => (
                <option key={client.id} value={client.id}>
                  {client.trade_name || client.legal_name} ({client.document_number || 'Sem CNPJ'})
                </option>
              ))}
            </select>
          </div>

          {/* Modelo de Serviço (Template) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-tinta mb-1.5">
                Modelo de Serviço SST
              </label>
              <select
                value={templateId}
                onChange={e => handleTemplateChange(e.target.value)}
                className="w-full bg-superficie-2 border border-borda rounded-xl px-3 py-2 text-sm text-tinta focus:outline-none focus:border-marca-escura"
              >
                <option value="">Serviço Personalizado (Sem template)</option>
                {serviceTemplates.map(tmpl => (
                  <option key={tmpl.id} value={tmpl.id}>
                    {tmpl.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-tinta mb-1.5">
                Prioridade da Execução
              </label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as PriorityLevel)}
                className="w-full bg-superficie-2 border border-borda rounded-xl px-3 py-2 text-sm text-tinta focus:outline-none focus:border-marca-escura"
              >
                <option value="LOW">Baixa</option>
                <option value="MEDIUM">Média</option>
                <option value="HIGH">Alta (Padrão)</option>
                <option value="URGENT">Urgente / Crítica</option>
              </select>
            </div>
          </div>

          {/* Título da OS */}
          <div>
            <label className="block text-xs font-semibold text-tinta mb-1.5">
              Título da Ordem de Serviço <span className="text-marca-escura">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ex: Elaboração do PGR 2026 e Inventário de Riscos"
              className="w-full bg-superficie-2 border border-borda rounded-xl px-3.5 py-2.5 text-sm text-tinta focus:outline-none focus:border-marca-escura"
              required
            />
          </div>

          {/* Prazo e Responsável */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-tinta mb-1.5">
                Prazo de Entrega (SLA) <span className="text-marca-escura">*</span>
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full bg-superficie-2 border border-borda rounded-xl px-3 py-2 text-sm text-tinta focus:outline-none focus:border-marca-escura"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-tinta mb-1.5">
                Responsável Técnico
              </label>
              <input
                type="text"
                value={technicalResp}
                onChange={e => setTechnicalResp(e.target.value)}
                placeholder="Ex: Eng. Eduardo Vasconcelos"
                className="w-full bg-superficie-2 border border-borda rounded-xl px-3 py-2 text-sm text-tinta focus:outline-none focus:border-marca-escura"
              />
            </div>
          </div>

          {/* Observações */}
          <div>
            <label className="block text-xs font-semibold text-tinta mb-1.5">
              Observações / Instruções de Campo
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Detalhes adicionais de alocação de equipamentos de medição, contato na planta, etc."
              rows={2}
              className="w-full bg-superficie-2 border border-borda rounded-xl p-3 text-sm text-tinta focus:outline-none focus:border-marca-escura resize-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-borda flex items-center justify-between gap-3">
            <div className="text-[11px] text-tinta-2 hidden sm:flex items-center gap-1.5">
              <span>Pressione</span>
              <kbd className="px-1.5 py-0.5 rounded bg-superficie-2 border border-borda font-mono text-[11px] text-tinta">Ctrl + Enter</kbd>
              <span>para salvar</span>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium text-tinta hover:text-tinta bg-superficie-2 hover:bg-superficie-3 border border-borda transition"
              >
                Cancelar (Esc)
              </button>

              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-marca-escura hover:opacity-90 border border-marca-escura flex items-center gap-2 shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                <span>Criar Ordem de Serviço</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ShortcutsHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsHelpModal: React.FC<ShortcutsHelpModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { keys: ['Ctrl', 'K'], desc: 'Busca Rápida & Paleta de Comandos Global' },
    { keys: ['Ctrl', 'N'], desc: 'Criar Nova Ordem de Serviço (OS)' },
    { keys: ['100'], desc: 'Atalho Numérico Direto: Cadastro de Funcionários' },
    { keys: ['050'], desc: 'Atalho Numérico Direto: Ordens de Serviço (OS)' },
    { keys: ['200'], desc: 'Atalho Numérico Direto: Gestão de EPIs (NR-06)' },
    { keys: ['Esc'], desc: 'Fechar modais, menus laterais e paletas' },
    { keys: ['Ctrl', 'Enter'], desc: 'Confirmar e salvar formulários de criação' },
    { keys: ['↑', '↓'], desc: 'Navegar pelos resultados da busca' },
    { keys: ['↵ Enter'], desc: 'Executar comando ou abrir módulo selecionado' },
    { keys: ['?'], desc: 'Abrir este guia de atalhos de produtividade' }
  ];

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-fundo backdrop-blur-md animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md bg-superficie border border-borda rounded-2xl shadow-sm p-6 space-y-4"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-borda">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-marca-suave text-marca-escura flex items-center justify-center">
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-tinta">Atalhos de Teclado Globais</h3>
              <p className="text-xs text-tinta-2">Produtividade para usuários administrativos</p>
            </div>
          </div>
          <button onClick={onClose} className="text-tinta-2 hover:text-tinta p-1 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {shortcuts.map((s, idx) => (
            <div key={idx} className="flex items-center justify-between py-1.5 px-2 rounded-lg bg-superficie-2 border border-borda">
              <span className="text-xs text-tinta">{s.desc}</span>
              <div className="flex items-center gap-1">
                {s.keys.map((k, kIdx) => (
                  <kbd key={kIdx} className="px-2 py-0.5 rounded bg-superficie border border-borda font-mono text-[11px] text-marca-escura font-semibold shadow-xs">
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 text-center text-xs text-tinta-2">
          Também compatível com <span className="font-mono text-tinta">⌘ (Command)</span> no macOS.
        </div>
      </div>
    </div>
  );
};
