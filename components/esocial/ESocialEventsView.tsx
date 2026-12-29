'use client';

import React, { useState, useMemo } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina } from '@/components/ui/CabecalhoDePagina';
import {
  responsaveisDoCliente,
  respMonitDoCliente,
  registroDoProfissional
} from '@/lib/responsabilidadeTecnica';
import { 
  ESocialEvent, 
  ESocialEventType, 
  ESocialEventStatus,
  ESocialAmbientRiskFactor,
  ESocialComplementaryExam
} from '@/types';
import { 
  ShieldCheck, 
  Send, 
  FileCode2, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  Trash2, 
  Edit, 
  Eye, 
  Play, 
  Layers, 
  RefreshCw, 
  Download, 
  Copy, 
  Check, 
  ExternalLink, 
  ChevronRight, 
  FileCheck2, 
  Sparkles, 
  Building2, 
  User, 
  AlertCircle, 
  Activity, 
  Key, 
  Hash, 
  X,
  Stethoscope,
  HeartPulse,
  HardHat,
  Ban,
  Zap,
  Bot,
  Cpu,
  CheckCheck,
  Workflow,
  ShieldAlert,
  Smartphone,
  MessageSquare,
  Settings2,
  ArrowRight,
  Lock,
  Printer
} from 'lucide-react';
import { ESocialPdfReportModal } from './ESocialPdfReportModal';
import { ESocialConfigView } from './ESocialConfigView';
import { SSTDeadlineAlertBanner } from './SSTDeadlineAlertBanner';
import { exportESocialEventLogsPdf } from '@/lib/pdfExportService';
import { dataDeHoje, novoId } from '@/lib/datas';
import { conferirDocumento } from '@/lib/validacoesBr';
import { riscosDoColaborador, montarCondicoesAmbientais } from '@/lib/esocialDados';
import { codigoExisteNaTabela24, CODIGO_AUSENCIA_DE_RISCO } from '@/lib/tabela24';
import { reciboDoESocialValido } from '@/lib/esocialEventos';
import { inscricaoDoEmpregador, namespaceDoEvento, VERSAO_DO_LEIAUTE_ESOCIAL } from '@/lib/esocialEmpregador';

interface ESocialEventsViewProps {
  onNavigate?: (view: string) => void;
}

export const ESocialEventsView: React.FC<ESocialEventsViewProps> = ({ onNavigate }) => {
  const {
    organization,
    esocialEvents = [],
    esocialBatches = [],
    clients = [],
    serviceOrders = [],
    currentRole,
    createESocialEvent,
    updateESocialEvent,
    deleteESocialEvent,
    validateESocialEvent,
    transmitESocialEvent,
    registrarReciboESocial,
    transmitBatchESocial,
    generateESocialFromServiceOrder,
    generateExclusionEventS3000,
    generateESocialXmlPreview,
    runESocialFullTestSuite,
    runESocialAutomationJob
  } = usePrevSafe();

  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'automation' | 'events' | 'batches' | 'extractor' | 'tests' | 'config'>('automation');

  // Automation Robot State
  const [isAutomating, setIsAutomating] = useState(false);
  const [automationStep, setAutomationStep] = useState<number>(0);
  const [automationLogs, setAutomationLogs] = useState<Array<{ timestamp: string; message: string; level: 'info' | 'success' | 'warning' }>>([
    { timestamp: new Date().toLocaleTimeString('pt-BR'), message: 'Automação eSocial pronta: gera e confere os XMLs dos eventos.', level: 'info' },
    { timestamp: new Date().toLocaleTimeString('pt-BR'), message: 'O PrevSafe não assina nem transmite ao eSocial: o envio é pelo canal oficial, e o recibo é registrado aqui.', level: 'info' }
  ]);
  const [automationSettings, setAutomationSettings] = useState({
    autoScanOS: true,
    autoGenerateS2220: true,
    autoGenerateS2240: true,
    autoValidateXSD: true,
    // Desligados por padrao: assinatura e transmissao ainda nao existem no
    // sistema, e toggle ligado sugeria o contrario (auditoria 28/12/2026).
    autoSignA1: false,
    autoTransmitSerpro: false,
    autoNotifyWhatsApp: true,
    autoNotifyEmail: true
  });
  const [lastAutomationResult, setLastAutomationResult] = useState<{
    generatedCount: number;
    transmittedCount: number;
    batchNumber?: string;
  } | null>(null);

  // Filters
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterClient, setFilterClient] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Selection for Batch Actions
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ESocialEvent | null>(null);
  // Evento transmitido sendo retificado: o formulario abre com os dados dele,
  // mas salva um rascunho NOVO com indRetif=2 e o nrRecibo do original
  // (MOS Cap. I, item 15.2). Nao e edicao: o original continua como foi
  // transmitido, e a retificacao o substitui integralmente no eSocial.
  const [retificandoEvent, setRetificandoEvent] = useState<ESocialEvent | null>(null);
  const [xmlModalEvent, setXmlModalEvent] = useState<ESocialEvent | null>(null);
  // Recibo devolvido pelo eSocial apos o envio no canal oficial.
  const [eventoDoRecibo, setEventoDoRecibo] = useState<ESocialEvent | null>(null);
  const [xmlActiveTab, setXmlActiveTab] = useState<'xml' | 'receipt' | 'history'>('xml');
  // Lacuna na identificacao do empregador do evento aberto (natureza juridica
  // sem codigo, CNPJ invalido, CAEPF no lugar do CNPJ). No XML ela vai como
  // comentario; aqui fica na frente do usuario, antes de ele copiar o arquivo.
  const avisoDoEmpregadorNoXml = useMemo(() => {
    if (!xmlModalEvent) return '';
    const r = inscricaoDoEmpregador(clients.find(c => c.id === xmlModalEvent.client_id));
    return r.ok === false ? r.motivo : r.aviso;
  }, [xmlModalEvent, clients]);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [isExtractModalOpen, setIsExtractModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [selectedPdfEvent, setSelectedPdfEvent] = useState<ESocialEvent | null>(null);

  // Test Suite State
  const [testResults, setTestResults] = useState<{
    passed: number;
    failed: number;
    results: Array<{ testName: string; passed: boolean; message: string; details?: string }>;
  } | null>(null);
  const [isRunningTests, setIsRunningTests] = useState(false);

  // Copy Feedback
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Batch Transmission State
  const [batchCertificate, setBatchCertificate] = useState<'A1_DIGITAL' | 'A3_TOKEN_SMARTCARD'>('A1_DIGITAL');
  const [isTransmittingBatch, setIsTransmittingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState(0);

  // Extraction State
  const [selectedExtractionOS, setSelectedExtractionOS] = useState<string>(serviceOrders[0]?.id || '');
  const [extractionType, setExtractionType] = useState<'S-2240' | 'S-2220'>('S-2240');
  // O que falta no cadastro para o evento poder ser transmitido. Fica visivel
  // no modal em vez de sumir num toast: e a lista de tarefas do usuario.
  const [extractionPendencias, setExtractionPendencias] = useState<string[]>([]);

  // Toast / Feedback message
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ message, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Filtered Events
  const filteredEvents = useMemo(() => {
    return esocialEvents.filter(evt => {
      if (filterType !== 'ALL' && evt.event_type !== filterType) return false;
      if (filterStatus !== 'ALL' && evt.status !== filterStatus) return false;
      if (filterClient !== 'ALL' && evt.client_id !== filterClient) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchWorker = evt.worker_name.toLowerCase().includes(q);
        const matchCpf = evt.worker_cpf.toLowerCase().includes(q);
        const matchMat = evt.worker_registration.toLowerCase().includes(q);
        const matchNum = evt.event_number.toLowerCase().includes(q);
        const matchRec = evt.receipt_number ? evt.receipt_number.toLowerCase().includes(q) : false;
        if (!matchWorker && !matchCpf && !matchMat && !matchNum && !matchRec) return false;
      }
      return true;
    });
  }, [esocialEvents, filterType, filterStatus, filterClient, searchQuery]);

  // Statistics
  const stats = useMemo(() => {
    const total = esocialEvents.length;
    const success = esocialEvents.filter(e => e.status === 'SUCCESS').length;
    const ready = esocialEvents.filter(e => e.status === 'READY_TO_SEND' || e.status === 'VALIDATED').length;
    const rejected = esocialEvents.filter(e => e.status === 'REJECTED').length;
    const drafts = esocialEvents.filter(e => e.status === 'DRAFT').length;

    const s2240Count = esocialEvents.filter(e => e.event_type === 'S-2240').length;
    const s2220Count = esocialEvents.filter(e => e.event_type === 'S-2220').length;
    const s2210Count = esocialEvents.filter(e => e.event_type === 'S-2210').length;
    const s3000Count = esocialEvents.filter(e => e.event_type === 'S-3000').length;

    return { total, success, ready, rejected, drafts, s2240Count, s2220Count, s2210Count, s3000Count };
  }, [esocialEvents]);

  // Handle Multi-selection
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedEventIds(filteredEvents.map(evt => evt.id));
    } else {
      setSelectedEventIds([]);
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedEventIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Run Test Suite
  const handleRunTests = () => {
    setIsRunningTests(true);
    setTimeout(() => {
      const res = runESocialFullTestSuite();
      setTestResults(res);
      setIsRunningTests(false);
      setActiveTab('tests');
      showToast(`Bateria de testes concluída: ${res.passed} aprovados, ${res.failed} falhas.`, res.failed === 0 ? 'success' : 'error');
    }, 600);
  };

  // Handle Single Event Transmission
  const handleTransmitSingle = (id: string) => {
    const res = transmitESocialEvent(id);
    if (res.success) {
      // Nao houve transmissao: o PrevSafe monta e confere o XML, o envio e
      // feito no canal oficial. Dizer "processado, recibo X" fazia a pessoa
      // acreditar que o evento tinha ido ao governo.
      showToast(
        'XML montado e campos conferidos. O envio ao eSocial é feito no canal oficial — ' +
        'depois, registre aqui o recibo recebido.',
        'success'
      );
    } else {
      showToast(`Não foi possível preparar o evento: ${res.error}`, 'error');
    }
  };

  // Handle Single Event Validation
  const handleValidateSingle = (id: string) => {
    const res = validateESocialEvent(id);
    if (res.success) {
      showToast('Evento validado com sucesso! Pronto para transmissão.', 'success');
    } else {
      showToast(`Erros encontrados: ${res.errors.join('; ')}`, 'error');
    }
  };

  // Handle Batch Transmission
  const handleExecuteBatchTransmission = () => {
    if (selectedEventIds.length === 0) return;
    setIsTransmittingBatch(true);
    setBatchProgress(20);

    setTimeout(() => {
      setBatchProgress(60);
      setTimeout(() => {
        setBatchProgress(100);
        const result = transmitBatchESocial(selectedEventIds, batchCertificate);
        setIsTransmittingBatch(false);
        setIsBatchModalOpen(false);
        setSelectedEventIds([]);
        showToast(`Lote ${result.batch.batch_number} montado: ${result.successCount} evento(s) prontos para envio, ${result.errorCount} com pendência. Envie pelo canal oficial e registre os recibos.`, result.errorCount === 0 ? 'success' : 'info');
      }, 500);
    }, 400);
  };

  // Handle Automation Execution Job
  const handleExecuteAutomation = () => {
    setIsAutomating(true);
    setAutomationStep(1);
    
    const now = () => new Date().toLocaleTimeString('pt-BR');
    
    setAutomationLogs(prev => [
      { timestamp: now(), message: '🚀 Iniciando Varredura Automática de Ordens de Serviço (PGR / PCMSO / ASO)...', level: 'info' },
      ...prev
    ]);

    setTimeout(() => {
      setAutomationStep(2);
      setAutomationLogs(prev => [
        { timestamp: now(), message: '🔍 Mapeando registros de exames ocupacionais e fatores ambientais (Tabela 24 eSocial)...', level: 'info' },
        ...prev
      ]);

      setTimeout(() => {
        setAutomationStep(3);
        setAutomationLogs(prev => [
          { timestamp: now(), message: '📄 Montando os XML no leiaute S-1.3 e conferindo os campos (sem validação contra o XSD)...', level: 'info' },
          ...prev
        ]);

        setTimeout(() => {
          setAutomationStep(4);
          setAutomationLogs(prev => [
            { timestamp: now(), message: '🔏 Montando o lote. A assinatura com certificado A1 e o envio ao Serpro ainda não estão implementados: esta etapa é simulada...', level: 'info' },
            ...prev
          ]);

          // Execute actual context logic
          const result = runESocialAutomationJob({
            autoExtractS2220: automationSettings.autoGenerateS2220,
            autoExtractS2240: automationSettings.autoGenerateS2240,
            autoTransmitReady: automationSettings.autoTransmitSerpro,
            notifyClient: automationSettings.autoNotifyWhatsApp,
            certificateType: 'A1_DIGITAL'
          });
          
          setLastAutomationResult({
            generatedCount: result.extractedCount,
            transmittedCount: result.transmittedCount,
            batchNumber: result.batchNumber
          });

          setAutomationStep(5);
          setAutomationLogs(prev => [
            { 
              timestamp: now(), 
              message: `✅ ${result.summary}`, 
              level: 'success' 
            },
            ...result.logs.map(logMsg => ({
              timestamp: now(),
              message: logMsg,
              level: 'info' as const
            })),
            ...prev
          ]);

          setIsAutomating(false);
          setAutomationStep(0);
          showToast(`Automação concluída: ${result.extractedCount} evento(s) gerados, ${result.transmittedCount} prontos para envio pelo canal oficial.`, 'success');
        }, 800);
      }, 700);
    }, 600);
  };

  // Handle Extraction from Service Order
  const handleExecuteExtraction = () => {
    if (!selectedExtractionOS) return;
    const { eventos, pendencias } = generateESocialFromServiceOrder(selectedExtractionOS, extractionType);

    // As pendências ficam na tela até o usuário fechar: são a lista do que
    // falta cadastrar para o evento poder ser transmitido. Antes esses campos
    // eram preenchidos com dados de exemplo e o evento saía "pronto".
    setExtractionPendencias(pendencias);

    if (eventos.length === 0) {
      showToast(
        pendencias.length > 0
          ? `Nenhum evento gerado: ${pendencias.length} pendência(s) no cadastro.`
          : 'Nenhum evento a gerar: os colaboradores desta OS já possuem evento deste tipo.',
        'error'
      );
      return;
    }

    showToast(
      `${eventos.length} evento(s) ${extractionType} gerado(s) como rascunho a partir do cadastro` +
        (pendencias.length > 0 ? `, com ${pendencias.length} pendência(s) a resolver.` : '. Valide antes de transmitir.'),
      pendencias.length > 0 ? 'error' : 'success'
    );
  };

  // Handle Copy XML / Recibo
  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  // Download XML file
  const handleDownloadXml = (event: ESocialEvent) => {
    const xml = event.xml_content || generateESocialXmlPreview(event);
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event.event_number}_${event.event_type}_${event.worker_registration}.xml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Arquivo XML ${event.event_number}.xml baixado com sucesso.`, 'info');
  };

  return (
    <div id="esocial-module-root" className="min-h-screen bg-fundo text-tinta p-4 md:p-6 lg:p-8 space-y-6">
      
      {/* Feedback Toast
          CANTO-FLUTUANTE: aviso do envio ao eSocial, sai sozinho em 4 s */}
      {toastMessage && (
        <div id="esocial-toast-alert" className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-2xl shadow-2xl flex items-center space-x-3 border transition-all duration-300 ${
          toastMessage.type === 'success' 
            ? 'bg-marca-suave text-marca-escura border-marca-borda' 
            : toastMessage.type === 'error'
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : 'bg-teal-50 text-teal-700 border-teal-700/60'
        }`}>
          {toastMessage.type === 'success' && <CheckCircle2 className="w-5 h-5 text-marca-escura shrink-0" />}
          {toastMessage.type === 'error' && <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0" />}
          {toastMessage.type === 'info' && <ShieldCheck className="w-5 h-5 text-teal-700 shrink-0" />}
          <span className="text-xs md:text-sm font-medium">{toastMessage.message}</span>
        </div>
      )}

      {/* Alertas Automáticos de Vencimento de Exames ASO e Laudos PGR/PCMSO */}
      <SSTDeadlineAlertBanner onNavigate={onNavigate} />

      {/* Seis botoes do mesmo peso disputavam o topo da tela. As duas acoes
          do dia (novo evento e extrair da OS) ficaram no cabecalho; as quatro
          de conferencia entraram em "Mais acoes", que nao esconde nada e
          devolve a hierarquia ao olho. */}
      <CabecalhoDePagina
        eyebrow="eSocial e sinistralidade · leiaute S-1.3, ambiente simulado"
        titulo="Eventos eSocial"
        subtitulo={
          <>
            S-2210 (CAT), S-2220 (ASO), S-2230 (afastamentos) e S-2240 (condições ambientais). O
            sistema prepara o XML e confere os campos; assinatura ICP-Brasil e envio ao Serpro
            ainda são simulados.
            {esocialEvents.length === 0
              ? '  Nenhum evento no lote ainda.'
              : `  ${esocialEvents.length} evento${esocialEvents.length === 1 ? '' : 's'} no lote.`}
          </>
        }
        acoes={
          <>
            <Botao
              id="btn-open-create-modal"
              variante="primario"
              icone={Plus}
              onClick={() => {
                setEditingEvent(null);
                setRetificandoEvent(null);
                setIsCreateModalOpen(true);
              }}
            >
              Novo evento
            </Botao>
            <Botao
              id="btn-extract-from-so"
              icone={Sparkles}
              onClick={() => setIsExtractModalOpen(true)}
            >
              Extrair de OS
            </Botao>
          </>
        }
      />

      {/* Mais acoes: o que era botao de mesmo peso no cabecalho. */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-tinta-3 mr-1">
          Mais ações
        </span>
        <Botao
          id="btn-run-esocial-automation-job"
          icone={Zap}
          onClick={handleExecuteAutomation}
          desabilitado={isAutomating}
          title="Varre as OS e gera os eventos eSocial. A assinatura e o envio ao Serpro não são feitos pelo sistema."
        >
          {isAutomating ? 'Automação em execução…' : 'Executar automação'}
        </Botao>
        <Botao
          id="btn-open-esocial-pdf-report"
          icone={Printer}
          onClick={() => {
            setSelectedPdfEvent(null);
            setIsPdfModalOpen(true);
          }}
          title="Relatórios em PDF para conferência individual ou em massa dos eventos"
        >
          Relatórios em PDF
        </Botao>
        <Botao
          id="btn-run-esocial-tests"
          icone={Play}
          onClick={handleRunTests}
          desabilitado={isRunningTests}
        >
          {isRunningTests ? 'Executando testes…' : 'Testes automatizados'}
        </Botao>
        {onNavigate && (
          <Botao
            id="btn-nav-to-sst-engineering"
            icone={HardHat}
            onClick={() => onNavigate('sst-engineering')}
          >
            PGR e PCMSO
          </Botao>
        )}
      </div>

      {/* Bento Grid: Metric KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-superficie border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">Total Eventos</span>
            <FileCode2 className="w-4 h-4 text-tinta-2" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-tinta tracking-tight">{stats.total}</span>
            <span className="text-[11px] text-tinta-2 font-mono">100% registros</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-superficie border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-marca-escura uppercase tracking-wider">Com recibo registrado</span>
            <CheckCircle2 className="w-4 h-4 text-marca-escura" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-marca-escura tracking-tight">{stats.success}</span>
            <span className="text-[11px] text-marca-escura font-medium">Enviados pelo canal oficial</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-superficie border border-teal-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-teal-700 uppercase tracking-wider">Prontos p/ Envio</span>
            <Send className="w-4 h-4 text-teal-700" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-teal-700 tracking-tight">{stats.ready}</span>
            <span className="text-[11px] text-teal-700 font-medium">Campos conferidos · não assinados</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-superficie border border-rose-200 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider">Inconsistências / Erro</span>
            <AlertTriangle className="w-4 h-4 text-rose-700" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-rose-700 tracking-tight">{stats.rejected}</span>
            <span className="text-[11px] text-rose-700 font-medium">Requer Correção</span>
          </div>
        </div>

        <div className="col-span-2 md:col-span-4 lg:col-span-1 p-4 rounded-2xl bg-superficie border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">Distribuição SST</span>
            <Layers className="w-4 h-4 text-tinta-2" />
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1 text-center">
            <div className="bg-fundo p-1 rounded-lg">
              <span className="block text-[11px] text-amber-700 font-bold">2240</span>
              <span className="text-xs font-bold text-tinta">{stats.s2240Count}</span>
            </div>
            <div className="bg-fundo p-1 rounded-lg">
              <span className="block text-[11px] text-teal-700 font-bold">2220</span>
              <span className="text-xs font-bold text-tinta">{stats.s2220Count}</span>
            </div>
            <div className="bg-fundo p-1 rounded-lg">
              <span className="block text-[11px] text-rose-700 font-bold">2210</span>
              <span className="text-xs font-bold text-tinta">{stats.s2210Count}</span>
            </div>
            <div className="bg-fundo p-1 rounded-lg">
              <span className="block text-[11px] text-teal-700 font-bold">3000</span>
              <span className="text-xs font-bold text-tinta">{stats.s3000Count}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs Header */}
      <div className="flex items-center justify-between border-b border-borda overflow-x-auto">
        <div className="flex space-x-1 sm:space-x-2 min-w-max">
          <button
            id="tab-btn-automation"
            onClick={() => setActiveTab('automation')}
            className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs font-bold border-b-2 transition ${
              activeTab === 'automation'
                ? 'border-marca-borda text-marca-escura bg-marca-suave'
                : 'border-transparent text-tinta-2 hover:text-tinta hover:border-borda'
            }`}
          >
            <Bot className="w-4 h-4 text-marca-escura" />
            <span>Robô de Automação</span>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-marca opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-marca"></span>
            </span>
          </button>

          <button
            id="tab-btn-events"
            onClick={() => setActiveTab('events')}
            className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition ${
              activeTab === 'events'
                ? 'border-marca-borda text-marca-escura bg-marca-suave'
                : 'border-transparent text-tinta-2 hover:text-tinta hover:border-borda'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Eventos eSocial</span>
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-superficie-2 text-tinta font-mono">
              {esocialEvents.length}
            </span>
          </button>

          <button
            id="tab-btn-batches"
            onClick={() => setActiveTab('batches')}
            className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition ${
              activeTab === 'batches'
                ? 'border-marca-borda text-marca-escura bg-marca-suave'
                : 'border-transparent text-tinta-2 hover:text-tinta hover:border-borda'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Lotes & Protocolos</span>
            <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-superficie-2 text-tinta font-mono">
              {esocialBatches.length}
            </span>
          </button>

          <button
            id="tab-btn-extractor"
            onClick={() => setActiveTab('extractor')}
            className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition ${
              activeTab === 'extractor'
                ? 'border-marca-borda text-marca-escura bg-marca-suave'
                : 'border-transparent text-tinta-2 hover:text-tinta hover:border-borda'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-700" />
            <span>Assistente PGR/PCMSO</span>
          </button>

          <button
            id="tab-btn-tests"
            onClick={() => setActiveTab('tests')}
            className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition ${
              activeTab === 'tests'
                ? 'border-marca-borda text-marca-escura bg-marca-suave'
                : 'border-transparent text-tinta-2 hover:text-tinta hover:border-borda'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Testes</span>
            {testResults && (
              <span className={`px-1.5 py-0.5 rounded-full text-[11px] font-mono ${
                testResults.failed === 0 ? 'bg-marca-suave text-marca-escura' : 'bg-rose-950 text-white'
              }`}>
                {testResults.passed}/{testResults.results.length}
              </span>
            )}
          </button>

          <button
            id="tab-btn-config"
            onClick={() => setActiveTab('config')}
            className={`flex items-center space-x-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition ${
              activeTab === 'config'
                ? 'border-teal-500 text-teal-800 bg-teal-500/10 font-bold'
                : 'border-transparent text-tinta-2 hover:text-tinta hover:border-borda'
            }`}
          >
            <Settings2 className="w-4 h-4 text-teal-700" />
            <span>Configurações & Certificado A1</span>
          </button>
        </div>

        {selectedEventIds.length > 0 && activeTab === 'events' && (
          <div className="flex items-center space-x-2.5 pb-2">
            <span className="text-xs text-marca-escura font-medium">
              {selectedEventIds.length} selecionado(s)
            </span>
            <button
              id="btn-open-batch-transmission"
              onClick={() => setIsBatchModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition shadow-md"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Transmitir Lote ({selectedEventIds.length})</span>
            </button>
          </div>
        )}
      </div>

      {/* TAB 0: ROBÔ DE AUTOMAÇÃO ESOCIAL SST */}
      {activeTab === 'automation' && (
        <div className="space-y-6">
          {/* Automation Robot Header Banner */}
          <div className="bg-superficie p-6 rounded-3xl border border-borda shadow-sm relative overflow-hidden">
            
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <div className="p-3 rounded-2xl bg-marca-suave text-marca-escura border border-marca-borda shadow-inner">
                    <Bot className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h2 className="text-xl font-bold text-tinta tracking-tight">Robô Autônomo eSocial SST</h2>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-marca-suave text-marca-escura border border-marca-borda flex items-center space-x-1">
                        <span className="w-2 h-2 rounded-full bg-marca animate-pulse"></span>
                        <span>SEM ENVIO AUTOMÁTICO</span>
                      </span>
                    </div>
                    <p className="text-xs text-tinta">
                      Geração dos eventos e conferência dos campos do leiaute S-1.3. Sem validação contra o XSD, sem assinatura e sem transmissão.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-tinta-2 pt-1 font-mono">
                  <div className="flex items-center space-x-1.5 text-tinta">
                    <CheckCheck className="w-4 h-4 text-marca-escura" />
                    <span>Validação contra o XSD: <strong>não feita</strong></span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-tinta">
                    <Lock className="w-4 h-4 text-marca-escura" />
                    <span>Certificado: <strong>não configurado</strong></span>
                  </div>
                  <div className="flex items-center space-x-1.5 text-tinta">
                    <Smartphone className="w-4 h-4 text-marca-escura" />
                    <span>Notificações: <strong>WhatsApp / E-mail Ativo</strong></span>
                  </div>
                </div>
              </div>

              {/* Run Automation Trigger Action */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  id="btn-run-full-automation"
                  onClick={handleExecuteAutomation}
                  disabled={isAutomating}
                  className={`flex items-center justify-center space-x-3 px-6 py-3.5 rounded-2xl font-bold text-sm text-tinta transition-all duration-300 shadow-xl touch-manipulation ${
                    isAutomating
                      ? 'bg-superficie-2 text-tinta-2 border border-borda cursor-not-allowed'
                      : 'bg-marca border border-marca-escura hover:scale-[1.02] active:scale-95'
                  }`}
                >
                  <Zap className={`w-5 h-5 text-amber-700 ${isAutomating ? 'animate-bounce' : 'fill-amber-300'}`} />
                  <span>{isAutomating ? 'Processando Automação...' : 'Executar Automação Agora'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Automation Pipeline Progress */}
          <div className="p-6 rounded-2xl bg-superficie border border-borda space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Workflow className="w-4 h-4 text-marca-escura" />
                <h3 className="text-sm font-bold text-tinta uppercase tracking-wider">Pipeline de Automação Contínua</h3>
              </div>
              <span className="text-xs text-tinta-2 font-mono">
                {isAutomating ? `Etapa ${automationStep} de 5` : 'Aguardando próximo ciclo ou disparo manual'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {[
                { step: 1, title: '1. Varredura de OSs', desc: 'Scan de ASOs e Laudos PGR/LTCAT', icon: Search },
                { step: 2, title: '2. Mapeamento SST', desc: 'Fatores Tabela 24 & Riscos', icon: FileCode2 },
                { step: 3, title: '3. Conferência de campos', desc: 'Leiaute S-1.3 (sem XSD)', icon: ShieldCheck },
                { step: 4, title: '4. Assinatura & Envio', desc: 'Simulado (sem certificado)', icon: Send },
                { step: 5, title: '5. Recibos & WhatsApp', desc: 'Protocolo ao RH do Cliente', icon: MessageSquare }
              ].map((item) => {
                const Icon = item.icon;
                const isCurrent = isAutomating && automationStep === item.step;
                const isPassed = isAutomating && automationStep > item.step;

                return (
                  <div
                    key={item.step}
                    className={`p-4 rounded-xl border transition-all duration-300 flex flex-col justify-between ${
                      isCurrent
                        ? 'bg-marca-suave border-marca-borda shadow-sm scale-[1.03]'
                        : isPassed
                        ? 'bg-marca-suave border-marca-borda text-marca-escura'
                        : 'bg-fundo border-borda text-tinta-2'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-[11px] font-bold uppercase tracking-wider ${isCurrent ? 'text-marca-escura font-mono animate-pulse' : 'text-tinta-2'}`}>
                        {item.title}
                      </span>
                      <Icon className={`w-4 h-4 ${isCurrent ? 'text-marca-escura animate-spin' : isPassed ? 'text-marca-escura' : 'text-tinta-2'}`} />
                    </div>
                    <p className="text-[11px] text-tinta">{item.desc}</p>
                    <div className="mt-3 h-1.5 w-full bg-superficie rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-500 ${
                          isPassed || isCurrent ? 'bg-marca w-full' : 'w-0'
                        }`} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Configuration Matrix & Execution Telemetry Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Automation Triggers & Rules Settings */}
            <div className="lg:col-span-6 p-6 rounded-2xl bg-superficie border border-borda space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-borda">
                <div className="flex items-center space-x-2">
                  <Settings2 className="w-4 h-4 text-marca-escura" />
                  <h3 className="text-sm font-bold text-tinta uppercase tracking-wider">Regras & Gatilhos Inteligentes</h3>
                </div>
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-marca-suave text-marca-escura border border-marca-borda font-mono">
                  Tempo Real
                </span>
              </div>

              <div className="space-y-3">
                {[
                  { key: 'autoScanOS', label: 'Varredura Automática de Ordens de Serviço (OSs Concluídas)', desc: 'Gera eventos ao finalizar atendimentos técnicos ou emitir ASOs' },
                  { key: 'autoGenerateS2220', label: 'Gatilho S-2220 (Monitoramento da Saúde / ASO)', desc: 'Extrai exames clínicos, complementares e CRM do médico coordenador' },
                  { key: 'autoGenerateS2240', label: 'Gatilho S-2240 (Condições Ambientais do Trabalho)', desc: 'Mapeia agentes nocivos da Tabela 24, EPI/EPC e responsável técnico' },
                  { key: 'autoValidateXSD', label: 'Conferência Prévia dos Campos do Leiaute', desc: 'Retém eventos com campo obrigatório vazio ou CPF inválido. Não valida contra o XSD.' },
                  { key: 'autoSignA1', label: 'Assinatura Digital Automática com Certificado A1', desc: 'O eSocial exige XMLDSig com certificado A1. Ainda não implementado: a etapa é simulada.' },
                  { key: 'autoTransmitSerpro', label: 'Transmissão em Lote para o WebService Serpro', desc: 'Envio real ao WebService ainda não implementado: os recibos gerados são simulados' },
                  { key: 'autoNotifyWhatsApp', label: 'Notificação Automática do RH via WhatsApp', desc: 'Envia número de protocolo, data e link do recibo em PDF para o cliente' }
                ].map((item) => {
                  const isChecked = automationSettings[item.key as keyof typeof automationSettings];

                  return (
                    <div 
                      key={item.key}
                      onClick={() => setAutomationSettings(prev => ({ ...prev, [item.key]: !prev[item.key as keyof typeof automationSettings] }))}
                      className="p-3 rounded-xl bg-fundo border border-borda hover:border-borda transition flex items-center justify-between cursor-pointer group"
                    >
                      <div className="pr-4">
                        <div className="text-xs font-semibold text-tinta group-hover:text-marca-escura transition">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-tinta-2 mt-0.5">
                          {item.desc}
                        </div>
                      </div>

                      <div className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 ease-in-out shrink-0 ${
                        isChecked ? 'bg-marca' : 'bg-superficie-2'
                      }`}>
                        <div className={`w-4 h-4 rounded-full bg-white transition-transform duration-200 ease-in-out ${
                          isChecked ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Robot Execution Console & Audit Feed */}
            <div className="lg:col-span-6 p-6 rounded-2xl bg-superficie border border-borda flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-borda">
                  <div className="flex items-center space-x-2">
                    <Activity className="w-4 h-4 text-marca-escura" />
                    <h3 className="text-sm font-bold text-tinta uppercase tracking-wider">Console de Telemetria e Logs ao Vivo</h3>
                  </div>
                  <button
                    onClick={() => setAutomationLogs([{ timestamp: new Date().toLocaleTimeString('pt-BR'), message: 'Console de telemetria limpo.', level: 'info' }])}
                    className="text-[11px] text-tinta-2 hover:text-tinta transition font-mono"
                  >
                    Limpar Logs
                  </button>
                </div>

                {/* Console Window */}
                <div className="mt-3 p-4 rounded-xl bg-fundo border border-borda font-mono text-xs text-tinta space-y-2 h-72 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800">
                  {automationLogs.map((log, index) => (
                    <div key={index} className="flex items-start space-x-2 text-[11px] leading-relaxed">
                      <span className="text-tinta-2 shrink-0 select-none">[{log.timestamp}]</span>
                      <span className={
                        log.level === 'success' 
                          ? 'text-marca-escura font-semibold' 
                          : log.level === 'warning'
                          ? 'text-amber-700'
                          : 'text-tinta'
                      }>
                        {log.message}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Last Automation Stats Card */}
              {lastAutomationResult && (
                <div className="p-4 rounded-xl bg-marca-suave border border-marca-borda flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-marca-escura">Última execução</div>
                    <div className="text-[11px] text-tinta mt-0.5">
                      Lote <strong>{lastAutomationResult.batchNumber || 'SERPRO-AUTO'}</strong> montado com {lastAutomationResult.transmittedCount} evento(s) prontos para envio.
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('batches')}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-marca-escura hover:opacity-90 text-white text-xs font-semibold transition"
                  >
                    <span>Ver Lotes</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: EVENTS LIST & CRUD */}
      {activeTab === 'events' && (
        <div className="space-y-4">
          
          {/* Filters Bar */}
          <div className="p-3.5 rounded-2xl bg-superficie border border-borda flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-tinta-2" />
              <input
                id="input-esocial-search"
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Buscar por colaborador, CPF, matrícula ou recibo de entrega..."
                className="w-full pl-10 pr-4 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta placeholder-tinta-3 focus:outline-none focus:border-marca-escura"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                id="filter-esocial-type"
                value={filterType}
                onChange={e => setFilterType(e.target.value)}
                className="px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-marca-escura"
              >
                <option value="ALL">Todos os Tipos</option>
                <option value="S-2240">S-2240 (Condições Ambientais)</option>
                <option value="S-2220">S-2220 (Monitoramento Saúde / ASO)</option>
                <option value="S-2210">S-2210 (Comunicação Acidente CAT)</option>
                <option value="S-3000">S-3000 (Exclusão de Evento)</option>
              </select>

              <select
                id="filter-esocial-status"
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-marca-escura"
              >
                <option value="ALL">Todos os Status</option>
                <option value="SUCCESS">Transmitido com Sucesso (Recibo)</option>
                <option value="READY_TO_SEND">Pronto p/ Envio (Validado)</option>
                <option value="DRAFT">Rascunho</option>
                <option value="REJECTED">Inconsistente / Rejeitado</option>
              </select>

              <select
                id="filter-esocial-client"
                value={filterClient}
                onChange={e => setFilterClient(e.target.value)}
                className="px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-marca-escura max-w-[200px] truncate"
              >
                <option value="ALL">Todas as Empresas</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.trade_name || c.legal_name}</option>
                ))}
              </select>

              <button
                id="btn-export-esocial-table-pdf"
                onClick={() => {
                  if (filteredEvents.length === 0) {
                    showToast('Nenhum evento para exportar nos filtros selecionados.', 'error');
                    return;
                  }
                  exportESocialEventLogsPdf({
                    organization,
                    clients,
                    events: filteredEvents,
                    filterType,
                    filterStatus
                  });
                  showToast(`Relatório PDF com ${filteredEvents.length} eventos baixado com sucesso.`, 'success');
                }}
                className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-superficie-2 hover:bg-superficie-3 text-tinta border border-borda text-xs font-semibold transition shadow-sm"
                title="Exportar tabela de eventos filtrados diretamente em arquivo PDF vetorial"
              >
                <Download className="w-3.5 h-3.5 text-marca-escura" />
                <span>Exportar PDF ({filteredEvents.length})</span>
              </button>
            </div>
          </div>

          {/* Events Table Container */}
          <div className="rounded-2xl bg-superficie border border-borda overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-borda bg-fundo text-tinta-2 uppercase tracking-wider font-semibold text-[11px]">
                    <th className="p-3.5 w-10 text-center">
                      <input
                        id="checkbox-select-all-events"
                        type="checkbox"
                        checked={filteredEvents.length > 0 && selectedEventIds.length === filteredEvents.length}
                        onChange={handleSelectAll}
                        className="rounded border-borda bg-superficie text-marca-escura focus:ring-marca-escura"
                      />
                    </th>
                    <th className="p-3.5">Evento & Tipo</th>
                    <th className="p-3.5">Trabalhador & Matrícula</th>
                    <th className="p-3.5">Empresa Cliente</th>
                    <th className="p-3.5">Dados Principais</th>
                    <th className="p-3.5">Status & Recibo</th>
                    <th className="p-3.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borda text-tinta">
                  {filteredEvents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-tinta-2">
                        <FileCode2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p className="text-sm font-medium">Nenhum evento eSocial encontrado para os filtros selecionados.</p>
                        <p className="text-xs text-tinta-2 mt-1">Crie um novo evento manual ou extraia automaticamente de uma OS do PGR/PCMSO.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredEvents.map(evt => {
                      const client = clients.find(c => c.id === evt.client_id);
                      const isSelected = selectedEventIds.includes(evt.id);

                      return (
                        <tr 
                          key={evt.id}
                          className={`hover:bg-superficie-2 transition-colors ${
                            isSelected ? 'bg-marca-suave' : ''
                          }`}
                        >
                          <td className="p-3.5 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(evt.id)}
                              className="rounded border-borda bg-superficie text-marca-escura focus:ring-marca-escura"
                            />
                          </td>

                          {/* Event Number & Type Badge */}
                          <td className="p-3.5 font-mono">
                            <div className="flex items-center space-x-2">
                              <span className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                                evt.event_type === 'S-2240'
                                  ? 'bg-amber-500/20 text-amber-800 border border-amber-500/30'
                                  : evt.event_type === 'S-2220'
                                  ? 'bg-teal-500/20 text-teal-800 border border-teal-500/30'
                                  : evt.event_type === 'S-2210'
                                  ? 'bg-rose-500/20 text-rose-800 border border-rose-500/30'
                                  : 'bg-teal-500/20 text-teal-800 border border-teal-500/30'
                              }`}>
                                {evt.event_type}
                              </span>
                              <span className="font-semibold text-tinta text-[11px]">{evt.event_number}</span>
                            </div>
                            <span className="text-[11px] text-tinta-2 block mt-0.5">
                              {evt.event_type === 'S-2240' && 'Condições Ambientais'}
                              {evt.event_type === 'S-2220' && 'Monitoramento Saúde (ASO)'}
                              {evt.event_type === 'S-2210' && 'Comunicação Acidente (CAT)'}
                              {evt.event_type === 'S-3000' && 'Exclusão de Evento'}
                            </span>
                            {evt.is_rectification && (
                              <span
                                className="text-[11px] font-semibold text-amber-700 block mt-0.5 truncate max-w-[180px]"
                                title={evt.rectified_receipt_number}
                              >
                                Retificação de {evt.rectified_receipt_number || '(recibo não informado)'}
                              </span>
                            )}
                          </td>

                          {/* Worker Details */}
                          <td className="p-3.5">
                            <div className="font-medium text-tinta">{evt.worker_name}</div>
                            <div className="text-[11px] text-tinta-2 font-mono">
                              CPF: {evt.worker_cpf} • Mat: {evt.worker_registration}
                            </div>
                            <div className="text-[11px] text-tinta-2">
                              CBO {evt.worker_cbo}: {evt.worker_role}
                            </div>
                          </td>

                          {/* Client */}
                          <td className="p-3.5">
                            <div className="text-tinta font-medium truncate max-w-[160px]">
                              {client?.trade_name || client?.legal_name || 'Cliente PrevSafe'}
                            </div>
                            <div className="text-[11px] text-tinta-2 font-mono">
                              {client?.document_number || 'CNPJ não informado'}
                            </div>
                          </td>

                          {/* Dynamic Payload Summary */}
                          <td className="p-3.5">
                            {evt.event_type === 'S-2240' && (
                              <div className="text-[11px] text-tinta space-y-0.5">
                                <div><span className="text-tinta-2">Riscos:</span> {evt.ambient_data?.ambient_risks.length || 0} cadastrado(s)</div>
                                <div className="text-tinta-2 text-[11px] truncate max-w-[200px]">
                                  {evt.ambient_data?.ambient_risks.map(r => r.description).join(', ')}
                                </div>
                              </div>
                            )}

                            {evt.event_type === 'S-2220' && (
                              <div className="text-[11px] text-tinta space-y-0.5">
                                <div>
                                  <span className="text-tinta-2">Tipo:</span> {evt.aso_data?.aso_type} • <span className={`font-semibold ${evt.aso_data?.result === 'APTO' ? 'text-marca-escura' : 'text-rose-700'}`}>{evt.aso_data?.result}</span>
                                </div>
                                <div className="text-[11px] text-tinta-2">
                                  {evt.aso_data?.physician_name} ({evt.aso_data?.physician_crm})
                                </div>
                                {(evt.aso_data?.exams_list || []).length === 0 && (
                                  <div className="text-[11px] font-semibold text-amber-700">
                                    Pendente: sem exames do ASO (MOS S-2220, item 1.5)
                                  </div>
                                )}
                              </div>
                            )}

                            {evt.event_type === 'S-2210' && (
                              <div className="text-[11px] text-tinta space-y-0.5">
                                <div><span className="text-tinta-2">Tipo CAT:</span> {evt.cat_data?.cat_type} • CID: {evt.cat_data?.cid_code?.split(' ')[0]}</div>
                                <div className="text-[11px] text-tinta-2 truncate max-w-[200px]">
                                  Parte: {evt.cat_data?.body_part} ({evt.cat_data?.days_away} dias afast.)
                                </div>
                              </div>
                            )}

                            {evt.event_type === 'S-3000' && (
                              <div className="text-[11px] text-tinta space-y-0.5">
                                <div><span className="text-tinta-2">Alvo:</span> {evt.exclusion_data?.target_event_type}</div>
                                <div className="text-[11px] text-teal-700 font-mono truncate max-w-[200px]">
                                  Recibo: {evt.exclusion_data?.target_receipt_number}
                                </div>
                              </div>
                            )}
                          </td>

                          {/* Status & Receipt */}
                          <td className="p-3.5">
                            {evt.status === 'SUCCESS' && (
                              <div>
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-marca-suave text-marca-escura border border-marca-borda">
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Transmitido (201)</span>
                                </span>
                                <span className="block text-[11px] text-tinta-2 font-mono mt-1 truncate max-w-[150px]" title={evt.receipt_number}>
                                  Recibo: {evt.receipt_number?.substring(0, 18)}...
                                </span>
                              </div>
                            )}

                            {evt.status === 'READY_TO_SEND' && (
                              <div>
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/20 text-teal-800 border border-teal-500/30">
                                  <Send className="w-3 h-3" />
                                  <span>Pronto p/ Envio</span>
                                </span>
                                <span className="block text-[11px] text-tinta-2 mt-0.5">Campos conferidos · não assinado</span>
                              </div>
                            )}

                            {evt.status === 'DRAFT' && (
                              <div>
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-superficie-2 text-tinta-2 border border-borda">
                                  <Clock className="w-3 h-3" />
                                  <span>Rascunho</span>
                                </span>
                              </div>
                            )}

                            {evt.status === 'REJECTED' && (
                              <div>
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/20 text-rose-800 border border-rose-500/30">
                                  <AlertTriangle className="w-3 h-3" />
                                  <span>Rejeitado / Erro</span>
                                </span>
                                <span className="block text-[11px] text-rose-700 mt-0.5 truncate max-w-[160px]" title={evt.validation_errors?.[0] || evt.return_message}>
                                  {evt.validation_errors?.[0] || evt.return_message}
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Row Actions */}
                          <td className="p-3.5 text-right">
                            <div className="flex items-center justify-end space-x-1.5">
                              
                              {/* View XML / Receipt */}
                              <button
                                id={`btn-view-xml-${evt.id}`}
                                onClick={() => {
                                  setXmlModalEvent(evt);
                                  setXmlActiveTab('xml');
                                }}
                                title="Visualizar XML e Recibo"
                                className="p-1.5 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-tinta hover:text-tinta transition"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* PDF Report Export (S-2210, S-2220, S-2230, S-2240) */}
                              <button
                                id={`btn-pdf-${evt.id}`}
                                onClick={() => {
                                  setSelectedPdfEvent(evt);
                                  setIsPdfModalOpen(true);
                                }}
                                title="Gerar Espelho / Relatório PDF deste Evento SST"
                                className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 transition border border-teal-200"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>

                              {/* Validate Action */}
                              {evt.status !== 'SUCCESS' && (
                                <button
                                  id={`btn-validate-${evt.id}`}
                                  onClick={() => handleValidateSingle(evt.id)}
                                  title="Conferir os campos do leiaute (não valida contra o XSD)"
                                  className="p-1.5 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-teal-700 hover:text-teal-800 transition"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Transmit Action */}
                              {evt.status !== 'SUCCESS' && (
                                <button
                                  id={`btn-transmit-${evt.id}`}
                                  onClick={() => handleTransmitSingle(evt.id)}
                                  title="Montar o XML e conferir os campos (o envio é feito no canal oficial)"
                                  className="p-1.5 rounded-lg bg-marca-suave hover:bg-marca-borda text-marca-escura transition shadow-sm"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Registrar o recibo devolvido pelo eSocial */}
                              {evt.status !== 'SUCCESS' && evt.status !== 'DRAFT' && (
                                <button
                                  id={`btn-recibo-${evt.id}`}
                                  onClick={() => setEventoDoRecibo(evt)}
                                  title="Registrar o recibo devolvido pelo eSocial após o envio no canal oficial"
                                  className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 transition"
                                >
                                  <FileCheck2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Edit Event */}
                              {evt.status !== 'SUCCESS' && (
                                <button
                                  id={`btn-edit-${evt.id}`}
                                  onClick={() => {
                                    setEditingEvent(evt);
                                    setRetificandoEvent(null);
                                    setIsCreateModalOpen(true);
                                  }}
                                  title="Editar Dados do Evento"
                                  className="p-1.5 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-tinta hover:text-tinta transition"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Retificacao de evento transmitido (MOS Cap. I,
                                  item 15.2): corrigir e retificar, nao excluir
                                  e reenviar - a exclusao perde o prazo original.
                                  O S-3000 nao se retifica: ele mesmo e a exclusao. */}
                              {/* S-2230 fora: o formulario nao tem secao de afastamento e
                                  salvaria a retificacao sem absence_data. O XML ja suporta;
                                  falta a tela. */}
                              {evt.status === 'SUCCESS' && evt.event_type !== 'S-3000' && evt.event_type !== 'S-2230' && (
                                <button
                                  id={`btn-retificar-${evt.id}`}
                                  onClick={() => {
                                    if (!evt.receipt_number) {
                                      alert(
                                        'Este evento consta como transmitido, mas sem o recibo registrado. ' +
                                        'A retificação precisa citar o número do recibo do evento original ' +
                                        '(nrRecibo): registre o recibo antes de retificar.'
                                      );
                                      return;
                                    }
                                    setEditingEvent(null);
                                    setRetificandoEvent(evt);
                                    setIsCreateModalOpen(true);
                                  }}
                                  title="Retificar este evento (novo rascunho com indRetif=2 e o recibo do original)"
                                  className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition border border-amber-200"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Exclusion S-3000 if Transmitted */}
                              {evt.status === 'SUCCESS' && evt.event_type !== 'S-3000' && (
                                <button
                                  id={`btn-exclude-s3000-${evt.id}`}
                                  onClick={() => {
                                    const reason = prompt('Informe a justificativa legal para exclusão deste evento no eSocial (S-3000):', 'Retificação cadastral ou exclusão de vínculo cancelado.');
                                    if (reason) {
                                      const s3000 = generateExclusionEventS3000(evt.id, reason);
                                      showToast(`Evento de exclusão ${s3000.event_number} (S-3000) gerado para o recibo ${evt.receipt_number}!`, 'success');
                                    }
                                  }}
                                  title="Gerar Evento de Exclusão S-3000"
                                  className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 transition border border-teal-200"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Delete Draft/Rejected */}
                              {evt.status !== 'SUCCESS' && (
                                <button
                                  id={`btn-delete-${evt.id}`}
                                  onClick={() => {
                                    if (confirm(`Confirma a exclusão do evento ${evt.event_number} (${evt.worker_name})?`)) {
                                      deleteESocialEvent(evt.id);
                                      showToast('Evento excluído com sucesso.', 'info');
                                    }
                                  }}
                                  title="Excluir Registro"
                                  className="p-1.5 rounded-lg bg-superficie-2 hover:bg-rose-50 text-tinta-2 hover:text-rose-700 transition"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}

                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BATCHES & PROTOCOLS */}
      {activeTab === 'batches' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-superficie border border-borda flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-tinta">Lotes de Transmissão WebService eSocial</h2>
              <p className="text-xs text-tinta-2">
                Histórico dos lotes montados no sistema. Um lote montado não foi enviado: o envio é feito no canal oficial do eSocial, e o recibo de cada evento se registra na lista acima.
              </p>
            </div>
            <button
              onClick={() => {
                showToast('Consulta de status no Serpro ainda não disponível. Exibindo os lotes registrados localmente.', 'info');
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sincronizar Protocolos</span>
            </button>
          </div>

          <div className="rounded-2xl bg-superficie border border-borda overflow-x-auto shadow-sm">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-borda bg-fundo text-tinta-2 uppercase tracking-wider font-semibold text-[11px]">
                  <th className="p-3.5">Número do Lote</th>
                  <th className="p-3.5">Protocolo WebService</th>
                  <th className="p-3.5">Certificado Utilizado</th>
                  <th className="p-3.5">Eventos Contidos</th>
                  <th className="p-3.5">Data de Envio</th>
                  <th className="p-3.5">Status Retorno</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borda text-tinta">
                {esocialBatches.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-tinta-2">
                      Nenhum lote de transmissão registrado até o momento.
                    </td>
                  </tr>
                ) : (
                  esocialBatches.map(b => (
                    <tr key={b.id} className="hover:bg-superficie-2">
                      <td className="p-3.5 font-mono font-bold text-marca-escura">{b.batch_number}</td>
                      <td className="p-3.5 font-mono text-tinta">{b.protocol_number}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-superficie-2 text-tinta border border-borda">
                          {b.certificate_type === 'A1_DIGITAL' ? 'A1 (Nuvem)' : 'A3 (Token)'}
                        </span>
                      </td>
                      <td className="p-3.5 font-medium">
                        {b.events_count} evento(s) ({b.success_count} sucesso, {b.error_count} erro)
                      </td>
                      <td className="p-3.5 text-tinta-2">
                        {new Date(b.created_at).toLocaleString('pt-BR')}
                      </td>
                      <td className="p-3.5">
                        <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          b.status === 'SUCESSO_TOTAL'
                            ? 'bg-marca-suave text-marca-escura border border-marca-borda'
                            : 'bg-amber-500/20 text-amber-800 border border-amber-500/30'
                        }`}>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{b.status === 'SUCESSO_TOTAL' ? 'Processado com Sucesso' : 'Sucesso Parcial'}</span>
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: EXTRACTOR PGR/PCMSO */}
      {activeTab === 'extractor' && (
        <div className="space-y-4">
          <div className="p-6 rounded-2xl bg-superficie border border-borda space-y-4">
            <div className="max-w-2xl">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-800 text-xs font-semibold border border-amber-500/20 mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Automação de Engenharia SST</span>
              </div>
              <h2 className="text-xl font-bold text-tinta">Assistente Automático de Extração eSocial</h2>
              <p className="text-xs text-tinta-2 mt-1">
                Converta relatórios técnicos do PGR (NR-01), LTCAT (NR-15/16) ou PCMSO (NR-07) em eventos oficiais estruturados do eSocial com 1 clique, sem retrabalho de digitação.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-borda">
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-tinta uppercase">
                  1. Selecione a Ordem de Serviço (OS) de Origem
                </label>
                <select
                  value={selectedExtractionOS}
                  onChange={e => setSelectedExtractionOS(e.target.value)}
                  className="w-full p-3 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-marca-escura"
                >
                  {serviceOrders.map(so => {
                    const client = clients.find(c => c.id === so.client_id);
                    return (
                      <option key={so.id} value={so.id}>
                        {so.os_number} - {so.title} ({client?.trade_name || client?.legal_name || 'Cliente'})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-tinta uppercase">
                  2. Tipo de Evento a Gerar
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setExtractionType('S-2240')}
                    className={`p-3 rounded-xl border text-left transition ${
                      extractionType === 'S-2240'
                        ? 'bg-amber-50 border-amber-200 text-amber-700'
                        : 'bg-fundo border-borda text-tinta-2 hover:border-borda'
                    }`}
                  >
                    <div className="font-bold text-xs">S-2240</div>
                    <div className="text-[11px] opacity-80">Condições Ambientais (PGR/LTCAT)</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExtractionType('S-2220')}
                    className={`p-3 rounded-xl border text-left transition ${
                      extractionType === 'S-2220'
                        ? 'bg-teal-50 border-teal-500/50 text-teal-700'
                        : 'bg-fundo border-borda text-tinta-2 hover:border-borda'
                    }`}
                  >
                    <div className="font-bold text-xs">S-2220</div>
                    <div className="text-[11px] opacity-80">Monitoramento da Saúde (PCMSO/ASO)</div>
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                onClick={handleExecuteExtraction}
                className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-marca-escura hover:opacity-90 text-white text-xs font-semibold transition shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>Processar Extração e Gerar Evento</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUTOMATED TEST SUITE & XSD VALIDATOR */}
      {activeTab === 'tests' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-superficie border border-borda flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-tinta">Suíte de Testes Automatizados eSocial & Regras de Negócio</h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/20 text-teal-800 border border-teal-500/30">
                  eSocial End-to-End Runner
                </span>
              </div>
              <p className="text-xs text-tinta-2 mt-1">
                Confere a montagem dos XML no leiaute S-1.3, a Tabela 24 e os registros de CRM/CREA. Não valida contra o XSD, não assina e não transmite.
              </p>
            </div>

            <button
              onClick={handleRunTests}
              disabled={isRunningTests}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition shadow-md shrink-0"
            >
              <Play className={`w-3.5 h-3.5 ${isRunningTests ? 'animate-spin' : ''}`} />
              <span>{isRunningTests ? 'Executando Testes...' : 'Reexecutar Bateria Completa'}</span>
            </button>
          </div>

          {testResults ? (
            <div className="space-y-3">
              {/* Summary Card */}
              <div className={`p-4 rounded-2xl border flex items-center justify-between ${
                testResults.failed === 0 
                  ? 'bg-marca-suave border-marca-borda text-marca-escura' 
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}>
                <div className="flex items-center space-x-3">
                  {testResults.failed === 0 ? (
                    <CheckCircle2 className="w-6 h-6 text-marca-escura" />
                  ) : (
                    <AlertTriangle className="w-6 h-6 text-rose-700" />
                  )}
                  <div>
                    <h3 className="font-bold text-sm">
                      {testResults.failed === 0 ? 'Todos os Testes de Conformidade eSocial Foram Aprovados!' : 'Foram encontradas inconsistências na validação eSocial.'}
                    </h3>
                    <p className="text-xs opacity-80">
                      Total de asserções executadas: {testResults.results.length} • Aprovados: {testResults.passed} • Falhas: {testResults.failed}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono px-3 py-1 rounded-full bg-superficie border border-borda">
                  Taxa de Sucesso: {Math.round((testResults.passed / testResults.results.length) * 100)}%
                </span>
              </div>

              {/* Individual Assertions */}
              <div className="space-y-2.5">
                {testResults.results.map((res, i) => (
                  <div 
                    key={i}
                    className={`p-3.5 rounded-xl border flex items-start justify-between space-x-3 ${
                      res.passed 
                        ? 'bg-superficie border-borda' 
                        : 'bg-rose-50 border-rose-200'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div className="mt-0.5">
                        {res.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-marca-escura" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-rose-700" />
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-tinta">{res.testName}</div>
                        <div className="text-xs text-tinta-2 mt-0.5">{res.message}</div>
                        {res.details && (
                          <div className="text-[11px] text-teal-700 font-mono mt-1">{res.details}</div>
                        )}
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                      res.passed 
                        ? 'bg-marca-suave text-marca-escura border border-marca-borda' 
                        : 'bg-rose-500/10 text-rose-700 border border-rose-500/20'
                    }`}>
                      {res.passed ? 'PASSED' : 'FAILED'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center rounded-2xl bg-superficie border border-borda text-tinta-2">
              <Play className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium">Nenhum teste executado ainda nesta sessão.</p>
              <p className="text-xs text-tinta-2 mt-1">Clique no botão acima para rodar a suíte completa de testes eSocial.</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: CONFIGURAÇÕES ESOCIAL & CERTIFICADO A1 */}
      {activeTab === 'config' && (
        <div className="pt-2">
          <ESocialConfigView />
        </div>
      )}
      {/* ========================================================================= */}
      {/* Registro do recibo devolvido pelo eSocial.
          Este modal fecha o ciclo que faltava: ate aqui o sistema mandava
          "registre o recibo recebido" e nao havia onde registrar, entao
          nenhum evento saia de READY_TO_SEND e o S-3000 de exclusao montava
          o XML sem o <nrRecibo> que o leiaute exige. */}
      {eventoDoRecibo && (
        <ModalDeRecibo
          evento={eventoDoRecibo}
          onFechar={() => setEventoDoRecibo(null)}
          onConfirmar={(dados) => {
            const res = registrarReciboESocial(eventoDoRecibo.id, dados);
            if (res.success) {
              showToast(`Recibo ${dados.receipt_number} registrado no evento ${eventoDoRecibo.event_number}.`, 'success');
              setEventoDoRecibo(null);
            } else {
              showToast(res.error || 'Não foi possível registrar o recibo.', 'error');
            }
          }}
        />
      )}

      {xmlModalEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-superficie border border-borda rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-sm overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-borda flex items-center justify-between bg-fundo">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-marca-suave text-marca-escura border border-marca-borda">
                  <FileCode2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-tinta text-base">
                    {xmlModalEvent.event_type} - {xmlModalEvent.event_number}
                  </h3>
                  <p className="text-xs text-tinta-2">
                    {xmlModalEvent.worker_name} • CPF: {xmlModalEvent.worker_cpf}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setXmlModalEvent(null)}
                className="p-2 text-tinta-2 hover:text-tinta rounded-lg hover:bg-superficie-2 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tab Switcher */}
            <div className="flex border-b border-borda bg-fundo px-5">
              <button
                onClick={() => setXmlActiveTab('xml')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
                  xmlActiveTab === 'xml'
                    ? 'border-marca-escura text-marca-escura'
                    : 'border-transparent text-tinta-2 hover:text-tinta'
                }`}
              >
                XML do evento (leiaute {VERSAO_DO_LEIAUTE_ESOCIAL})
              </button>

              <button
                onClick={() => setXmlActiveTab('receipt')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
                  xmlActiveTab === 'receipt'
                    ? 'border-marca-escura text-marca-escura'
                    : 'border-transparent text-tinta-2 hover:text-tinta'
                }`}
              >
                Recibo Oficial de Entrega
              </button>

              <button
                onClick={() => setXmlActiveTab('history')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition ${
                  xmlActiveTab === 'history'
                    ? 'border-marca-escura text-marca-escura'
                    : 'border-transparent text-tinta-2 hover:text-tinta'
                }`}
              >
                Histórico & Auditoria
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 flex-1 overflow-y-auto font-mono text-xs">
              {xmlActiveTab === 'xml' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-tinta-2 pb-2 border-b border-borda">
                    <span className="text-[11px]">Pré-visualização não assinada · namespace {namespaceDoEvento(xmlModalEvent.event_type)}</span>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleCopyText(xmlModalEvent.xml_content || generateESocialXmlPreview(xmlModalEvent), 'xml')}
                        className="flex items-center space-x-1 px-2.5 py-1 rounded bg-superficie-2 hover:bg-superficie-3 text-tinta transition text-[11px]"
                      >
                        {copiedId === 'xml' ? <Check className="w-3.5 h-3.5 text-marca-escura" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === 'xml' ? 'Copiado!' : 'Copiar XML'}</span>
                      </button>

                      <button
                        onClick={() => handleDownloadXml(xmlModalEvent)}
                        className="flex items-center space-x-1 px-2.5 py-1 rounded bg-marca-suave hover:bg-marca-borda text-marca-escura transition text-[11px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Baixar .xml</span>
                      </button>
                    </div>
                  </div>

                  {avisoDoEmpregadorNoXml && (
                    <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 font-sans text-[11px] leading-relaxed">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                      <span><strong>Identificação do empregador:</strong> {avisoDoEmpregadorNoXml}</span>
                    </div>
                  )}

                  <pre className="p-4 rounded-xl bg-fundo border border-borda text-marca-escura overflow-x-auto text-[11px] leading-relaxed max-h-[50vh]">
                    {xmlModalEvent.xml_content || generateESocialXmlPreview(xmlModalEvent)}
                  </pre>
                </div>
              )}

              {xmlActiveTab === 'receipt' && (
                <div className="space-y-4">
                  {xmlModalEvent.receipt_number ? (
                    <div className="p-6 rounded-2xl bg-marca-suave border border-marca-borda space-y-4">
                      <div className="flex items-center space-x-3 text-marca-escura">
                        <CheckCircle2 className="w-6 h-6" />
                        <div>
                          <h4 className="font-bold text-sm uppercase tracking-wide">Recibo registrado no PrevSafe</h4>
                          <p className="text-[11px] opacity-80">O PrevSafe não transmite: confira o recibo no portal do eSocial.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-3 border-t border-marca-escura">
                        <div>
                          <span className="text-tinta-2 block text-[11px]">Número do Recibo:</span>
                          <span className="font-bold text-tinta font-mono text-xs">{xmlModalEvent.receipt_number}</span>
                        </div>
                        <div>
                          <span className="text-tinta-2 block text-[11px]">Protocolo de Transmissão:</span>
                          <span className="font-bold text-tinta font-mono text-xs">{xmlModalEvent.protocol_number}</span>
                        </div>
                        <div>
                          <span className="text-tinta-2 block text-[11px]">Data/Hora de Processamento:</span>
                          <span className="text-tinta">{xmlModalEvent.transmitted_at ? new Date(xmlModalEvent.transmitted_at).toLocaleString('pt-BR') : 'não registrada'}</span>
                        </div>
                        <div>
                          <span className="text-tinta-2 block text-[11px]">Código de Resposta do WebService:</span>
                          <span className="text-marca-escura font-bold">{xmlModalEvent.return_code || 'não registrado'}</span>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-fundo border border-marca-escura text-[11px] text-tinta">
                        <span className="text-marca-escura font-bold block mb-1">Mensagem de retorno registrada:</span>
                        {xmlModalEvent.return_message || 'Nenhuma mensagem de retorno registrada.'}
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center text-tinta-2 rounded-2xl bg-fundo border border-borda">
                      <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
                      <p className="text-sm font-medium">Este evento ainda não foi transmitido para o eSocial.</p>
                      <p className="text-xs text-tinta-2 mt-1">O PrevSafe não transmite: o recibo existe depois do envio pelo canal oficial.</p>
                    </div>
                  )}
                </div>
              )}

              {xmlActiveTab === 'history' && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    {(xmlModalEvent.history || []).map((h, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-fundo border border-borda text-xs">
                        <div className="flex items-center justify-between text-tinta-2 text-[11px] pb-1 border-b border-borda">
                          <span className="font-bold text-teal-700">{h.action}</span>
                          <span>{new Date(h.date).toLocaleString('pt-BR')} • {h.user_name}</span>
                        </div>
                        <p className="text-tinta mt-1 text-[11px]">{h.details}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-borda flex justify-end bg-fundo">
              <button
                onClick={() => setXmlModalEvent(null)}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold rounded-xl transition"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: CREATE / EDIT ESOCIAL EVENT                                      */}
      {/* ========================================================================= */}
      {isCreateModalOpen && (
        <CreateEditEventModal
          initialEvent={editingEvent || retificandoEvent}
          rectificationOf={retificandoEvent}
          clients={clients}
          onClose={() => setIsCreateModalOpen(false)}
          onSave={(data) => {
            if (editingEvent) {
              updateESocialEvent(editingEvent.id, data);
              showToast(`Evento ${editingEvent.event_number} atualizado com sucesso!`, 'success');
            } else {
              const created = createESocialEvent(data);
              showToast(
                retificandoEvent
                  ? `Retificação ${created.event_number} (${created.event_type}) criada como rascunho, citando o recibo ${data.rectified_receipt_number}. Confira e envie pelo canal oficial.`
                  : `Novo evento ${created.event_number} (${created.event_type}) cadastrado!`,
                'success'
              );
            }
            setIsCreateModalOpen(false);
            setRetificandoEvent(null);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: BATCH TRANSMISSION MODAL                                         */}
      {/* ========================================================================= */}
      {isBatchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-superficie border border-borda rounded-3xl w-full max-w-lg p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-borda">
              <div className="flex items-center space-x-2.5">
                <Send className="w-5 h-5 text-teal-700" />
                <h3 className="font-bold text-tinta text-base">Transmissão em Lote WebService</h3>
              </div>
              <button onClick={() => setIsBatchModalOpen(false)} className="text-tinta-2 hover:text-tinta">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-tinta">
              Você selecionou <span className="font-bold text-marca-escura">{selectedEventIds.length} evento(s)</span> para montar um lote. A assinatura com certificado e o envio ao WebService do eSocial ainda não estão implementados: o resultado é simulado.
            </p>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-tinta uppercase">
                Certificado que o eSocial exigirá para este lote
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setBatchCertificate('A1_DIGITAL')}
                  className={`p-3 rounded-xl border text-left transition ${
                    batchCertificate === 'A1_DIGITAL'
                      ? 'bg-teal-50 border-teal-500 text-teal-700'
                      : 'bg-fundo border-borda text-tinta-2'
                  }`}
                >
                  <div className="font-bold text-xs">Certificado A1</div>
                  <div className="text-[11px] opacity-80">Arquivo .PFX (Assinatura em Nuvem)</div>
                </button>

                <button
                  type="button"
                  onClick={() => setBatchCertificate('A3_TOKEN_SMARTCARD')}
                  className={`p-3 rounded-xl border text-left transition ${
                    batchCertificate === 'A3_TOKEN_SMARTCARD'
                      ? 'bg-teal-50 border-teal-500 text-teal-700'
                      : 'bg-fundo border-borda text-tinta-2'
                  }`}
                >
                  <div className="font-bold text-xs">Certificado A3</div>
                  <div className="text-[11px] opacity-80">SmartCard / Token Físico</div>
                </button>
              </div>
            </div>

            {isTransmittingBatch && (
              <div className="space-y-2 pt-2">
                <div className="flex justify-between text-xs text-tinta font-medium">
                  <span>Simulando a transmissão do lote...</span>
                  <span>{batchProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-fundo overflow-hidden">
                  <div 
                    className="h-full bg-marca transition-all duration-300"
                    style={{ width: `${batchProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="pt-4 flex justify-end space-x-2.5">
              <button
                type="button"
                onClick={() => setIsBatchModalOpen(false)}
                disabled={isTransmittingBatch}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold rounded-xl transition"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleExecuteBatchTransmission}
                disabled={isTransmittingBatch}
                className="flex items-center space-x-2 px-5 py-2 bg-marca-escura hover:opacity-90 text-white text-xs font-semibold rounded-xl transition shadow-md"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isTransmittingBatch ? 'Transmitindo...' : 'Confirmar Envio de Lote'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: EXTRACTOR QUICK MODAL                                            */}
      {/* ========================================================================= */}
      {isExtractModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-superficie border border-borda rounded-3xl w-full max-w-md p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-borda">
              <div className="flex items-center space-x-2.5">
                <Sparkles className="w-5 h-5 text-amber-700" />
                <h3 className="font-bold text-tinta text-base">Extração Rápida de OS</h3>
              </div>
              <button onClick={() => setIsExtractModalOpen(false)} className="text-tinta-2 hover:text-tinta">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-tinta uppercase">
                Selecione a Ordem de Serviço
              </label>
              <select
                value={selectedExtractionOS}
                onChange={e => setSelectedExtractionOS(e.target.value)}
                className="w-full p-2.5 bg-fundo border border-borda rounded-xl text-xs text-tinta"
              >
                {serviceOrders.map(so => (
                  <option key={so.id} value={so.id}>
                    {so.os_number} - {so.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-tinta uppercase">
                Tipo de Evento
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setExtractionType('S-2240')}
                  className={`p-2.5 rounded-xl border text-xs font-bold ${
                    extractionType === 'S-2240' ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-fundo border-borda text-tinta-2'
                  }`}
                >
                  S-2240 (Riscos)
                </button>
                <button
                  type="button"
                  onClick={() => setExtractionType('S-2220')}
                  className={`p-2.5 rounded-xl border text-xs font-bold ${
                    extractionType === 'S-2220' ? 'bg-teal-50 border-teal-500 text-teal-700' : 'bg-fundo border-borda text-tinta'
                  }`}
                >
                  S-2220 (ASO)
                </button>
              </div>
            </div>

            {extractionPendencias.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-1.5 max-h-56 overflow-y-auto">
                <p className="text-xs font-bold text-amber-700">
                  {extractionPendencias.length} pendência(s) no cadastro
                </p>
                <p className="text-[11px] text-amber-700">
                  Os eventos foram criados como rascunho com o que existe. Estes campos precisam
                  ser preenchidos antes da transmissão — o eSocial recusa o evento sem eles.
                </p>
                <ul className="space-y-1 pt-1">
                  {extractionPendencias.map((p, i) => (
                    <li key={i} className="text-[11px] text-amber-700 flex gap-1.5">
                      <span className="text-amber-700 shrink-0">•</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-3 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => {
                  setIsExtractModalOpen(false);
                  setExtractionPendencias([]);
                }}
                className="px-3 py-1.5 bg-superficie-2 text-tinta text-xs rounded-xl"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={handleExecuteExtraction}
                className="px-4 py-1.5 bg-marca-escura hover:opacity-90 text-white text-xs font-semibold rounded-xl"
              >
                Gerar Eventos
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: RELATÓRIOS EM PDF (S-2210, S-2220, S-2230, S-2240) */}
      {isPdfModalOpen && (
        <ESocialPdfReportModal
          isOpen={isPdfModalOpen}
          initialSelectedEvent={selectedPdfEvent}
          onClose={() => {
            setIsPdfModalOpen(false);
            setSelectedPdfEvent(null);
          }}
        />
      )}

    </div>
  );
};

// =========================================================================
// SUB-COMPONENT: MODAL CREATE / EDIT ESOCIAL EVENT
// =========================================================================
interface CreateEditEventModalProps {
  initialEvent: ESocialEvent | null;
  /**
   * Evento transmitido que este rascunho retifica, quando aberto pela acao
   * "Retificar". O formulario vem preenchido com os dados dele, mas o
   * salvamento cria um evento novo (indRetif=2 + nrRecibo do original).
   */
  rectificationOf?: ESocialEvent | null;
  clients: any[];
  onClose: () => void;
  onSave: (data: any) => void;
}

const CreateEditEventModal: React.FC<CreateEditEventModalProps> = ({
  initialEvent,
  rectificationOf = null,
  clients,
  onClose,
  onSave
}) => {
  const {
    employees,
    environmentalRisks,
    technicalProfessionals,
    technicalResponsibilities,
    esocialEvents = []
  } = usePrevSafe();

  const [eventType, setEventType] = useState<ESocialEventType>(initialEvent?.event_type || 'S-2240');
  const [clientId, setClientId] = useState<string>(initialEvent?.client_id || clients[0]?.id || '');
  const [workerName, setWorkerName] = useState<string>(initialEvent?.worker_name || '');
  const [workerCpf, setWorkerCpf] = useState<string>(initialEvent?.worker_cpf || '');
  const [workerRegistration, setWorkerRegistration] = useState<string>(initialEvent?.worker_registration || '');
  // Vazios. Vinham preenchidos com CBO 7212-15 e "Operador Industrial": quem
  // nao reparasse gravava o evento com a funcao de outra pessoa.
  const [workerCbo, setWorkerCbo] = useState<string>(initialEvent?.worker_cbo || '');
  const [workerRole, setWorkerRole] = useState<string>(initialEvent?.worker_role || '');

  // S-2240 State
  const [s2240StartDate, setS2240StartDate] = useState<string>(initialEvent?.ambient_data?.start_date || dataDeHoje());
  const [s2240Description, setS2240Description] = useState<string>(initialEvent?.ambient_data?.description_activities || '');
  const [s2240Environment, setS2240Environment] = useState<string>(initialEvent?.ambient_data?.work_environment || '');
  const [s2240TechName, setS2240TechName] = useState<string>(initialEvent?.ambient_data?.responsible_technician_name || '');
  const [s2240TechCpf, setS2240TechCpf] = useState<string>(initialEvent?.ambient_data?.responsible_technician_cpf || '');
  const [s2240TechCrea, setS2240TechCrea] = useState<string>(initialEvent?.ambient_data?.responsible_technician_crea_crm || '');
  // A UF ia fixa em 'SP' para todo mundo. Um CRM-BA saia declarado como CRM-SP
  // no evento, e o eSocial confere o registro no conselho da UF informada.
  const [s2240TechUf, setS2240TechUf] = useState<string>(initialEvent?.ambient_data?.responsible_technician_uf || '');

  // S-2220 State
  const [s2220AsoType, setS2220AsoType] = useState<any>(initialEvent?.aso_data?.aso_type || 'PERIODICO');
  const [s2220ExamDate, setS2220ExamDate] = useState<string>(initialEvent?.aso_data?.exam_date || dataDeHoje());
  // Sem conclusao presumida: vinha 'APTO' para todo evento novo.
  const [s2220Result, setS2220Result] = useState<'APTO' | 'INAPTO' | ''>(initialEvent?.aso_data?.result || '');
  /**
   * Exames do ASO. MOS S-1.3, S-2220, item 1.5: "devem ser informados todos os
   * exames realizados pelo trabalhador que constam no Atestado de Saude
   * Ocupacional emitido (ASO)". Este formulario nao lanca exames: na edicao,
   * mantem os do evento; num evento novo, a lista fica vazia e vira pendencia.
   * Antes ia sempre UM exame fixo (0295, "NORMAL", "Apto para o trabalho.") e
   * a edicao apagava os exames reais do evento.
   */
  const examesDoAso = initialEvent?.aso_data?.exams_list || [];
  const [s2220DocName, setS2220DocName] = useState<string>(initialEvent?.aso_data?.physician_name || '');
  // O CRM identifica o medico que assinou o ASO. Vinha 'CRM-SP 145892'.
  const [s2220DocCrm, setS2220DocCrm] = useState<string>(initialEvent?.aso_data?.physician_crm || '');
  const [s2220DocUf, setS2220DocUf] = useState<string>(initialEvent?.aso_data?.physician_uf || '');

  /**
   * Profissionais que respondem por este cliente, na data do evento.
   *
   * O formulario pedia os tres campos digitados a mao e mandava a UF fixa em
   * 'SP'. Agora a lista vem de quem foi atribuido ao cliente em Engenharia SST
   * > Responsabilidade Tecnica, e os campos continuam editaveis para o caso de
   * um evento antigo, assinado por quem nao responde mais.
   */
  const responsaveisAmbientais = useMemo(
    () => responsaveisDoCliente(
      technicalResponsibilities || [], technicalProfessionals || [],
      clientId, 'REG_AMBIENTAIS', s2240StartDate || dataDeHoje()
    ),
    [technicalResponsibilities, technicalProfessionals, clientId, s2240StartDate]
  );

  const medicosExaminadores = useMemo(
    () => responsaveisDoCliente(
      technicalResponsibilities || [], technicalProfessionals || [],
      clientId, 'MEDICO_EXAMINADOR', s2220ExamDate || dataDeHoje()
    ),
    [technicalResponsibilities, technicalProfessionals, clientId, s2220ExamDate]
  );

  const coordenadorPcmso = useMemo(
    () => respMonitDoCliente(
      technicalResponsibilities || [], technicalProfessionals || [],
      clientId, s2220ExamDate || dataDeHoje()
    ),
    [technicalResponsibilities, technicalProfessionals, clientId, s2220ExamDate]
  );

  // Riscos reais do trabalhador, localizados pelo CPF digitado.
  //
  // UNIFICADO com o caminho da ordem de servico (auditoria 28/12/2026): este
  // formulario mapeava risco a risco com montarFatorDeRisco e DESCARTAVA as
  // pendencias. Resultado: risco ergonomico entrava no evento com codAgNoc
  // vazio, codigo invalido passava, duplicidade passava e, sem nenhum agente
  // do Anexo IV, o 09.01.001 (ausencia, MOS S-1.3 S-2240 item 1.1) nunca era
  // gerado. Agora quem monta e montarCondicoesAmbientais - a mesma funcao do
  // caminho validado - e as pendencias dela sao conferidas ao salvar.
  const montagemAmbiental = useMemo(() => {
    const digitos = (workerCpf || '').replace(/\D/g, '');
    if (digitos.length !== 11) return null;

    const colaborador = employees.find(e => (e.cpf || '').replace(/\D/g, '') === digitos);
    if (!colaborador) return null;

    return montarCondicoesAmbientais({
      colaborador,
      riscos: riscosDoColaborador(colaborador, environmentalRisks),
      responsavelNome: s2240TechName || undefined,
      responsavelCpf: s2240TechCpf || undefined,
      responsavelRegistro: s2240TechCrea || undefined,
      responsavelUf: s2240TechUf.trim().toUpperCase() || undefined,
      ambiente: s2240Environment,
      atividades: s2240Description,
      dataInicio: s2240StartDate,
    });
  }, [workerCpf, employees, environmentalRisks, s2240TechName, s2240TechCpf,
      s2240TechCrea, s2240TechUf, s2240Environment, s2240Description, s2240StartDate]);

  // Sem colaborador localizado pelo CPF, a montagem nao roda - e editar ou
  // retificar um S-2240 existente apagaria os agentes dele ao salvar. Nesse
  // caso ficam os agentes que o evento ja tinha (mesmo CPF, para nao
  // reaproveitar risco de outra pessoa se o CPF for trocado no formulario).
  const fatoresDeRisco = montagemAmbiental?.dados.ambient_risks
    || (initialEvent && initialEvent.worker_cpf.replace(/\D/g, '') === workerCpf.replace(/\D/g, '')
      ? initialEvent.ambient_data?.ambient_risks || []
      : []);

  // S-2210 State
  const [s2210CatType, setS2210CatType] = useState<any>(initialEvent?.cat_data?.cat_type || 'INICIAL');
  const [s2210AccidentDate, setS2210AccidentDate] = useState<string>(initialEvent?.cat_data?.accident_date || dataDeHoje());
  // A hora do acidente entra na CAT. Vinha '10:00' por padrao.
  const [s2210AccidentTime, setS2210AccidentTime] = useState<string>(initialEvent?.cat_data?.accident_time || '');
  // Vazios. Vinham "Mão e Dedos", "Ferramenta manual ou máquina operatriz" e o
  // CID S61: quem nao reparasse gravava a lesao de outra pessoa - e o leiaute
  // pede os codigos das Tabelas 13 e 14, nao o nome.
  const [s2210BodyPart, setS2210BodyPart] = useState<string>(initialEvent?.cat_data?.body_part || '');
  const [s2210Agent, setS2210Agent] = useState<string>(initialEvent?.cat_data?.accident_agent || '');
  const [s2210Cid, setS2210Cid] = useState<string>(initialEvent?.cat_data?.cid_code || '');
  const [s2210DaysAway, setS2210DaysAway] = useState<number>(initialEvent?.cat_data?.days_away || 0);

  // S-3000 State
  // Sem tipo escolhido: vinha S-2240 marcado, e o S-3000 exclui o evento que
  // o tipo e o recibo apontam.
  const [s3000TargetType, setS3000TargetType] = useState<'S-2210' | 'S-2220' | 'S-2230' | 'S-2240' | ''>(initialEvent?.exclusion_data?.target_event_type || '');
  // O recibo identifica QUAL evento sera excluido no eSocial. Vinha um numero
  // de recibo pronto no campo: excluir o evento errado e um estrago dificil de
  // desfazer.
  const [s3000Receipt, setS3000Receipt] = useState<string>(initialEvent?.exclusion_data?.target_receipt_number || '');
  const [s3000Reason, setS3000Reason] = useState<string>(initialEvent?.exclusion_data?.exclusion_reason || '');

  // Retificacao (MOS Cap. I, item 15.2): indRetif=2 + nrRecibo do evento
  // original, substituindo-o integralmente e preservando o prazo dele.
  // Aberto pela acao "Retificar", ja vem marcado com o recibo do original;
  // editando um rascunho de retificacao, mantem o que ele ja tinha - antes
  // salvar forcava is_rectification:false e apagava a retificacao. Num
  // evento novo, o usuario pode marcar e escolher o original transmitido.
  const [isRectification, setIsRectification] = useState<boolean>(
    Boolean(rectificationOf) || Boolean(initialEvent?.is_rectification)
  );
  const [rectifiedReceipt, setRectifiedReceipt] = useState<string>(
    rectificationOf?.receipt_number || initialEvent?.rectified_receipt_number || ''
  );
  // Originais que da para retificar: mesmo tipo, transmitidos, com recibo.
  // Com o CPF preenchido, so os daquele trabalhador - retificar evento de
  // outra pessoa e o erro que esta lista existe para nao deixar acontecer.
  const cpfDoFormulario = workerCpf.replace(/\D/g, '');
  const originaisRetificaveis = esocialEvents.filter((e: ESocialEvent) =>
    e.event_type === eventType
    && e.status === 'SUCCESS'
    && Boolean(e.receipt_number)
    && (!cpfDoFormulario || e.worker_cpf.replace(/\D/g, '') === cpfDoFormulario)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // O eSocial recusa o evento com CPF invalido. Conferir aqui poupa a ida e
    // volta e evita gravar um vinculo em nome de um CPF que nao existe.
    const confTrab = conferirDocumento(workerCpf, 'CPF');
    if (!confTrab.valido) {
      alert(`CPF do trabalhador: ${confTrab.motivo}`);
      return;
    }

    // Retificacao sem recibo, ou com recibo fora do formato, e recusada
    // pelo eSocial e nao retifica nada: nao salva nem como rascunho, para
    // ninguem transmitir achando que corrigiu. O S-3000 nao se retifica
    // (o ideEvento dele nem tem indRetif/nrRecibo).
    const retificando = isRectification && eventType !== 'S-3000';
    if (retificando && !rectifiedReceipt.trim()) {
      alert(
        'Retificação sem o número do recibo do evento original. Informe o nrRecibo ' +
        '(formato 1.N. seguido de 19 algarismos) ou desmarque a retificação para ' +
        'salvar como evento original (indRetif=1).'
      );
      return;
    }
    if (retificando && !reciboDoESocialValido(rectifiedReceipt)) {
      alert(
        `O recibo "${rectifiedReceipt.trim()}" está fora do formato do eSocial ` +
        '(1.N. seguido de 19 algarismos, ex.: 1.2.0000000000000000000). ' +
        'Confira o número no retorno do envio do evento original.'
      );
      return;
    }

    if (eventType === 'S-2240' && fatoresDeRisco.length === 0) {
      alert(
        'Nenhum risco inventariado foi encontrado para este CPF. O S-2240 declara a exposição ' +
        'do trabalhador: cadastre o colaborador e o inventário de riscos do GHE dele em SST › ' +
        'Riscos Ambientais antes de emitir o evento.'
      );
      return;
    }

    if (eventType === 'S-2240') {
      // As mesmas travas do caminho validado, agora tambem aqui. Codigo
      // vazio ou fora da Tabela 24 reprova no leiaute; 09.01.001 junto de
      // outro agente e proibido (validacao do codAgNoc nos Leiautes S-1.3);
      // o mesmo agente duas vezes nao cabe no evento, porque o S-2240
      // identifica o agente pelo codigo.
      const codigos = fatoresDeRisco.map(f => (f.risk_code_table_24 || '').trim());
      const invalido = fatoresDeRisco.find(f => !codigoExisteNaTabela24(f.risk_code_table_24));
      if (invalido) {
        alert(
          `O agente "${invalido.description}" está com o código ` +
          `"${invalido.risk_code_table_24 || '(vazio)'}", que não consta na Tabela 24 do eSocial. ` +
          'Corrija o código no inventário de riscos, ou deixe o risco sem código se ele não ' +
          'consta do Anexo IV do Decreto 3.048/1999 (ergonômico e de acidente não entram no S-2240).'
        );
        return;
      }
      if (codigos.includes(CODIGO_AUSENCIA_DE_RISCO) && codigos.length > 1) {
        alert(
          `O código ${CODIGO_AUSENCIA_DE_RISCO} (ausência de agente nocivo) não pode vir junto ` +
          'de outro agente no mesmo S-2240. Se há exposição, remova o registro de ausência; ' +
          'se não há, remova os demais agentes.'
        );
        return;
      }
      const duplicado = codigos.find((c, i) => codigos.indexOf(c) !== i);
      if (duplicado) {
        alert(
          `O agente ${duplicado} aparece mais de uma vez para este trabalhador. ` +
          'Deixe cada agente em um só dos grupos dele (GHE ou inventário do cargo) ' +
          'antes de emitir o S-2240.'
        );
        return;
      }
      // Pendencias da montagem que impedem declarar com verdade: codigo
      // invalido/vazio em risco da familia do Anexo IV e ausencia provisoria.
      // As demais (responsavel, medicao) continuam como pendencia do rascunho,
      // para a validacao do evento apontar - salvar rascunho nao e transmitir.
      const impeditivas = (montagemAmbiental?.pendencias || []).filter(p =>
        /ficou de fora do evento|Não transmita a ausência/.test(p.motivo)
      );
      if (impeditivas.length > 0) {
        alert(
          'Antes de salvar o S-2240, resolva no inventário de riscos:\n\n' +
          impeditivas.map(p => `• ${p.motivo}`).join('\n\n')
        );
        return;
      }
    }

    const payload: any = {
      client_id: clientId,
      event_type: eventType,
      // O ambiente do evento que esta sendo editado/retificado: retificar em
      // producao um evento de producao restrita (ou o contrario) nao
      // encontra o original. Evento novo continua em producao, como antes.
      environment: initialEvent?.environment || 'PRODUCAO',
      // Antes era false fixo: salvar pelo formulario apagava qualquer
      // retificacao. Sem a marca, nenhum nrRecibo vai junto (o leiaute so
      // aceita o campo com indRetif=2).
      is_rectification: retificando,
      rectified_receipt_number: retificando ? rectifiedReceipt.trim() : undefined,
      worker_name: workerName,
      worker_cpf: workerCpf,
      worker_registration: workerRegistration,
      worker_cbo: workerCbo,
      worker_role: workerRole,
      status: 'DRAFT'
    };

    if (eventType === 'S-2240') {
      payload.ambient_data = {
        start_date: s2240StartDate,
        description_activities: s2240Description,
        work_environment: s2240Environment,
        // Os fatores de risco vem do inventario do colaborador, localizado pelo
        // CPF. Antes esta lista era FIXA: todo S-2240 criado por este
        // formulario saia declarando ruido de 86,5 dB(A) medido por dosimetria
        // NHO-01, com EPI CA 14235, insalubre - independentemente do que o
        // usuario tivesse digitado, e sem que medicao alguma tivesse ocorrido.
        ambient_risks: fatoresDeRisco,
        responsible_technician_name: s2240TechName,
        responsible_technician_cpf: s2240TechCpf,
        responsible_technician_crea_crm: s2240TechCrea,
        responsible_technician_uf: s2240TechUf.trim().toUpperCase()
      };
    } else if (eventType === 'S-2220') {
      payload.aso_data = {
        aso_type: s2220AsoType,
        exam_date: s2220ExamDate,
        result: s2220Result,
        physician_name: s2220DocName,
        physician_crm: s2220DocCrm,
        physician_uf: s2220DocUf.trim().toUpperCase(),
        // Os exames reais do evento, ou nenhum: a validacao e o XML acusam a falta.
        exams_list: examesDoAso
      };
    } else if (eventType === 'S-2210') {
      // So o que este formulario pergunta. O resto vinha escrito aqui e ia ao
      // XML como se fosse da CAT: acidente tipico, sem obito, sem comunicacao a
      // policia, emitente "Pronto Atendimento Municipal" com CRM-SP 88412 e
      // local "Setor de Producao Industrial". Na edicao fica o que o evento ja
      // tinha; num evento novo, a validacao aponta o que falta.
      payload.cat_data = {
        ...(initialEvent?.cat_data || {}),
        cat_type: s2210CatType,
        accident_date: s2210AccidentDate,
        accident_time: s2210AccidentTime,
        body_part: s2210BodyPart,
        accident_agent: s2210Agent,
        cid_code: s2210Cid,
        days_away: s2210DaysAway
      };
    } else if (eventType === 'S-3000') {
      payload.exclusion_data = {
        target_event_type: s3000TargetType,
        target_receipt_number: s3000Receipt,
        exclusion_reason: s3000Reason
      };
    }

    onSave(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-superficie border border-borda rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-sm overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-borda flex items-center justify-between bg-fundo">
          <div className="flex items-center space-x-2.5">
            <ShieldCheck className="w-5 h-5 text-marca-escura" />
            <h3 className="font-bold text-tinta text-base">
              {rectificationOf ? `Retificar ${rectificationOf.event_type} ${rectificationOf.event_number}` : initialEvent ? `Editar Evento ${initialEvent.event_number}` : 'Cadastrar Novo Evento eSocial'}
            </h3>
          </div>
          <button onClick={onClose} className="text-tinta-2 hover:text-tinta">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
          
          {/* Event Type & Client Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-tinta uppercase mb-1">Tipo de Evento eSocial</label>
              <select
                value={eventType}
                onChange={e => setEventType(e.target.value as ESocialEventType)}
                disabled={Boolean(initialEvent)}
                className="w-full p-2.5 bg-fundo border border-borda rounded-xl text-tinta font-semibold"
              >
                <option value="S-2240">S-2240 (Condições Ambientais)</option>
                <option value="S-2220">S-2220 (Monitoramento Saúde / ASO)</option>
                <option value="S-2210">S-2210 (Comunicação de Acidente - CAT)</option>
                <option value="S-3000">S-3000 (Exclusão de Evento)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-tinta uppercase mb-1">Empresa Cliente</label>
              <select
                value={clientId}
                onChange={e => setClientId(e.target.value)}
                className="w-full p-2.5 bg-fundo border border-borda rounded-xl text-tinta"
              >
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.trade_name || c.legal_name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Retificacao: indRetif=2 + nrRecibo do original (MOS Cap. I,
              item 15.2). O S-3000 fica de fora: excluir nao se retifica. */}
          {eventType !== 'S-3000' && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
              <label className="flex items-start space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRectification}
                  onChange={e => setIsRectification(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <span className="font-bold text-tinta text-xs uppercase tracking-wide block">
                    É retificação de evento já transmitido (indRetif=2)
                  </span>
                  <span className="text-[11px] text-tinta-2 block mt-0.5">
                    A retificação substitui o evento original por inteiro e preserva o prazo
                    dele — corrigir excluindo (S-3000) e reenviando perde esse prazo.
                    {eventType === 'S-2240' && ' Mudança de condição de exposição não é retificação: é um S-2240 original novo, com nova data de início (MOS S-2240, item 9.4).'}
                  </span>
                </span>
              </label>

              {isRectification && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-tinta-2 mb-1">
                      Evento original transmitido {cpfDoFormulario ? '(deste trabalhador)' : ''}
                    </label>
                    <select
                      value={originaisRetificaveis.some(e => e.receipt_number === rectifiedReceipt) ? rectifiedReceipt : ''}
                      onChange={e => setRectifiedReceipt(e.target.value)}
                      className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                    >
                      <option value="">
                        {originaisRetificaveis.length > 0
                          ? 'Selecione o evento original...'
                          : 'Nenhum evento transmitido com recibo para este tipo/CPF'}
                      </option>
                      {originaisRetificaveis.map(e => (
                        <option key={e.id} value={e.receipt_number}>
                          {e.event_number} · {e.worker_name} · recibo {e.receipt_number}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-tinta-2 mb-1">
                      Recibo do evento original (nrRecibo) *
                    </label>
                    <input
                      type="text"
                      value={rectifiedReceipt}
                      onChange={e => setRectifiedReceipt(e.target.value)}
                      placeholder="1.2.0000000000000000000"
                      className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                    />
                    {rectifiedReceipt.trim() && !reciboDoESocialValido(rectifiedReceipt) && (
                      <span className="block text-[11px] font-semibold text-rose-700 mt-1">
                        Fora do formato do eSocial: 1.N. seguido de 19 algarismos.
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Worker Common Information */}
          <div className="p-4 rounded-2xl bg-fundo border border-borda space-y-3">
            <h4 className="font-bold text-tinta text-xs uppercase tracking-wide flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5 text-marca-escura" />
              <span>Identificação do Trabalhador</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-tinta-2 mb-1">Nome Completo</label>
                <input
                  type="text"
                  required
                  value={workerName}
                  onChange={e => setWorkerName(e.target.value)}
                  placeholder="Ex: Carlos Eduardo de Souza"
                  className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                />
              </div>

              <div>
                <label className="block text-[11px] text-tinta-2 mb-1">CPF (11 dígitos)</label>
                <input
                  type="text"
                  required
                  value={workerCpf}
                  onChange={e => setWorkerCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] text-tinta-2 mb-1">Matrícula eSocial</label>
                <input
                  type="text"
                  required
                  value={workerRegistration}
                  onChange={e => setWorkerRegistration(e.target.value)}
                  placeholder="MAT-1001"
                  className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-tinta-2 mb-1">CBO (Classificação Brasileira de Ocupações)</label>
                <input
                  type="text"
                  required
                  value={workerCbo}
                  onChange={e => setWorkerCbo(e.target.value)}
                  placeholder="7212-15"
                  className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] text-tinta-2 mb-1">Cargo / Função</label>
                <input
                  type="text"
                  required
                  value={workerRole}
                  onChange={e => setWorkerRole(e.target.value)}
                  placeholder="Operador de Usinagem CNC"
                  className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                />
              </div>
            </div>
          </div>

          {/* DYNAMIC FORM SECTION: S-2240 */}
          {eventType === 'S-2240' && (
            <div className="p-4 rounded-2xl bg-fundo border border-amber-200 space-y-3">
              <h4 className="font-bold text-amber-700 text-xs uppercase tracking-wide flex items-center space-x-1.5">
                <HardHat className="w-3.5 h-3.5 text-amber-700" />
                <span>Dados Ambientais S-2240 (PGR / LTCAT)</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Data Início Condição</label>
                  <input
                    type="date"
                    value={s2240StartDate}
                    onChange={e => setS2240StartDate(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Ambiente de Trabalho / Setor</label>
                  <input
                    type="text"
                    value={s2240Environment}
                    onChange={e => setS2240Environment(e.target.value)}
                    placeholder="Galpão Industrial - Setor A"
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-tinta-2 mb-1">Descrição Detalhada das Atividades</label>
                <textarea
                  rows={2}
                  value={s2240Description}
                  onChange={e => setS2240Description(e.target.value)}
                  placeholder="Descrição das tarefas operacionais..."
                  className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                />
              </div>

              <div className="pt-2 border-t border-borda">
                <label className="block text-[11px] text-tinta-2 mb-1">
                  Responsável pelos registros ambientais atribuído a este cliente
                </label>
                <select
                  value=""
                  onChange={e => {
                    const p = responsaveisAmbientais.find(x => x.id === e.target.value);
                    if (!p) return;
                    setS2240TechName(p.full_name || '');
                    setS2240TechCpf(p.cpf || '');
                    setS2240TechCrea(registroDoProfissional(p));
                    setS2240TechUf((p.council_uf || '').toUpperCase());
                  }}
                  className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                >
                  <option value="">
                    {responsaveisAmbientais.length > 0
                      ? 'Selecione para preencher os campos abaixo'
                      : 'Nenhum atribuído — Engenharia SST > Responsabilidade Técnica'}
                  </option>
                  {responsaveisAmbientais.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} — {registroDoProfissional(p)}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-tinta-2 mt-1">
                  MOS S-1.3, S-2240, item 11.1: o responsável pelos registros ambientais é quem
                  elaborou o LTCAT.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Resp. Técnico (Nome)</label>
                  <input
                    type="text"
                    value={s2240TechName}
                    onChange={e => setS2240TechName(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">CPF Resp. Técnico</label>
                  <input
                    type="text"
                    value={s2240TechCpf}
                    onChange={e => setS2240TechCpf(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">CREA/CRM Resp.</label>
                  <input
                    type="text"
                    value={s2240TechCrea}
                    onChange={e => setS2240TechCrea(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">UF do registro</label>
                  <input
                    type="text"
                    maxLength={2}
                    placeholder="BA"
                    value={s2240TechUf}
                    onChange={e => setS2240TechUf(e.target.value.toUpperCase())}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono uppercase"
                  />
                </div>
              </div>
            </div>
          )}

          {/* DYNAMIC FORM SECTION: S-2220 */}
          {eventType === 'S-2220' && (
            <div className="p-4 rounded-2xl bg-fundo border border-teal-200 space-y-3">
              <h4 className="font-bold text-teal-700 text-xs uppercase tracking-wide flex items-center space-x-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-teal-700" />
                <span>Dados de Monitoramento da Saúde S-2220 (ASO)</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Tipo de ASO</label>
                  <select
                    value={s2220AsoType}
                    onChange={e => setS2220AsoType(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  >
                    <option value="ADMISSIONAL">Admissional</option>
                    <option value="PERIODICO">Periódico</option>
                    <option value="RETORNO_TRABALHO">Retorno ao Trabalho</option>
                    <option value="MUDANCA_RISCO">Mudança de Risco</option>
                    <option value="DEMISSIONAL">Demissional</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Data do ASO</label>
                  <input
                    type="date"
                    value={s2220ExamDate}
                    onChange={e => setS2220ExamDate(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Resultado ASO</label>
                  <select
                    value={s2220Result}
                    onChange={e => setS2220Result(e.target.value as any)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-bold"
                  >
                    <option value="">Selecione a conclusão do ASO</option>
                    <option value="APTO">APTO</option>
                    <option value="INAPTO">INAPTO</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-borda">
                <label className="block text-[11px] text-tinta-2 mb-1">
                  Médico examinador atribuído a este cliente
                </label>
                <select
                  value=""
                  onChange={e => {
                    const p = medicosExaminadores.find(x => x.id === e.target.value);
                    if (!p) return;
                    setS2220DocName(p.full_name || '');
                    setS2220DocCrm(p.council_number || '');
                    setS2220DocUf((p.council_uf || '').toUpperCase());
                  }}
                  className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                >
                  <option value="">
                    {medicosExaminadores.length > 0
                      ? 'Selecione para preencher os campos abaixo'
                      : 'Nenhum atribuído — Engenharia SST > Responsabilidade Técnica'}
                  </option>
                  {medicosExaminadores.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} — {registroDoProfissional(p)}
                    </option>
                  ))}
                </select>

                {/*
                  O [respMonit] do S-2220 e o COORDENADOR do PCMSO, nao o
                  examinador: NR-07, item 7.5.19.1, alineas "f" e "g". Sao dois
                  campos diferentes do ASO, e podem ser duas pessoas.
                */}
                <p className={`text-[11px] mt-1.5 ${coordenadorPcmso ? 'text-tinta-2' : 'text-amber-700'}`}>
                  {coordenadorPcmso
                    ? `[respMonit] deste evento: ${coordenadorPcmso.nome}`
                      + `${coordenadorPcmso.crm ? ` — CRM ${coordenadorPcmso.crm}/${coordenadorPcmso.uf}` : ''}`
                      + ' (médico coordenador do PCMSO deste cliente).'
                    : 'Sem médico coordenador do PCMSO atribuído a este cliente: o evento sai sem o '
                      + 'grupo [respMonit].'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Médico Examinador</label>
                  <input
                    type="text"
                    value={s2220DocName}
                    onChange={e => setS2220DocName(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">CRM do Médico</label>
                  <input
                    type="text"
                    value={s2220DocCrm}
                    onChange={e => setS2220DocCrm(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">UF do CRM</label>
                  <input
                    type="text"
                    maxLength={2}
                    placeholder="BA"
                    value={s2220DocUf}
                    onChange={e => setS2220DocUf(e.target.value.toUpperCase())}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono uppercase"
                  />
                </div>
              </div>

              {/* Exames do ASO: so leitura. Sem eles, pendencia visivel - nunca um exame de exemplo. */}
              <div className="pt-2 border-t border-borda">
                <label className="block text-[11px] text-tinta-2 mb-1">
                  Exames do ASO neste evento ({examesDoAso.length})
                </label>
                {examesDoAso.length > 0 ? (
                  <ul className="space-y-0.5">
                    {examesDoAso.map((x, i) => (
                      <li key={`${x.code}-${i}`} className="text-[11px] text-tinta font-mono">
                        {x.code || 'sem código'} — {x.name || 'sem nome'} — {x.date || 'sem data'}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-amber-700">
                    Pendente: nenhum exame do ASO neste evento. O S-2220 exige ao menos um exame da
                    Tabela 27, e o MOS manda informar todos os que constam no ASO (item 1.5). Lance os
                    exames em SST › PCMSO › Emitir ASO, que gera o S-2220 com eles; até lá a validação
                    recusa este evento.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* DYNAMIC FORM SECTION: S-2210 */}
          {eventType === 'S-2210' && (
            <div className="p-4 rounded-2xl bg-fundo border border-rose-200 space-y-3">
              <h4 className="font-bold text-rose-700 text-xs uppercase tracking-wide flex items-center space-x-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-rose-700" />
                <span>Comunicação de Acidente de Trabalho S-2210 (CAT)</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Tipo de CAT</label>
                  <select
                    value={s2210CatType}
                    onChange={e => setS2210CatType(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  >
                    <option value="INICIAL">Inicial</option>
                    <option value="REABERTURA">Reabertura</option>
                    <option value="COMUNICACAO_OBITO">Comunicação de Óbito</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Data do Acidente</label>
                  <input
                    type="date"
                    value={s2210AccidentDate}
                    onChange={e => setS2210AccidentDate(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Hora do Acidente</label>
                  <input
                    type="time"
                    value={s2210AccidentTime}
                    onChange={e => setS2210AccidentTime(e.target.value)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Parte do Corpo Atingida (código da Tabela 13)</label>
                  <input
                    type="text"
                    value={s2210BodyPart}
                    onChange={e => setS2210BodyPart(e.target.value)}
                    placeholder="9 dígitos"
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Agente Causador (código da Tabela 14)</label>
                  <input
                    type="text"
                    value={s2210Agent}
                    onChange={e => setS2210Agent(e.target.value)}
                    placeholder="9 dígitos"
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Código CID-10</label>
                  <input
                    type="text"
                    value={s2210Cid}
                    onChange={e => setS2210Cid(e.target.value)}
                    placeholder="Ex.: S61.0"
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Dias de Afastamento</label>
                  <input
                    type="number"
                    value={s2210DaysAway}
                    onChange={e => setS2210DaysAway(Number(e.target.value))}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  />
                </div>
              </div>
            </div>
          )}

          {/* DYNAMIC FORM SECTION: S-3000 */}
          {eventType === 'S-3000' && (
            <div className="p-4 rounded-2xl bg-fundo border border-teal-200 space-y-3">
              <h4 className="font-bold text-teal-700 text-xs uppercase tracking-wide flex items-center space-x-1.5">
                <Ban className="w-3.5 h-3.5 text-teal-700" />
                <span>Evento de Exclusão S-3000</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Tipo do Evento Alvo a Excluir</label>
                  <select
                    value={s3000TargetType}
                    onChange={e => setS3000TargetType(e.target.value as any)}
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                  >
                    <option value="">Selecione o tipo do evento</option>
                    <option value="S-2240">S-2240 (Condições Ambientais)</option>
                    <option value="S-2220">S-2220 (ASO / Saúde)</option>
                    <option value="S-2210">S-2210 (CAT)</option>
                    <option value="S-2230">S-2230 (Afastamento)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-tinta-2 mb-1">Recibo do Evento a Excluir</label>
                  <input
                    type="text"
                    required
                    value={s3000Receipt}
                    onChange={e => setS3000Receipt(e.target.value)}
                    placeholder="1.2.0000000000000000000 (23 caracteres)"
                    className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-tinta-2 mb-1">Justificativa Legal da Exclusão</label>
                <textarea
                  rows={2}
                  required
                  value={s3000Reason}
                  onChange={e => setS3000Reason(e.target.value)}
                  placeholder="Justificativa da anulação/exclusão..."
                  className="w-full p-2 bg-superficie border border-borda rounded-lg text-tinta"
                />
              </div>
            </div>
          )}

          {/* Modal Buttons */}
          <div className="pt-4 flex justify-end space-x-2.5 border-t border-borda">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold rounded-xl transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-marca-escura hover:opacity-90 text-white text-xs font-semibold rounded-xl transition shadow-sm"
            >
              {rectificationOf ? 'Salvar Retificação (Rascunho)' : initialEvent ? 'Salvar Alterações' : 'Salvar Evento (Rascunho)'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/**
 * Formulario do recibo devolvido pelo eSocial.
 *
 * O numero do recibo e obrigatorio porque e ele que o S-3000 precisa citar
 * para excluir um evento. Protocolo e data do envio sao opcionais: nem todo
 * canal devolve protocolo, e quem registra depois pode informar a data real
 * em vez da data de hoje.
 */
function ModalDeRecibo({
  evento,
  onFechar,
  onConfirmar,
}: {
  evento: ESocialEvent;
  onFechar: () => void;
  onConfirmar: (dados: { receipt_number: string; protocol_number?: string; transmitted_at?: string }) => void;
}) {
  const [recibo, setRecibo] = useState('');
  const [protocolo, setProtocolo] = useState('');
  const [quando, setQuando] = useState('');

  // Formato conferido aqui: recibo torto registrado hoje e a retificacao
  // (nrRecibo) e a exclusao (S-3000) recusadas amanha, sem dizer por que.
  const reciboValido = reciboDoESocialValido(recibo);
  const podeConfirmar = reciboValido;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/40 p-4">
      <div className="w-full max-w-lg bg-superficie rounded-2xl border border-borda shadow-xl">
        <div className="p-5 border-b border-borda">
          <h3 className="text-base font-bold text-tinta">Registrar recibo do eSocial</h3>
          <p className="mt-1 text-xs text-tinta-2">
            Evento <span className="font-mono font-semibold">{evento.event_number}</span> ·{' '}
            {evento.event_type} · {evento.worker_name}
          </p>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-teal-50 border border-teal-200 p-3 text-xs text-teal-800 leading-relaxed">
            O PrevSafe monta e confere o XML, mas não transmite ao eSocial. Faça o envio
            pelo canal oficial — portal do eSocial ou software transmissor com certificado
            ICP-Brasil — e registre aqui o recibo que voltou de lá.
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-tinta">
              Número do recibo <span className="text-rose-700">*</span>
            </span>
            <input
              value={recibo}
              onChange={(e) => setRecibo(e.target.value)}
              placeholder="Ex.: 1.2.0000000000000000000"
              autoFocus
              className="mt-1.5 w-full px-3 py-2 rounded-xl border border-borda bg-superficie-2 text-sm font-mono outline-none focus:border-marca-escura"
            />
            <span className="mt-1 block text-[11px] text-tinta-2">
              É o número que a retificação (nrRecibo) e o S-3000 precisam citar para
              corrigir ou excluir este evento depois.
            </span>
            {recibo.trim() && !reciboValido && (
              <span className="mt-1 block text-[11px] font-semibold text-rose-700">
                Fora do formato do eSocial: 1.N. seguido de 19 algarismos.
              </span>
            )}
          </label>

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-tinta">Protocolo (opcional)</span>
              <input
                value={protocolo}
                onChange={(e) => setProtocolo(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 rounded-xl border border-borda bg-superficie-2 text-sm font-mono outline-none focus:border-marca-escura"
              />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-tinta">Data do envio (opcional)</span>
              <input
                type="date"
                value={quando}
                onChange={(e) => setQuando(e.target.value)}
                className="mt-1.5 w-full px-3 py-2 rounded-xl border border-borda bg-superficie-2 text-sm outline-none focus:border-marca-escura"
              />
            </label>
          </div>
        </div>

        <div className="p-5 border-t border-borda flex justify-end gap-2">
          <button
            onClick={onFechar}
            className="px-4 py-2 rounded-xl border border-borda text-sm font-semibold text-tinta-2 hover:bg-superficie-2 transition"
          >
            Cancelar
          </button>
          <button
            disabled={!podeConfirmar}
            onClick={() =>
              onConfirmar({
                receipt_number: recibo.trim(),
                protocol_number: protocolo.trim() || undefined,
                transmitted_at: quando ? new Date(`${quando}T12:00:00`).toISOString() : undefined,
              })
            }
            className="px-4 py-2 rounded-xl bg-marca-escura text-white text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition"
          >
            Registrar recibo
          </button>
        </div>
      </div>
    </div>
  );
}
