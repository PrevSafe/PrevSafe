'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { montarCatalogo, itemVisivelParaPapel, papelEfetivoParaTelas } from '@/lib/programas';
import { empresaEmUsoDe } from '@/lib/empresaPrincipal';
import {
  Building2,
  ChevronDown,
  ChevronsLeft,
  X,
  Search,
  ArrowRight,
} from 'lucide-react';

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  isOpen?: boolean;
  setIsOpen?: (open: boolean) => void;
  isMobileOpen?: boolean;
  setIsMobileOpen?: (open: boolean) => void;
  /** Abre a paleta de busca (Ctrl+K), que e a busca unica do sistema. */
  onOpenCommandPalette?: () => void;
}

const CHAVE_GRUPOS = 'prevsafe-menu-grupos';

/**
 * Menu lateral.
 *
 * Duas decisoes mudaram em 13/12/2026, depois do diagnostico de interface:
 *
 * 1. A EMPRESA EM USO passou para o topo da coluna. Era o primeiro dado que o
 *    usuario precisava conferir e nao estava em lugar nenhum do menu: o botao
 *    que troca de empresa ficava na barra do topo, longe do que ele governa.
 *    Agora a troca e feita aqui, onde o menu inteiro passa a falar daquela
 *    empresa.
 *
 * 2. A BUSCA DO MENU saiu. Havia duas buscas concorrentes -- este campo e a
 *    paleta Ctrl+K da barra superior -- e nenhuma delas dizia por que existia
 *    a outra. Ficou a paleta, que busca no catalogo inteiro por nome e por
 *    codigo e ja existe em todas as telas. Este campo virou um botao que
 *    abre a mesma paleta.
 *
 * Os grupos abrem e fecham, e o estado sobrevive ao recarregar: quem trabalha
 * so em Engenharia SST abre o sistema com os outros cinco ja fechados, em vez
 * de reconstruir o menu a cada visita.
 */
export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  setActiveView,
  isOpen = false,
  setIsOpen,
  isMobileOpen = false,
  setIsMobileOpen,
  onOpenCommandPalette,
}) => {
  const {
    currentRole,
    papelDaConta,
    activeClientId,
    organization,
    clients = [],
    abrirLocalizarEmpresas,
    serviceOrders = [],
    proposals = [],
    contracts = [],
    requests = [],
    transactions = [],
    esocialEvents = [],
    profiles = [],
    tenants = [],
    employees = [],
    pgrActionPlan = [],
  } = usePrevSafe();

  const sidebarVisible = isOpen || isMobileOpen;
  const handleClose = useCallback(() => {
    if (setIsOpen) setIsOpen(false);
    if (setIsMobileOpen) setIsMobileOpen(false);
  }, [setIsOpen, setIsMobileOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && sidebarVisible) handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarVisible, handleClose]);

  // Papel efetivo: o real da conta como teto (lib/programas.ts). Antes do
  // vinculo carregar ele e null e o menu mostra so ajuda/portal -- uma conta
  // de cliente num aparelho novo nao ve o menu da equipe enquanto espera.
  const papelEfetivo = papelEfetivoParaTelas(currentRole, papelDaConta);

  const menuSections = useMemo(
    () =>
      montarCatalogo({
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
      }),
    [serviceOrders, proposals, contracts, requests, transactions, esocialEvents, profiles, tenants, employees, pgrActionPlan]
  );

  const secoesVisiveis = useMemo(
    () =>
      menuSections
        .map((sec) => ({
          ...sec,
          items: sec.items.filter((item) =>
            papelEfetivo
              ? itemVisivelParaPapel(sec, item, papelEfetivo)
              : sec.paraClientes === true && !item.roles
          ),
        }))
        .filter((sec) => sec.items.length > 0),
    [menuSections, papelEfetivo]
  );

  const grupoAtivo = secoesVisiveis.find((sec) =>
    sec.items.some((item) => item.id === activeView)
  )?.title;

  const [gruposAbertos, setGruposAbertos] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const salvo = window.localStorage.getItem(CHAVE_GRUPOS);
      if (salvo) return new Set(JSON.parse(salvo) as string[]);
    } catch {
      /* localStorage bloqueado: cai no padrao abaixo */
    }
    return new Set();
  });

  // O grupo da tela em uso abre sozinho, sem fechar o que o usuario ja abriu.
  useEffect(() => {
    if (!grupoAtivo) return;
    setGruposAbertos((atual) => (atual.has(grupoAtivo) ? atual : new Set(atual).add(grupoAtivo)));
  }, [grupoAtivo]);

  const alternarGrupo = (titulo: string) => {
    setGruposAbertos((atual) => {
      const novo = new Set(atual);
      if (novo.has(titulo)) novo.delete(titulo);
      else novo.add(titulo);
      try {
        window.localStorage.setItem(CHAVE_GRUPOS, JSON.stringify([...novo]));
      } catch {
        /* sem persistencia, so nao lembra na proxima visita */
      }
      return novo;
    });
  };

  const handleSelectView = (viewId: string) => {
    setActiveView(viewId);
    handleClose();
  };

  const empresas = (clients || []).filter((c) => c?.status === 'ACTIVE');
  const empresaEmUso = empresaEmUsoDe(clients, activeClientId, organization?.principal_client_id);
  const iniciais = (nome: string) =>
    nome
      .replace(/[^\p{L}\s]/gu, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('');

  const renderContent = (emGaveta: boolean) => (
    <div className="flex flex-col h-full bg-superficie text-tinta">
      {emGaveta && (
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-borda">
          <span className="text-[11px] font-bold tracking-[0.1em] text-tinta-3 uppercase">Menu</span>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-tinta-2 hover:text-tinta hover:bg-superficie-2 transition active:scale-95 touch-manipulation"
            aria-label="Fechar menu lateral"
            title="Fechar menu (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Empresa em uso: o dado que muda o significado de tudo abaixo. */}
      <div className="px-3 pt-3 pb-2">
        <div className="text-[11px] font-bold tracking-[0.11em] text-tinta-3 uppercase mb-1.5">
          Empresa em uso
        </div>
        <button
          type="button"
          onClick={abrirLocalizarEmpresas}
          title="Trocar a empresa em uso (Localizar empresas)"
          className="w-full flex items-center gap-2.5 p-2 rounded-xl border border-borda bg-superficie-2 hover:bg-superficie-3 hover:border-borda-forte transition text-left"
        >
          <span className="w-8 h-8 rounded-lg bg-teal text-white grid place-items-center text-[11px] font-bold flex-shrink-0">
            {empresaEmUso ? iniciais(empresaEmUso.trade_name || empresaEmUso.legal_name) : <Building2 className="w-4 h-4" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12.5px] font-bold text-tinta truncate">
              {empresaEmUso ? empresaEmUso.trade_name || empresaEmUso.legal_name : 'Selecionar empresa'}
            </span>
            <span className="block text-[11px] text-tinta-3 truncate">
              {empresaEmUso
                ? `${empresaEmUso.id === organization?.principal_client_id ? 'Principal · ' : ''}${empresas.length} ativa${empresas.length === 1 ? '' : 's'} · trocar`
                : `${empresas.length} cadastradas`}
            </span>
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-tinta-3 flex-shrink-0" />
        </button>

        {/* Uma busca so. A paleta ja existe em todas as telas (Ctrl+K). */}
        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={() => {
              handleClose();
              onOpenCommandPalette();
            }}
            className="mt-2 w-full flex items-center gap-2 h-[34px] px-2.5 rounded-[9px] border border-borda bg-superficie-2 text-[12.5px] text-tinta-3 hover:bg-superficie-3 hover:text-tinta transition"
          >
            <Search className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="flex-1 text-left truncate">Ir para…</span>
            <span className="text-[11px] px-1.5 py-px rounded border border-borda bg-superficie text-tinta-3 font-mono">
              Ctrl K
            </span>
          </button>
        )}
      </div>

      {/* Navegacao */}
      <nav className="flex-1 overflow-y-auto py-2 px-2 scrollbar-thin" aria-label="Menu principal">
        {secoesVisiveis.map((sec, secIdx) => {
          const aberto = gruposAbertos.has(sec.title);
          const idLista = `menu-grupo-${secIdx}`;
          const temTelaAtiva = sec.items.some((item) => item.id === activeView);

          return (
            <div key={sec.title} className="mb-0.5">
              <button
                type="button"
                onClick={() => alternarGrupo(sec.title)}
                aria-expanded={aberto}
                aria-controls={idLista}
                title={sec.hint}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-[0.1em] uppercase transition ${
                  temTelaAtiva ? 'text-tinta' : 'text-tinta-3'
                } hover:bg-superficie-2 hover:text-tinta`}
              >
                <span className="truncate text-left">{sec.title}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 flex-shrink-0 transition-transform duration-200 text-tinta-3 ${
                    aberto ? '' : '-rotate-90'
                  }`}
                />
              </button>

              <div
                id={idLista}
                className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                  aberto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr] invisible'
                }`}
              >
                <div className="min-h-0 overflow-hidden space-y-0.5 pt-0.5">
                  {sec.items.map((item) => {
                    const Icon = item.icon;
                    const ativo = activeView === item.id;
                    // Contagem vai na pilula; etiqueta de texto vai para o
                    // title. Duas linhas por item encolhiam o rotulo.
                    const contagem = !!item.badge && /^\d+$/.test(item.badge);

                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectView(item.id)}
                        title={`${item.code ? `${item.code} · ` : ''}${item.label}${item.hint ? ` — ${item.hint}` : ''}${item.code ? ` (atalho: digite ${item.code})` : ''}`}
                        aria-current={ativo ? 'page' : undefined}
                        className={`relative w-full flex items-center gap-2.5 pl-3 pr-2.5 py-2 sm:py-[7px] rounded-lg text-[13px] transition touch-manipulation min-h-[40px] sm:min-h-0 text-left ${
                          ativo
                            ? 'bg-marca-suave text-marca-escura font-semibold'
                            : 'text-tinta-2 hover:bg-superficie-2 hover:text-tinta'
                        }`}
                      >
                        {ativo && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-marca" aria-hidden="true" />
                        )}
                        <Icon
                          className={`w-4 h-4 flex-shrink-0 ${
                            ativo ? 'text-marca-escura' : 'text-tinta-3'
                          }`}
                        />
                        {/* Codigo da tela na frente do rotulo: e a consulta
                            para o atalho numerico (salto/paleta). Sumiu na
                            reformulacao do menu; restaurado a pedido. */}
                        {item.code && (
                          <span
                            className={`text-[11px] font-mono tabular-nums flex-shrink-0 w-[26px] ${
                              ativo ? 'text-marca-escura' : 'text-tinta-3'
                            }`}
                            aria-hidden="true"
                          >
                            {item.code}
                          </span>
                        )}
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {contagem && (
                          <span
                            className={`text-[11px] px-1.5 py-px rounded-full font-bold tabular-nums flex-shrink-0 ${
                              item.badgeColor || 'bg-superficie-3 text-tinta-2'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                        {item.badge && !contagem && (
                          <span className="text-[11px] text-tinta-3 flex-shrink-0" aria-hidden="true">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={handleClose}
        className="flex items-center gap-2.5 w-full px-3.5 py-3 text-[12.5px] font-semibold text-tinta-2 border-t border-borda hover:bg-superficie-2 hover:text-tinta transition"
      >
        <ChevronsLeft className="w-[15px] h-[15px]" />
        Recolher menu
      </button>
    </div>
  );

  return (
    <>
      {/* No desktop o menu e uma coluna fixa, sempre visivel: a navegacao do
          sistema e usada o tempo todo, e uma gaveta que cobre a tela obrigava
          um clique a mais a cada troca de tela. No celular ele continua
          gaveta, porque ali nao ha largura para as duas coisas. */}
      <nav
        className="hidden lg:flex lg:flex-col lg:w-[262px] lg:flex-shrink-0 lg:h-full border-r border-borda bg-superficie"
        aria-label="Menu principal"
      >
        {renderContent(false)}
      </nav>

      {sidebarVisible && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-tinta/40 backdrop-blur-sm transition-opacity duration-300"
            onClick={handleClose}
            aria-hidden="true"
          />
          <div className="relative w-80 max-w-[90vw] bg-superficie border-r border-borda shadow-sm z-10 flex flex-col h-full animate-in slide-in-from-left duration-200">
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
