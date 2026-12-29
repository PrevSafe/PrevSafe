'use client';

import React, { useState, useEffect } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { ExecutiveDashboard } from '@/components/dashboards/ExecutiveDashboard';
import { PainelPrincipal } from '@/components/dashboards/PainelPrincipal';
import { OperationalDashboard } from '@/components/dashboards/OperationalDashboard';
import { CommercialDashboard, QualityDashboard } from '@/components/dashboards/CommercialDashboard';
import { ClientsView } from '@/components/crm/ClientsView';
import { LeadsOpportunitiesView } from '@/components/crm/LeadsOpportunitiesView';
import { ProposalsView } from '@/components/commercial/ProposalsView';
import { ContractsView } from '@/components/commercial/ContractsView';
import { ServiceOrdersView } from '@/components/services/ServiceOrdersView';
import { RequestsView, ServiceTemplatesView } from '@/components/services/RequestsView';
import { DocumentsView } from '@/components/documents/DocumentsView';
import { NotificationsView, EvaluationsView } from '@/components/notifications/NotificationsView';
import { AuditLogsView, SettingsView } from '@/components/audit/AuditLogsView';
import { SaaSManagementView } from '@/components/admin/SaaSManagementView';
import { CertificadosDigitaisView } from '@/components/admin/CertificadosDigitaisView';
import { UsersManagementView } from '@/components/users/UsersManagementView';
import { ClientPortalView } from '@/components/client-portal/ClientPortalView';
import { TechnicianFieldView } from '@/components/field-pwa/TechnicianFieldView';
import { InspecoesView } from '@/components/inspecao/InspecoesView';
import { ESocialEventsView } from '@/components/esocial/ESocialEventsView';
import { SSTUnifiedEngineeringView } from '@/components/sst/SSTUnifiedEngineeringView';
import { AmbientesFisicosView } from '@/components/sst/AmbientesFisicos';
import { OccupationalRisksCatalogView } from '@/components/sst/OccupationalRisksCatalogView';
import { ExamesAplicadosView } from '@/components/sst/ExamesAplicadosView';
import { ExamCatalogView } from '@/components/sst/ExamCatalogView';
import { PgrManagementRecordsView } from '@/components/sst/PgrManagementRecordsView';
import { CipaManagementView } from '@/components/cipa/CipaManagementView';
import { EPIManagementView } from '@/components/sst/EPIManagementView';
import { CatAbsencesView } from '@/components/sst/CatAbsencesView';
import { AccidentsIncidentsView } from '@/components/sst/AccidentsIncidentsView';
import { ReportsCenterView } from '@/components/reports/ReportsCenterView';
import { FinancialView } from '@/components/financial/FinancialView';
import { HelpCenterView } from '@/components/help-center/HelpCenterView';
import { SiteContentView } from '@/components/site-admin/SiteContentView';
import { LoginView } from '@/components/auth/LoginView';
import { AvisoDeInatividade } from '@/components/auth/AvisoDeInatividade';
import { AICopilotModal, FastTrackFlowModal } from '@/components/ai/AICopilotModal';
import { 
  GlobalCommandPalette, 
  QuickNewOSModal, 
  ShortcutsHelpModal 
} from '@/components/shortcuts/GlobalCommandPalette';
import { LocalizarEmpresas } from '@/components/crm/LocalizarEmpresas';
import { NumericQuickJumpIndicator } from '@/components/shortcuts/NumericQuickJump';
import { findNavigationByCode } from '@/lib/navigationCodes';
import { papelEfetivoParaTelas, podeAcessarTela } from '@/lib/programas';
import { 
  BarChart3,
  Briefcase,
  ShieldCheck,
  Smartphone,
  Menu,
  CheckSquare,
  RefreshCw
} from 'lucide-react';

// Um link de recuperação de senha pode cair na raiz (ex.: gerado antes de a URL de
// redirecionamento ser autorizada no Supabase). Sem isto, o token viraria uma sessão
// e o usuário entraria no sistema em vez de definir a nova senha.
function isRecoveryLink(hash: string) {
  return hash.includes('type=recovery') && (hash.includes('access_token=') || hash.includes('error='));
}

export default function Home() {
  const [isRedirectingToRecovery, setIsRedirectingToRecovery] = useState(
    () => typeof window !== 'undefined' && isRecoveryLink(window.location.hash)
  );
  const [activeView, setActiveView] = useState('dashboard-exec');
  const [sstInitialTab, setSstInitialTab] = useState<'HIERARCHY' | 'GHE_RISKS' | 'EXAMS_PCMSO' | 'EMPLOYEES' | 'WORK_ORDERS_OS' | 'DOCS_XML' | 'INTEGRATION_TRAINING' | 'SIGNATURES'>('HIERARCHY');
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isFastTrackOpen, setIsFastTrackOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isQuickNewOSOpen, setIsQuickNewOSOpen] = useState(false);
  const [isShortcutsHelpOpen, setIsShortcutsHelpOpen] = useState(false);

  // Numeric Quick Jump state (typing digits like 100 to navigate directly to resources)
  const [numericBuffer, setNumericBuffer] = useState('');
  const [numericTimer, setNumericTimer] = useState<NodeJS.Timeout | null>(null);

  const {
    isAuthenticated,
    isAuthLoading,
    currentRole,
    papelDaConta,
    serviceOrders = [],
    requests = [],
    esocialEvents = []
  } = usePrevSafe();

  // Trava de papel das telas (Fase 0). O papel que vale e o real da conta
  // (prevsafe_members), nao o do perfil em cache: antes do vinculo carregar,
  // papelEfetivo e null e so ajuda/portal abrem. A regra de quem entra em
  // cada tela mora em lib/programas.ts, a mesma do menu, do campo de codigo
  // e da paleta -- aqui ela e imposta no roteador, para salto numerico,
  // atalho ou onNavigate de qualquer tela nao abrirem o que o menu esconde
  // (600 Usuarios, 610 SaaS, 620 Auditoria, 640 Configuracoes fora do
  // alcance de cliente, comercial e financeiro).
  const papelEfetivo = papelEfetivoParaTelas(currentRole, papelDaConta);
  const [avisoDeAcesso, setAvisoDeAcesso] = useState<string | null>(null);

  const navegar = (view: string) => {
    if (!podeAcessarTela(view, papelEfetivo)) {
      setAvisoDeAcesso(
        papelEfetivo
          ? 'Esta tela não está disponível para o seu perfil de acesso.'
          : 'Confirmando seu acesso no servidor. Aguarde um instante e tente de novo.'
      );
      setTimeout(() => setAvisoDeAcesso(null), 5000);
      return;
    }
    setActiveView(view);
  };

  // Runs before the provider's session effect (child effects fire first), so the
  // recovery token is still in the URL and can be forwarded to the reset page.
  useEffect(() => {
    if (isRedirectingToRecovery) {
      window.location.replace(`/redefinir-senha${window.location.hash}`);
    }
  }, [isRedirectingToRecovery]);

  // Helper to execute numeric navigation immediately
  const executeNumericNavigation = (code: string) => {
    const item = findNavigationByCode(code);
    if (item && !podeAcessarTela(item.viewId, papelEfetivo)) {
      // Codigo de tela fora do alcance do papel: nao navega e nao confirma
      // o que a tela e. O indicador tambem nao mostra o destino (abaixo).
      setNumericBuffer('');
      if (numericTimer) clearTimeout(numericTimer);
      setAvisoDeAcesso(
        papelEfetivo
          ? 'Este código não está disponível para o seu perfil de acesso.'
          : 'Confirmando seu acesso no servidor. Aguarde um instante e tente de novo.'
      );
      setTimeout(() => setAvisoDeAcesso(null), 5000);
      return;
    }
    if (item) {
      if (item.subTab && item.viewId === 'sst-engineering') {
        setSstInitialTab(item.subTab as 'HIERARCHY' | 'GHE_RISKS' | 'EXAMS_PCMSO' | 'EMPLOYEES' | 'WORK_ORDERS_OS' | 'DOCS_XML' | 'INTEGRATION_TRAINING' | 'SIGNATURES');
      }
      setActiveView(item.viewId);
      setNumericBuffer('');
      if (numericTimer) clearTimeout(numericTimer);
    }
  };

  // Global Keyboard Shortcuts (Ctrl+K, Ctrl+N, Escape, ?, and numeric quick jump e.g. 100)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Ctrl or Meta key (Command on macOS)
      const hasModifier = e.ctrlKey || e.metaKey || e.altKey;

      // Ctrl+K: Quick search and command palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsQuickNewOSOpen(false);
        setIsShortcutsHelpOpen(false);
        setNumericBuffer('');
        setIsCommandPaletteOpen(prev => !prev);
        return;
      }

      // Ctrl+N: Quick new service order
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        if (!podeAcessarTela('quick-new-os', papelEfetivo)) return;
        setIsCommandPaletteOpen(false);
        setIsShortcutsHelpOpen(false);
        setNumericBuffer('');
        setIsQuickNewOSOpen(prev => !prev);
        return;
      }

      // Escape: Close opened shortcut modals or cancel typed numeric buffer
      if (e.key === 'Escape') {
        if (numericBuffer) {
          setNumericBuffer('');
          if (numericTimer) clearTimeout(numericTimer);
        }
        if (isCommandPaletteOpen) setIsCommandPaletteOpen(false);
        if (isQuickNewOSOpen) setIsQuickNewOSOpen(false);
        if (isShortcutsHelpOpen) setIsShortcutsHelpOpen(false);
        return;
      }

      // Don't intercept single keystrokes when typing inside inputs, textareas, selects, or contenteditable
      const target = e.target as HTMLElement;
      const isInput = target && (
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
        target.isContentEditable
      );
      if (isInput) return;

      // Don't intercept when any modal is currently active
      if (isCommandPaletteOpen || isQuickNewOSOpen || isShortcutsHelpOpen || isCopilotOpen || isFastTrackOpen) {
        return;
      }

      // ?: Open shortcut help modal
      if (e.key === '?' && !hasModifier) {
        e.preventDefault();
        setNumericBuffer('');
        setIsShortcutsHelpOpen(prev => !prev);
        return;
      }

      // Enter key: If there's an active numeric buffer, execute jump immediately
      if (e.key === 'Enter' && numericBuffer) {
        e.preventDefault();
        executeNumericNavigation(numericBuffer);
        return;
      }

      // Numeric keys (0-9): Quick jump to menu resources (e.g. 100 -> Cadastro de Funcionários)
      if (/^[0-9]$/.test(e.key) && !hasModifier) {
        e.preventDefault();
        const nextBuffer = (numericBuffer + e.key).slice(-4); // Max 4 digits
        setNumericBuffer(nextBuffer);

        if (numericTimer) {
          clearTimeout(numericTimer);
        }

        // Check if full code matches an exact entry
        const matched = findNavigationByCode(nextBuffer);
        
        // Auto-navigate after slight delay (800ms) or when exact 3-digit code matched (500ms)
        const delay = (matched && nextBuffer.length >= 3) ? 500 : 1300;
        const newTimer = setTimeout(() => {
          executeNumericNavigation(nextBuffer);
          setNumericBuffer('');
        }, delay);

        setNumericTimer(newTimer);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (numericTimer) clearTimeout(numericTimer);
    };
  }, [
    isCommandPaletteOpen,
    isQuickNewOSOpen,
    isShortcutsHelpOpen,
    isCopilotOpen,
    isFastTrackOpen,
    numericBuffer,
    numericTimer,
    papelEfetivo
  ]);

  const activeOSCount = (serviceOrders || []).filter(o => o?.status === 'IN_PROGRESS').length;
  const pendingRequestsCount = (requests || []).filter(r => r?.status === 'OPEN').length;

  const handleLoginSuccess = () => {
    if (currentRole === 'CLIENTE_ADMIN' || currentRole === 'CLIENTE_USER') {
      setActiveView('client-portal');
    } else if (currentRole === 'TÉCNICO') {
      setActiveView('technician-field');
    } else if (currentRole === 'SAUDE') {
      // O medico entra direto nos exames e no PCMSO, nao no painel financeiro.
      setSstInitialTab('EXAMS_PCMSO');
      setActiveView('sst-engineering');
    } else {
      setActiveView('dashboard-exec');
    }
  };

  // Checking for a real Supabase Auth session before deciding whether to show the login screen
  if (isRedirectingToRecovery || isAuthLoading) {
    return (
      <div className="min-h-screen w-full bg-fundo flex items-center justify-center">
        <RefreshCw className="w-6 h-6 text-marca-escura animate-spin" />
      </div>
    );
  }

  // If user is logged out or explicitly navigated to login view
  if (!isAuthenticated || activeView === 'login') {
    return (
      <LoginView
        onSuccess={handleLoginSuccess}
        onNavigateHelp={() => setActiveView('help-center')}
      />
    );
  }

  const renderActiveView = () => {
    if (!podeAcessarTela(activeView, papelEfetivo)) {
      // Tela fora do alcance do papel (ou papel ainda nao confirmado pelo
      // servidor): nao renderiza a tela pedida, nem por um instante.
      return (
        <div className="bg-superficie border border-borda rounded-3xl p-6 sm:p-8 space-y-3 max-w-xl">
          <h2 className="text-base font-bold text-tinta">
            {papelEfetivo ? 'Tela não disponível para o seu perfil' : 'Confirmando seu acesso'}
          </h2>
          <p className="text-xs text-tinta-2 leading-relaxed">
            {papelEfetivo
              ? 'Seu perfil de acesso não alcança esta tela. Se você precisa dela para trabalhar, peça ao administrador para ajustar o seu perfil.'
              : 'Estamos confirmando o seu perfil de acesso no servidor. Se esta tela não liberar em alguns segundos, saia e entre novamente; persistindo, peça ao administrador para conferir o seu vínculo.'}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {podeAcessarTela('dashboard-exec', papelEfetivo) && (
              <button
                type="button"
                onClick={() => setActiveView('dashboard-exec')}
                className="px-4 py-2 rounded-xl bg-marca-escura text-white text-xs font-bold transition"
              >
                Ir para o Painel do dia
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('client-portal')}
              className="px-4 py-2 rounded-xl bg-superficie-2 border border-borda text-tinta text-xs font-bold transition"
            >
              Ir para o Portal do cliente
            </button>
            <button
              type="button"
              onClick={() => setActiveView('help-center')}
              className="px-4 py-2 rounded-xl bg-superficie-2 border border-borda text-tinta text-xs font-bold transition"
            >
              Central de ajuda
            </button>
          </div>
        </div>
      );
    }
    switch (activeView) {
      case 'login':
        return <LoginView onSuccess={handleLoginSuccess} onNavigateHelp={() => setActiveView('help-center')} />;
      case 'dashboard-exec':
        // O Painel do dia e a tela de entrada. "Analises" (020), no menu,
        // leva ao antigo executivo, que ficou so com os graficos.
        return <PainelPrincipal onNavigate={navegar} />;
      case 'dashboard-analise':
        return <ExecutiveDashboard onNavigate={navegar} />;
      case 'dashboard-oper':
        return <OperationalDashboard onNavigate={navegar} />;
      case 'dashboard-comm':
        return <CommercialDashboard onNavigate={navegar} />;
      case 'dashboard-qual':
        return <QualityDashboard onNavigate={navegar} />;
      case 'crm-clients':
        return <ClientsView onNavigate={navegar} />;
      case 'crm-leads':
        return <LeadsOpportunitiesView onNavigate={navegar} />;
      case 'proposals':
        return <ProposalsView onNavigate={navegar} />;
      case 'contracts':
        return <ContractsView onNavigate={navegar} />;
      case 'financial':
        return <FinancialView onNavigate={navegar} />;
      case 'service-orders':
        return <ServiceOrdersView onNavigate={navegar} />;
      case 'sst-engineering':
        return <SSTUnifiedEngineeringView onNavigate={navegar} initialTab={sstInitialTab} />;
      case 'exams-applied':
        return <ExamesAplicadosView />;
      case 'exam-catalog':
        return <ExamCatalogView onNavigate={navegar} />;
      case 'pgr-management':
        return <PgrManagementRecordsView onNavigate={navegar} />;
      case 'occupational-risks-catalog':
      case 'risks-catalog':
        return <OccupationalRisksCatalogView onNavigate={navegar} />;
      case 'environment-types':
        return <AmbientesFisicosView />;
      case 'cipa-management':
        return <CipaManagementView />;
      case 'epi-management':
      case 'epi':
        return <EPIManagementView onNavigate={navegar} />;
      case 'cat-absences':
      case 'cat':
      case 'absences':
        return <CatAbsencesView onNavigate={navegar} />;
      case 'accidents-incidents':
      case 'accidents':
        return <AccidentsIncidentsView onNavigate={navegar} />;
      case 'reports':
        return <ReportsCenterView onNavigate={navegar} />;
      case 'esocial':
        return <ESocialEventsView onNavigate={navegar} />;
      case 'requests':
        return <RequestsView onNavigate={navegar} />;
      case 'service-templates':
        return <ServiceTemplatesView onNavigate={navegar} />;
      case 'documents':
        return <DocumentsView onNavigate={navegar} />;
      case 'communications':
      case 'notifications':
        return <NotificationsView onNavigate={navegar} />;
      case 'evaluations':
        return <EvaluationsView onNavigate={navegar} />;
      case 'audit-logs':
        return <AuditLogsView onNavigate={navegar} />;
      case 'saas-management':
        return <SaaSManagementView onNavigate={navegar} />;
      case 'users-management':
        return <UsersManagementView onNavigate={navegar} />;
      case 'site-content':
        return <SiteContentView onNavigate={navegar} />;
      case 'digital-certificates':
        return <CertificadosDigitaisView />;
      case 'settings':
        return <SettingsView onNavigate={navegar} />;
      case 'client-portal':
        return <ClientPortalView onNavigate={navegar} />;
      case 'technician-field':
        return <TechnicianFieldView onNavigate={navegar} />;
      case 'field-inspections':
      case 'inspecoes':
        return <InspecoesView />;
      case 'help-center':
        return <HelpCenterView onNavigate={navegar} />;
      default:
        return <ExecutiveDashboard onNavigate={navegar} />;
    }
  };

  // A casca ocupa exatamente a altura da janela e nao rola: quem rola e o
  // <main>. Com min-h-screen a pagina inteira crescia e levava a barra e o
  // menu junto. h-dvh e nao h-screen porque 100vh inclui a barra de endereco
  // do navegador no celular, e o rodape ficava cortado.
  return (
    <div className="h-dvh overflow-hidden bg-fundo flex flex-col font-sans text-tinta">
      {/* Top Navbar */}
      <Navbar
        onOpenCopilot={() => { if (podeAcessarTela('ai-copilot', papelEfetivo)) setIsCopilotOpen(true); }}
        onOpenFastTrack={() => { if (podeAcessarTela('fast-track', papelEfetivo)) setIsFastTrackOpen(true); }}
        activeView={activeView}
        setActiveView={navegar}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isSidebarOpen={isSidebarOpen}
        onToggleMobileSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isMobileSidebarOpen={isSidebarOpen}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenNewOS={() => { if (podeAcessarTela('quick-new-os', papelEfetivo)) setIsQuickNewOSOpen(true); }}
        onOpenShortcutsHelp={() => setIsShortcutsHelpOpen(true)}
      />

      {/* Workspace Container */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Navigation Sidebar (Slide-over Drawer for Desktop & Mobile with Auto-Collapse on selection) */}
        <Sidebar
          activeView={activeView}
          setActiveView={navegar}
          isOpen={isSidebarOpen}
          setIsOpen={setIsSidebarOpen}
          isMobileOpen={isSidebarOpen}
          setIsMobileOpen={setIsSidebarOpen}
          onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        />

        {/* Main Content Pane with Bento Frame */}
        {/* min-w-0: sem isto, um filho flex nao encolhe abaixo do proprio
            conteudo, e o excedente era cortado pelo overflow-hidden do
            container acima em vez de rolar. Era a causa da tela aparecer
            cortada nos cantos no celular. */}
        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-3.5 sm:p-6 lg:p-7 pb-24 md:pb-7 bg-fundo">
          <div className="max-w-[1600px] mx-auto w-full min-w-0 space-y-6">
            {renderActiveView()}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Quick Navigation Bar: cada atalho so aparece para
          quem alcanca a tela (conta de cliente ve Portal/Ajuda/Mais, nao
          OS, eSocial nem o App de campo). */}
      <nav
        aria-label="Navegação rápida inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-superficie backdrop-blur-lg border-t border-borda px-2 py-1.5 flex items-center justify-around shadow-sm select-none"
      >
        {podeAcessarTela('dashboard-exec', papelEfetivo) ? (
          <button
            onClick={() => {
              navegar('dashboard-exec');
              setIsSidebarOpen(false);
            }}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition touch-manipulation min-w-[56px] ${
              activeView.startsWith('dashboard') ? 'text-marca-escura font-semibold' : 'text-tinta-2 hover:text-tinta'
            }`}
          >
            <BarChart3 className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] tracking-tight">Painel</span>
          </button>
        ) : (
          <button
            onClick={() => {
              navegar('client-portal');
              setIsSidebarOpen(false);
            }}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition touch-manipulation min-w-[56px] ${
              activeView === 'client-portal' ? 'text-marca-escura font-semibold' : 'text-tinta-2 hover:text-tinta'
            }`}
          >
            <BarChart3 className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] tracking-tight">Portal</span>
          </button>
        )}

        {podeAcessarTela('service-orders', papelEfetivo) && (
          <button
            onClick={() => {
              navegar('service-orders');
              setIsSidebarOpen(false);
            }}
            className={`relative flex flex-col items-center justify-center py-1 px-2 rounded-xl transition touch-manipulation min-w-[56px] ${
              activeView === 'service-orders' ? 'text-marca-escura font-semibold' : 'text-tinta-2 hover:text-tinta'
            }`}
          >
            <Briefcase className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] tracking-tight">OS</span>
            {activeOSCount > 0 && (
              <span className="absolute top-0.5 right-2 w-4 h-4 bg-teal-700 text-white rounded-full text-[11px] font-bold flex items-center justify-center">
                {activeOSCount}
              </span>
            )}
          </button>
        )}

        {podeAcessarTela('esocial', papelEfetivo) && (
          <button
            onClick={() => {
              navegar('esocial');
              setIsSidebarOpen(false);
            }}
            className={`relative flex flex-col items-center justify-center py-1 px-2 rounded-xl transition touch-manipulation min-w-[56px] ${
              activeView === 'esocial' ? 'text-marca-escura font-semibold' : 'text-tinta-2 hover:text-tinta'
            }`}
          >
            <ShieldCheck className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] tracking-tight">eSocial</span>
            {esocialEvents.length > 0 && (
              <span className="absolute top-0.5 right-1.5 w-4 h-4 bg-marca-escura text-white rounded-full text-[11px] font-bold flex items-center justify-center">
                {esocialEvents.length}
              </span>
            )}
          </button>
        )}

        {podeAcessarTela('technician-field', papelEfetivo) && (
          <button
            onClick={() => {
              navegar('technician-field');
              setIsSidebarOpen(false);
            }}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition touch-manipulation min-w-[56px] ${
              activeView === 'technician-field' ? 'text-teal-700 font-semibold' : 'text-tinta-2 hover:text-tinta'
            }`}
          >
            <Smartphone className="w-5 h-5 mb-0.5" />
            <span className="text-[11px] tracking-tight">PWA Campo</span>
          </button>
        )}

        <button
          onClick={() => setIsSidebarOpen(true)}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition touch-manipulation min-w-[56px] ${
            isSidebarOpen ? 'text-marca-escura font-semibold' : 'text-tinta-2 hover:text-tinta'
          }`}
          aria-label="Abrir menu completo"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] tracking-tight">Mais</span>
        </button>
      </nav>

      {/* O balao de atalhos ficava aqui, fixo no canto inferior direito, e
          cobria a barra de rolagem e o conteudo do canto em toda tela. Virou
          um botao na barra superior (components/layout/Navbar.tsx), que nao
          fica por cima de nada. Ctrl+K e Ctrl+N ja aparecem la, nos proprios
          botoes de busca e de nova OS. */}

      {/* Numeric Quick Jump Floating Toast Indicator */}
      {avisoDeAcesso && (
        <div
          role="alert"
          className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-superficie border border-borda rounded-2xl shadow-sm px-4 py-3 text-xs font-semibold text-tinta max-w-md w-[calc(100%-2rem)] text-center"
        >
          {avisoDeAcesso}
        </div>
      )}

      <NumericQuickJumpIndicator
        digits={numericBuffer}
        matchedItem={(() => {
          const item = findNavigationByCode(numericBuffer);
          return item && podeAcessarTela(item.viewId, papelEfetivo) ? item : undefined;
        })()}
        onConfirm={() => executeNumericNavigation(numericBuffer)}
        onCancel={() => {
          setNumericBuffer('');
          if (numericTimer) clearTimeout(numericTimer);
        }}
      />

      {/* Aviso de sessao a encerrar por inatividade (nao desenha nada enquanto ativa) */}
      <AvisoDeInatividade />

      {/* Modals */}
      <AICopilotModal 
        isOpen={isCopilotOpen} 
        onClose={() => setIsCopilotOpen(false)} 
      />

      <FastTrackFlowModal
        isOpen={isFastTrackOpen}
        onClose={() => setIsFastTrackOpen(false)}
        onNavigate={navegar}
      />

      {/* Global Shortcut Modals */}
      <GlobalCommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigate={navegar}
        onOpenNewOS={() => {
          setIsCommandPaletteOpen(false);
          if (podeAcessarTela('quick-new-os', papelEfetivo)) setIsQuickNewOSOpen(true);
        }}
        onOpenCopilot={() => {
          setIsCommandPaletteOpen(false);
          if (podeAcessarTela('ai-copilot', papelEfetivo)) setIsCopilotOpen(true);
        }}
        onOpenFastTrack={() => {
          setIsCommandPaletteOpen(false);
          if (podeAcessarTela('fast-track', papelEfetivo)) setIsFastTrackOpen(true);
        }}
      />

      <QuickNewOSModal
        isOpen={isQuickNewOSOpen}
        onClose={() => setIsQuickNewOSOpen(false)}
        onNavigate={navegar}
      />

      <ShortcutsHelpModal
        isOpen={isShortcutsHelpOpen}
        onClose={() => setIsShortcutsHelpOpen(false)}
      />

      {/* Janela da empresa em uso. Montada uma vez aqui; quem abre (barra
          superior, Painel, card da empresa) chama abrirLocalizarEmpresas(). */}
      <LocalizarEmpresas onNavigate={navegar} />
    </div>
  );
}
