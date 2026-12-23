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
import { UsersManagementView } from '@/components/users/UsersManagementView';
import { ClientPortalView } from '@/components/client-portal/ClientPortalView';
import { TechnicianFieldView } from '@/components/field-pwa/TechnicianFieldView';
import { InspecoesView } from '@/components/inspecao/InspecoesView';
import { ESocialEventsView } from '@/components/esocial/ESocialEventsView';
import { SSTUnifiedEngineeringView } from '@/components/sst/SSTUnifiedEngineeringView';
import { AmbientesFisicosView } from '@/components/sst/AmbientesFisicos';
import { OccupationalRisksCatalogView } from '@/components/sst/OccupationalRisksCatalogView';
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
    serviceOrders = [],
    requests = [],
    esocialEvents = []
  } = usePrevSafe();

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
    numericTimer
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
    switch (activeView) {
      case 'login':
        return <LoginView onSuccess={handleLoginSuccess} onNavigateHelp={() => setActiveView('help-center')} />;
      case 'dashboard-exec':
        // O Painel do dia e a tela de entrada. "Analises" (020), no menu,
        // leva ao antigo executivo, que ficou so com os graficos.
        return <PainelPrincipal onNavigate={setActiveView} />;
      case 'dashboard-analise':
        return <ExecutiveDashboard onNavigate={setActiveView} />;
      case 'dashboard-oper':
        return <OperationalDashboard onNavigate={setActiveView} />;
      case 'dashboard-comm':
        return <CommercialDashboard onNavigate={setActiveView} />;
      case 'dashboard-qual':
        return <QualityDashboard onNavigate={setActiveView} />;
      case 'crm-clients':
        return <ClientsView onNavigate={setActiveView} />;
      case 'crm-leads':
        return <LeadsOpportunitiesView onNavigate={setActiveView} />;
      case 'proposals':
        return <ProposalsView onNavigate={setActiveView} />;
      case 'contracts':
        return <ContractsView onNavigate={setActiveView} />;
      case 'financial':
        return <FinancialView onNavigate={setActiveView} />;
      case 'service-orders':
        return <ServiceOrdersView onNavigate={setActiveView} />;
      case 'sst-engineering':
        return <SSTUnifiedEngineeringView onNavigate={setActiveView} initialTab={sstInitialTab} />;
      case 'occupational-risks-catalog':
      case 'risks-catalog':
        return <OccupationalRisksCatalogView onNavigate={setActiveView} />;
      case 'environment-types':
        return <AmbientesFisicosView />;
      case 'cipa-management':
        return <CipaManagementView />;
      case 'epi-management':
      case 'epi':
        return <EPIManagementView onNavigate={setActiveView} />;
      case 'cat-absences':
      case 'cat':
      case 'absences':
        return <CatAbsencesView onNavigate={setActiveView} />;
      case 'accidents-incidents':
      case 'accidents':
        return <AccidentsIncidentsView onNavigate={setActiveView} />;
      case 'reports':
        return <ReportsCenterView onNavigate={setActiveView} />;
      case 'esocial':
        return <ESocialEventsView onNavigate={setActiveView} />;
      case 'requests':
        return <RequestsView onNavigate={setActiveView} />;
      case 'service-templates':
        return <ServiceTemplatesView onNavigate={setActiveView} />;
      case 'documents':
        return <DocumentsView onNavigate={setActiveView} />;
      case 'communications':
      case 'notifications':
        return <NotificationsView onNavigate={setActiveView} />;
      case 'evaluations':
        return <EvaluationsView onNavigate={setActiveView} />;
      case 'audit-logs':
        return <AuditLogsView onNavigate={setActiveView} />;
      case 'saas-management':
        return <SaaSManagementView onNavigate={setActiveView} />;
      case 'users-management':
        return <UsersManagementView onNavigate={setActiveView} />;
      case 'site-content':
        return <SiteContentView onNavigate={setActiveView} />;
      case 'settings':
        return <SettingsView onNavigate={setActiveView} />;
      case 'client-portal':
        return <ClientPortalView onNavigate={setActiveView} />;
      case 'technician-field':
        return <TechnicianFieldView onNavigate={setActiveView} />;
      case 'field-inspections':
      case 'inspecoes':
        return <InspecoesView />;
      case 'help-center':
        return <HelpCenterView onNavigate={setActiveView} />;
      default:
        return <ExecutiveDashboard onNavigate={setActiveView} />;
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
        onOpenCopilot={() => setIsCopilotOpen(true)}
        onOpenFastTrack={() => setIsFastTrackOpen(true)}
        activeView={activeView}
        setActiveView={setActiveView}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isSidebarOpen={isSidebarOpen}
        onToggleMobileSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        isMobileSidebarOpen={isSidebarOpen}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        onOpenNewOS={() => setIsQuickNewOSOpen(true)}
        onOpenShortcutsHelp={() => setIsShortcutsHelpOpen(true)}
      />

      {/* Workspace Container */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Navigation Sidebar (Slide-over Drawer for Desktop & Mobile with Auto-Collapse on selection) */}
        <Sidebar 
          activeView={activeView} 
          setActiveView={setActiveView} 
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

      {/* Mobile Bottom Quick Navigation Bar */}
      <nav 
        aria-label="Navegação rápida inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-superficie backdrop-blur-lg border-t border-borda px-2 py-1.5 flex items-center justify-around shadow-sm select-none"
      >
        <button
          onClick={() => {
            setActiveView('dashboard-exec');
            setIsSidebarOpen(false);
          }}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition touch-manipulation min-w-[56px] ${
            activeView.startsWith('dashboard') ? 'text-marca-escura font-semibold' : 'text-tinta-2 hover:text-tinta'
          }`}
        >
          <BarChart3 className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] tracking-tight">Painel</span>
        </button>

        <button
          onClick={() => {
            setActiveView('service-orders');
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

        <button
          onClick={() => {
            setActiveView('esocial');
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

        <button
          onClick={() => {
            setActiveView('technician-field');
            setIsSidebarOpen(false);
          }}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition touch-manipulation min-w-[56px] ${
            activeView === 'technician-field' ? 'text-teal-700 font-semibold' : 'text-tinta-2 hover:text-tinta'
          }`}
        >
          <Smartphone className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] tracking-tight">PWA Campo</span>
        </button>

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
      <NumericQuickJumpIndicator
        digits={numericBuffer}
        matchedItem={findNavigationByCode(numericBuffer)}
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
        onNavigate={setActiveView}
      />

      {/* Global Shortcut Modals */}
      <GlobalCommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onNavigate={setActiveView}
        onOpenNewOS={() => {
          setIsCommandPaletteOpen(false);
          setIsQuickNewOSOpen(true);
        }}
        onOpenCopilot={() => {
          setIsCommandPaletteOpen(false);
          setIsCopilotOpen(true);
        }}
        onOpenFastTrack={() => {
          setIsCommandPaletteOpen(false);
          setIsFastTrackOpen(true);
        }}
      />

      <QuickNewOSModal
        isOpen={isQuickNewOSOpen}
        onClose={() => setIsQuickNewOSOpen(false)}
        onNavigate={setActiveView}
      />

      <ShortcutsHelpModal
        isOpen={isShortcutsHelpOpen}
        onClose={() => setIsShortcutsHelpOpen(false)}
      />

      {/* Janela da empresa em uso. Montada uma vez aqui; quem abre (barra
          superior, Painel, card da empresa) chama abrirLocalizarEmpresas(). */}
      <LocalizarEmpresas onNavigate={setActiveView} />
    </div>
  );
}
