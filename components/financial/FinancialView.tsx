'use client';

import React, { useState, useMemo } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina, Estado } from '@/components/ui/CabecalhoDePagina';
import { estadoDaOrdemDeServico, estadoDoContrato } from '@/components/ui/estados';
import { 
  FinancialTransaction, 
  FinancialTransactionType, 
  FinancialTransactionStatus, 
  FinancialCategoryKey, 
  FinancialPaymentMethod,
  FinancialReconciliationStatus,
  ChannelType
} from '@/types';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Filter,
  Plus,
  Search,
  FileText,
  CreditCard,
  Building,
  User,
  Trash2,
  Edit,
  Check,
  Send,
  Download,
  Share2,
  RefreshCw,
  PieChart as PieChartIcon,
  BarChart3,
  Layers,
  Sparkles,
  FileSignature,
  Briefcase,
  Activity,
  AlertCircle,
  Copy,
  Printer,
  ChevronRight,
  ShieldCheck,
  SlidersHorizontal,
  X,
  BellRing,
  CheckCheck,
  FileCheck
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { ReconciliationTab } from './ReconciliationTab';
import { DueSoonAlertsTab } from './DueSoonAlertsTab';
import { FinancialReconciliationModal } from './FinancialReconciliationModal';
import { FinancialReminderModal } from './FinancialReminderModal';
import { dataDeHoje } from '@/lib/datas';
import { contaTemTotpVerificado, verificarStepUp } from '@/lib/segurancaConta';

interface FinancialViewProps {
  onNavigate?: (view: string) => void;
}

export const FinancialView: React.FC<FinancialViewProps> = ({ onNavigate }) => {
  const { 
    transactions = [], 
    cashFlowSummary, 
    addTransaction, 
    updateTransaction, 
    deleteTransaction, 
    settleTransaction,
    corrigirBaixaFinanceira,
    papelDaConta,
    markTransactionAsPaidOrReceived,
    reconcileTransaction,
    unreconcileTransaction,
    batchReconcileTransactions,
    generateDueSoonFinancialAlerts,
    sendFinancialReminder,
    generateReceivableFromContract,
    contracts = [], 
    serviceOrders = [], 
    clients = [], 
    currentProfile,
    organization
  } = usePrevSafe();

  // Navigation & Tabs
  const [activeTab, setActiveTab] = useState<'overview' | 'receivables' | 'payables' | 'reconciliation' | 'alerts' | 'dre' | 'billing'>('overview');
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [reconciliationFilter, setReconciliationFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState<'30' | '60' | '90' | 'ALL'>('ALL');

  // Modals state
  const [isNewTxModalOpen, setIsNewTxModalOpen] = useState(false);
  const [txTypeToCreate, setTxTypeToCreate] = useState<FinancialTransactionType>('RECEIVABLE');
  const [selectedTxForSettlement, setSelectedTxForSettlement] = useState<FinancialTransaction | null>(null);
  const [selectedTxForReceipt, setSelectedTxForReceipt] = useState<FinancialTransaction | null>(null);
  const [selectedTxForReconciliation, setSelectedTxForReconciliation] = useState<FinancialTransaction | null>(null);
  const [selectedTxForReminder, setSelectedTxForReminder] = useState<FinancialTransaction | null>(null);
  const [editingTx, setEditingTx] = useState<FinancialTransaction | null>(null);
  // Correcao controlada de baixa: so ADMIN/FINANCEIRO, com step-up.
  const podeCorrigirBaixa = ['ADMIN', 'FINANCEIRO'].includes(String(papelDaConta || '').trim().toUpperCase());
  const [correctionTx, setCorrectionTx] = useState<FinancialTransaction | null>(null);
  const [correctionDate, setCorrectionDate] = useState('');
  const [correctionMethod, setCorrectionMethod] = useState<FinancialPaymentMethod>('PIX');
  const [correctionAmount, setCorrectionAmount] = useState<number | ''>('');
  const [correctionDiscount, setCorrectionDiscount] = useState<number>(0);
  const [correctionInterest, setCorrectionInterest] = useState<number>(0);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionCredential, setCorrectionCredential] = useState('');
  const [correctionUsesCode, setCorrectionUsesCode] = useState(false);
  const [correctionError, setCorrectionError] = useState<string | null>(null);
  const [correctionSaving, setCorrectionSaving] = useState(false);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  // Settlement Form State
  const [settlementDate, setSettlementDate] = useState<string>(dataDeHoje());
  const [settlementMethod, setSettlementMethod] = useState<FinancialPaymentMethod>('PIX');
  const [settlementDiscount, setSettlementDiscount] = useState<number>(0);
  const [settlementInterest, setSettlementInterest] = useState<number>(0);
  const [settlementNotes, setSettlementNotes] = useState<string>('');

  // New Transaction Form State
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newClientId, setNewClientId] = useState('');
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newCategory, setNewCategory] = useState<FinancialCategoryKey>('MENSALIDADE_SST');
  const [newAmount, setNewAmount] = useState<number | ''>('');
  const [newDueDate, setNewDueDate] = useState<string>(dataDeHoje());
  const [newPaymentMethod, setNewPaymentMethod] = useState<FinancialPaymentMethod>('BOLETO');
  const [newDocNumber, setNewDocNumber] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const showNotification = (msg: string) => {
    setActionSuccessMessage(msg);
    setTimeout(() => setActionSuccessMessage(null), 4000);
  };

  // Helper formatting
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    try {
      const [y, m, d] = dateStr.split('T')[0].split('-');
      return `${d}/${m}/${y}`;
    } catch {
      return dateStr;
    }
  };

  // Filtered lists
  const receivables = useMemo(() => {
    return transactions.filter(t => t.type === 'RECEIVABLE');
  }, [transactions]);

  const payables = useMemo(() => {
    return transactions.filter(t => t.type === 'PAYABLE');
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    let list = transactions;

    if (activeTab === 'receivables') {
      list = list.filter(t => t.type === 'RECEIVABLE');
    } else if (activeTab === 'payables') {
      list = list.filter(t => t.type === 'PAYABLE');
    }

    if (statusFilter !== 'ALL') {
      list = list.filter(t => t.status === statusFilter);
    }

    if (categoryFilter !== 'ALL') {
      list = list.filter(t => t.category === categoryFilter);
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter(t => 
        t.title.toLowerCase().includes(term) ||
        (t.client_name && t.client_name.toLowerCase().includes(term)) ||
        (t.supplier_name && t.supplier_name.toLowerCase().includes(term)) ||
        (t.document_number && t.document_number.toLowerCase().includes(term)) ||
        t.category_name.toLowerCase().includes(term)
      );
    }

    return list.sort((a, b) => new Date(b.due_date).getTime() - new Date(a.due_date).getTime());
  }, [transactions, activeTab, statusFilter, categoryFilter, searchTerm]);

  // Grafico de caixa realizado: ultimos 6 meses do calendario, somando
  // apenas titulos baixados (PAID) pela data de pagamento. Sem historico
  // fixo, sem projecao por multiplicador e sem saldo de abertura.
  const cashFlowTimelineData = useMemo(() => {
    const hoje = new Date();
    const meses: { chave: string; mes: string; entradas: number; saidas: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
      const chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const rotulo = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
      meses.push({ chave, mes: `${rotulo}/${String(d.getFullYear()).slice(-2)}`, entradas: 0, saidas: 0 });
    }
    transactions.forEach(tx => {
      if (tx.status !== 'PAID' || !tx.payment_date) return;
      const alvo = meses.find(m => m.chave === tx.payment_date!.slice(0, 7));
      if (!alvo) return;
      if (tx.type === 'RECEIVABLE') alvo.entradas += tx.final_amount;
      else if (tx.type === 'PAYABLE') alvo.saidas += tx.final_amount;
    });
    return meses;
  }, [transactions]);

  const semCaixaRealizado = cashFlowTimelineData.every(m => m.entradas === 0 && m.saidas === 0);

  // Resumo de caixa do mes (substitui o DRE por percentuais): titulos
  // baixados com data de pagamento no mes corrente, agrupados pela
  // categoria real do titulo. Nao e demonstrativo contabil.
  const resumoCaixaMes = useMemo(() => {
    const hoje = new Date();
    const chaveMes = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
    const rotuloMes = hoje.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    const entradasPorCategoria: Record<string, number> = {};
    const saidasPorCategoria: Record<string, number> = {};
    transactions.forEach(tx => {
      if (tx.status !== 'PAID' || !tx.payment_date || tx.payment_date.slice(0, 7) !== chaveMes) return;
      const mapa = tx.type === 'RECEIVABLE' ? entradasPorCategoria : saidasPorCategoria;
      mapa[tx.category_name] = (mapa[tx.category_name] || 0) + tx.final_amount;
    });
    const paraLista = (mapa: Record<string, number>) =>
      Object.entries(mapa).map(([nome, valor]) => ({ nome, valor })).sort((a, b) => b.valor - a.valor);
    const entradas = paraLista(entradasPorCategoria);
    const saidas = paraLista(saidasPorCategoria);
    const totalEntradas = entradas.reduce((s, i) => s + i.valor, 0);
    const totalSaidas = saidas.reduce((s, i) => s + i.valor, 0);
    return { rotuloMes, entradas, saidas, totalEntradas, totalSaidas, resultado: totalEntradas - totalSaidas };
  }, [transactions]);

  const contratosAtivos = useMemo(() => contracts.filter(c => c.status === 'ACTIVE'), [contracts]);
  const ordensConcluidas = useMemo(() => serviceOrders.filter(os => os.status === 'COMPLETED'), [serviceOrders]);

  // Category Distribution Data
  const revenueByCategoryData = useMemo(() => {
    const map: Record<string, number> = {};
    receivables.filter(r => r.status !== 'CANCELLED').forEach(r => {
      map[r.category_name] = (map[r.category_name] || 0) + r.final_amount;
    });
    const colors = ['#10b981', '#3b82f6', '#8b5cf6', '#f59e0b', '#06b6d4', '#ec4899'];
    return Object.entries(map).map(([name, value], idx) => ({
      name,
      value,
      color: colors[idx % colors.length]
    }));
  }, [receivables]);

  const expenseByCategoryData = useMemo(() => {
    const map: Record<string, number> = {};
    payables.filter(p => p.status !== 'CANCELLED').forEach(p => {
      map[p.category_name] = (map[p.category_name] || 0) + p.final_amount;
    });
    const colors = ['#ef4444', '#f97316', '#eab308', '#6366f1', '#14b8a6', '#a855f7'];
    return Object.entries(map).map(([name, value], idx) => ({
      name,
      value,
      color: colors[idx % colors.length]
    }));
  }, [payables]);

  // Handlers
  const handleOpenNewModal = (type: FinancialTransactionType) => {
    setTxTypeToCreate(type);
    setNewTitle('');
    setNewDescription('');
    setNewClientId(clients[0]?.id || '');
    setNewSupplierName('');
    setNewCategory(type === 'RECEIVABLE' ? 'MENSALIDADE_SST' : 'HONORARIOS_MEDICOS');
    setNewAmount('');
    setNewDueDate(dataDeHoje());
    setNewPaymentMethod(type === 'RECEIVABLE' ? 'BOLETO' : 'PIX');
    setNewDocNumber('');
    setNewNotes('');
    setIsNewTxModalOpen(true);
  };

  const handleSaveNewTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAmount || Number(newAmount) <= 0) {
      alert('Preencha o título e um valor válido.');
      return;
    }

    const selectedClient = clients.find(c => c.id === newClientId);

    let catName = 'Outros Serviços SST';
    if (newCategory === 'MENSALIDADE_SST') catName = 'Mensalidade de Gestão SST';
    else if (newCategory === 'ELABORACAO_PGR_PCMSO') catName = 'Elaboração PGR / PCMSO';
    else if (newCategory === 'LAUDOS_LTCAT_INSALUBRIDADE') catName = 'Laudos Técnicos (LTCAT / Insalubridade)';
    else if (newCategory === 'EXAMES_CLINICOS_ASO') catName = 'Exames Médicos & ASO';
    else if (newCategory === 'TREINAMENTOS_NR') catName = 'Treinamentos de NRs';
    else if (newCategory === 'EVENTOS_ESOCIAL_SST') catName = 'Transmissão eSocial SST';
    else if (newCategory === 'HONORARIOS_MEDICOS') catName = 'Honorários Médicos (PCMSO)';
    else if (newCategory === 'HONORARIOS_ENGENHARIA_TECNICO') catName = 'Honorários Engenharia & Técnicos';
    else if (newCategory === 'CLINICAS_LABORATORIOS_PARCEIROS') catName = 'Clínicas & Laboratórios Credenciados';
    else if (newCategory === 'CALIBRACAO_EQUIPAMENTOS') catName = 'Calibração de Equipamentos SST';
    else if (newCategory === 'SOFTWARES_LICENCAS') catName = 'Softwares, Nuvem & Licenças';
    else if (newCategory === 'ALUGUEL_INSTALACOES') catName = 'Aluguel & Infraestrutura Física';
    else if (newCategory === 'IMPOSTOS_TRIBUTOS') catName = 'Impostos & Tributos';
    else if (newCategory === 'MARKETING_COMERCIAL') catName = 'Marketing & Comercial';
    else if (newCategory === 'DESPESAS_ADMINISTRATIVAS') catName = 'Despesas Administrativas';

    addTransaction({
      type: txTypeToCreate,
      title: newTitle.trim(),
      description: newDescription.trim() || undefined,
      client_id: txTypeToCreate === 'RECEIVABLE' ? newClientId : undefined,
      client_name: txTypeToCreate === 'RECEIVABLE' ? (selectedClient?.trade_name || selectedClient?.legal_name || 'Cliente PrevSafe') : undefined,
      supplier_name: txTypeToCreate === 'PAYABLE' ? newSupplierName.trim() : undefined,
      category: newCategory,
      category_name: catName,
      amount: Number(newAmount),
      discount: 0,
      fine_interest: 0,
      final_amount: Number(newAmount),
      due_date: newDueDate,
      payment_method: newPaymentMethod,
      document_number: newDocNumber.trim() || undefined,
      notes: newNotes.trim() || undefined,
      status: 'PENDING'
    });

    setIsNewTxModalOpen(false);
    showNotification(`✅ Lançamento financeiro "${newTitle}" criado com sucesso!`);
  };

  const handleOpenSettlement = (tx: FinancialTransaction) => {
    setSelectedTxForSettlement(tx);
    setSettlementDate(dataDeHoje());
    setSettlementMethod(tx.payment_method || 'PIX');
    setSettlementDiscount(tx.discount || 0);
    setSettlementInterest(tx.fine_interest || 0);
    setSettlementNotes('');
  };

  const handleOpenCorrection = async (tx: FinancialTransaction) => {
    setCorrectionTx(tx);
    setCorrectionDate(tx.payment_date || tx.due_date || dataDeHoje());
    setCorrectionMethod(tx.payment_method || 'PIX');
    setCorrectionAmount(tx.amount);
    setCorrectionDiscount(tx.discount || 0);
    setCorrectionInterest(tx.fine_interest || 0);
    setCorrectionReason('');
    setCorrectionCredential('');
    setCorrectionError(null);
    setCorrectionUsesCode(await contaTemTotpVerificado().catch(() => false));
  };

  const handleConfirmCorrection = async () => {
    if (!correctionTx || correctionSaving) return;
    if (!correctionReason.trim()) { setCorrectionError('Informe o motivo da correção. Ele fica registrado na auditoria.'); return; }
    if (!correctionDate) { setCorrectionError('Informe a data correta do recebimento/pagamento.'); return; }
    if (correctionDate > dataDeHoje()) { setCorrectionError('A data do recebimento/pagamento não pode ser futura.'); return; }
    if (correctionAmount === '' || Number(correctionAmount) <= 0) { setCorrectionError('Informe um valor maior que zero.'); return; }
    if (!correctionCredential) { setCorrectionError(correctionUsesCode ? 'Digite o código do autenticador para confirmar.' : 'Digite sua senha para confirmar.'); return; }
    setCorrectionSaving(true);
    setCorrectionError(null);
    try {
      const stepUp = await verificarStepUp(correctionCredential);
      if (!stepUp.success) { setCorrectionError(stepUp.message || 'Confirmação recusada. Nada foi alterado.'); return; }
      const ok = corrigirBaixaFinanceira(correctionTx.id, {
        payment_date: correctionDate,
        payment_method: correctionMethod,
        amount: Number(correctionAmount),
        discount: Number(correctionDiscount) || 0,
        fine_interest: Number(correctionInterest) || 0,
        reason: correctionReason.trim()
      });
      if (!ok) { setCorrectionError('Correção recusada: confira papel, data e valores. Nada foi alterado.'); return; }
      showNotification(`✅ ${correctionTx.type === 'RECEIVABLE' ? 'Recebimento' : 'Pagamento'} de "${correctionTx.title}" corrigido e registrado na auditoria.`);
      setCorrectionTx(null);
      setCorrectionCredential('');
    } finally {
      setCorrectionSaving(false);
    }
  };

  const handleConfirmSettlement = () => {
    if (!selectedTxForSettlement) return;

    settleTransaction(selectedTxForSettlement.id, {
      payment_date: settlementDate,
      payment_method: settlementMethod,
      discount: Number(settlementDiscount) || 0,
      fine_interest: Number(settlementInterest) || 0,
      notes: settlementNotes.trim() || undefined
    });

    showNotification(`💰 Título "${selectedTxForSettlement.title}" liquidado com sucesso!`);
    setSelectedTxForSettlement(null);
  };

  // As parcelas entram em Contas a Receber na assinatura do contrato. O lote
  // so completa o que faltar - contrato assinado antes do plano existir, por
  // exemplo. Antes ele lancava o valor TOTAL de cada contrato a cada mes.
  const handleBatchContractBilling = () => {
    let parcelas = 0;
    const semPlano: string[] = [];
    contracts.filter(contract => contract.status === 'ACTIVE').forEach(contract => {
      const r = generateReceivableFromContract(contract.id);
      parcelas += r.criadas.length;
      if (r.criadas.length === 0 && r.motivo && !r.motivo.startsWith('Todas as parcelas')) semPlano.push(contract.contract_number);
    });

    const partes: string[] = [];
    partes.push(parcelas > 0
      ? `${parcelas} parcela(s) de contratos lançada(s) em Contas a Receber.`
      : 'Nenhuma parcela a lançar: as dos contratos ativos já estão em Contas a Receber.');
    if (semPlano.length > 0) partes.push(`Sem plano de pagamento completo: ${semPlano.join(', ')}.`);
    showNotification(partes.join(' '));
  };

  const copyPixToClipboard = (text: string) => {
    if (!text.trim()) return;
    navigator.clipboard.writeText(text);
    setCopiedPix(true);
    setTimeout(() => setCopiedPix(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {actionSuccessMessage && (
        <div className="fixed top-20 right-6 z-50 bg-marca-suave border border-marca-borda text-marca-escura px-4 py-3 rounded-xl shadow-sm backdrop-blur-md flex items-center space-x-3 animate-in fade-in slide-in-from-top-2 duration-300">
          <ShieldCheck className="w-5 h-5 text-marca-escura shrink-0" />
          <span className="text-sm font-medium">{actionSuccessMessage}</span>
        </div>
      )}

      <CabecalhoDePagina
        eyebrow="Comercial e financeiro"
        titulo="Fluxo de caixa"
        subtitulo="Contas a receber, a pagar e o resultado do mês. A mensalidade dos contratos entra pelo faturamento."
        acoes={
          <>
            <Botao id="btn-new-receivable" variante="primario" icone={Plus} onClick={() => handleOpenNewModal('RECEIVABLE')}>
              Nova receita
            </Botao>
            <Botao id="btn-new-payable" icone={Plus} onClick={() => handleOpenNewModal('PAYABLE')}>
              Nova despesa
            </Botao>
            <Botao
              id="btn-batch-contract-billing"
              icone={RefreshCw}
              onClick={handleBatchContractBilling}
              title="Gera a cobrança da mensalidade de todos os contratos ativos"
            >
              Faturar contratos
            </Botao>
          </>
        }
      />

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        {/* Saldo Atual */}
        <div className="bg-superficie p-3.5 rounded-xl border border-borda relative overflow-hidden group hover:border-marca-escura transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">Recebido − Pago (no sistema)</span>
            <div className="w-6 h-6 rounded-lg bg-marca-suave border border-marca-borda flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5 text-marca-escura" />
            </div>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-marca-escura tracking-tight">
              {formatCurrency(cashFlowSummary.current_balance)}
            </div>
            <div className="mt-0.5 text-[11px] text-tinta-2">
              Sem saldo de abertura cadastrado — não é o saldo da conta.
            </div>
          </div>
        </div>

        {/* A Receber no Mês */}
        <div className="bg-superficie p-3.5 rounded-xl border border-borda relative overflow-hidden group hover:border-teal-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">A Receber (Mês)</span>
            <div className="w-6 h-6 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-teal-700" />
            </div>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-teal-700 tracking-tight">
              {formatCurrency(cashFlowSummary.total_receivable_month)}
            </div>
            <div className="mt-0.5 text-[11px] text-tinta-2 truncate">
              Realizado: <span className="text-marca-escura font-medium">{formatCurrency(cashFlowSummary.received_month)}</span>
            </div>
          </div>
        </div>

        {/* A Pagar no Mês */}
        <div className="bg-superficie p-3.5 rounded-xl border border-borda relative overflow-hidden group hover:border-rose-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">A Pagar (Mês)</span>
            <div className="w-6 h-6 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
              <TrendingDown className="w-3.5 h-3.5 text-rose-700" />
            </div>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-rose-700 tracking-tight">
              {formatCurrency(cashFlowSummary.total_payable_month)}
            </div>
            <div className="mt-0.5 text-[11px] text-tinta-2 truncate">
              Quitado: <span className="text-tinta font-medium">{formatCurrency(cashFlowSummary.paid_month)}</span>
            </div>
          </div>
        </div>

        {/* Status de Conciliação Bancária */}
        <div 
          onClick={() => setActiveTab('reconciliation')}
          className="bg-superficie p-3.5 rounded-xl border border-borda hover:border-marca-escura transition cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">Conferência manual</span>
            <div className="w-6 h-6 rounded-lg bg-teal-500/10 border border-teal-500/30 flex items-center justify-center">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
            </div>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-teal-700 tracking-tight flex items-center space-x-1.5">
              <span>{cashFlowSummary.reconciled_count || 0}</span>
              <span className="text-xs text-tinta-2 font-normal">/ {transactions.length} títulos</span>
            </div>
            <div className="mt-0.5 text-[11px] text-amber-700 truncate">
              {cashFlowSummary.pending_reconciliation_count || 0} pendentes de conferência
            </div>
          </div>
        </div>

        {/* Alertas de Vencimento Próximo */}
        <div 
          onClick={() => setActiveTab('alerts')}
          className="bg-superficie p-3.5 rounded-xl border border-borda hover:border-amber-500/60 transition cursor-pointer group relative overflow-hidden"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">Alertas Vencimento</span>
            <div className="w-6 h-6 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center">
              <BellRing className="w-3.5 h-3.5 text-amber-700" />
            </div>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-amber-700 tracking-tight flex items-center space-x-1.5">
              <span>{cashFlowSummary.due_soon_count || 0}</span>
              <span className="text-xs text-tinta-2 font-normal">a vencer (5d)</span>
            </div>
            <div className="mt-0.5 text-[11px] text-rose-700 truncate font-semibold">
              {cashFlowSummary.overdue_count || 0} títulos em atraso
            </div>
          </div>
        </div>

        {/* Inadimplência & Atrasos */}
        <div className="bg-superficie p-3.5 rounded-xl border border-borda relative overflow-hidden group hover:border-amber-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-tinta-2 uppercase tracking-wider">Inadimplência</span>
            <div className="w-6 h-6 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-700" />
            </div>
          </div>
          <div className="mt-1.5">
            <div className="text-lg font-bold text-rose-700 tracking-tight">
              {cashFlowSummary.default_rate_percent}%
            </div>
            <div className="mt-0.5 text-[11px] text-tinta-2 truncate">
              Vencidos: <span className="text-rose-700 font-semibold">{formatCurrency(cashFlowSummary.overdue_receivables)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between border-b border-borda pb-3 gap-3">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 max-w-full">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2 whitespace-nowrap ${
              activeTab === 'overview'
                ? 'bg-marca-suave text-marca-escura border border-marca-borda'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Fluxo de Caixa & Gráficos</span>
          </button>

          <button
            onClick={() => setActiveTab('receivables')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2 whitespace-nowrap ${
              activeTab === 'receivables'
                ? 'bg-teal-500/20 text-teal-800 border border-teal-500/40'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Contas a Receber ({receivables.length})</span>
            {cashFlowSummary.overdue_receivables > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('payables')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2 whitespace-nowrap ${
              activeTab === 'payables'
                ? 'bg-rose-500/20 text-rose-800 border border-rose-500/40'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <TrendingDown className="w-4 h-4" />
            <span>Contas a Pagar ({payables.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('reconciliation')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2 whitespace-nowrap ${
              activeTab === 'reconciliation'
                ? 'bg-teal-500/20 text-teal-800 border border-teal-500/40'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Conferência manual ({cashFlowSummary.pending_reconciliation_count || 0} pendentes)</span>
          </button>

          <button
            onClick={() => setActiveTab('alerts')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2 whitespace-nowrap ${
              activeTab === 'alerts'
                ? 'bg-amber-500/20 text-amber-800 border border-amber-500/40'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <BellRing className="w-4 h-4 text-amber-700" />
            <span>Alertas de Vencimento ({ (cashFlowSummary.due_soon_count || 0) + (cashFlowSummary.overdue_count || 0) })</span>
          </button>

          <button
            onClick={() => setActiveTab('dre')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2 whitespace-nowrap ${
              activeTab === 'dre'
                ? 'bg-teal-500/20 text-teal-800 border border-teal-500/40'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <PieChartIcon className="w-4 h-4" />
            <span>Resumo de caixa do mês</span>
          </button>

          <button
            onClick={() => setActiveTab('billing')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2 whitespace-nowrap ${
              activeTab === 'billing'
                ? 'bg-amber-500/20 text-amber-800 border border-amber-500/40'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <FileSignature className="w-4 h-4" />
            <span>Faturamento de Contratos & OS</span>
          </button>
        </div>

        {/* Global Filter Search Bar (for lists) */}
        {(activeTab === 'receivables' || activeTab === 'payables' || activeTab === 'overview') && (
          <div className="flex items-center space-x-2">
            <div className="relative min-w-[180px] sm:min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-tinta-2 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filtrar por cliente, título, doc..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-superficie border border-borda rounded-xl pl-8 pr-3 py-1.5 text-xs text-tinta placeholder-tinta-3 focus:outline-none focus:border-marca-escura"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-superficie border border-borda rounded-xl px-2.5 py-1.5 text-xs text-tinta focus:outline-none focus:border-marca-escura"
            >
              <option value="ALL">Status: Todos</option>
              <option value="PENDING">Pendentes / A Vencer</option>
              <option value="OVERDUE">Vencidos (Atraso)</option>
              <option value="PAID">Liquidados / Pagos</option>
            </select>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: VISÃO GERAL / FLUXO DE CAIXA */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Main Chart Card */}
          <div className="bg-superficie p-5 rounded-2xl border border-borda">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div>
                <h3 className="text-base font-bold text-tinta flex items-center space-x-2">
                  <BarChart3 className="w-4 h-4 text-marca-escura" />
                  <span>Caixa realizado — últimos 6 meses</span>
                </h3>
                <p className="text-xs text-tinta-2">
                  Entradas e saídas dos títulos baixados, pela data de pagamento. Meses sem baixa aparecem zerados; não há projeção.
                </p>
              </div>

              <div className="flex items-center space-x-3 text-xs">
                <div className="flex items-center space-x-1.5">
                  <div className="w-3 h-3 rounded-sm bg-marca" />
                  <span className="text-tinta">Entradas (Receitas)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <div className="w-3 h-3 rounded-sm bg-rose-500" />
                  <span className="text-tinta">Saídas (Custos/Despesas)</span>
                </div>
              </div>
            </div>

            {semCaixaRealizado ? (
              <div className="h-[280px] w-full flex items-center justify-center text-center text-xs text-tinta-2 px-6">
                Sem títulos baixados nos últimos 6 meses. Quando houver recebimento ou pagamento baixado com data, ele aparece aqui.
              </div>
            ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={cashFlowTimelineData}>
                  <defs>
                    <linearGradient id="colorEntradas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                    </linearGradient>
                    <linearGradient id="colorSaidas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="mes" stroke="#94a3b8" fontSize={11} />
                  <YAxis 
                    stroke="#94a3b8" 
                    fontSize={11} 
                    tickFormatter={(val) => `R$ ${(val / 1000).toFixed(0)}k`} 
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    formatter={(value: any) => [formatCurrency(Number(value)), '']}
                  />
                  <Area type="monotone" dataKey="entradas" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorEntradas)" name="Receitas" />
                  <Area type="monotone" dataKey="saidas" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorSaidas)" name="Despesas" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            )}
          </div>

          {/* Breakdown Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Receitas por Linha de Serviço */}
            <div className="bg-superficie p-5 rounded-2xl border border-borda">
              <h4 className="text-sm font-bold text-tinta mb-1 flex items-center space-x-2">
                <TrendingUp className="w-4 h-4 text-marca-escura" />
                <span>Títulos a receber por categoria</span>
              </h4>
              <p className="text-xs text-tinta-2 mb-4">
                Soma dos títulos lançados (todos os períodos, exceto cancelados) — não é faturamento do mês.
              </p>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={revenueByCategoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {revenueByCategoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                      formatter={(val: any) => [formatCurrency(Number(val)), 'Total']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {revenueByCategoryData.length === 0 && (
                <p className="text-xs text-tinta-2">Sem títulos a receber lançados.</p>
              )}
              <div className="grid grid-cols-2 gap-2 mt-2">
                {revenueByCategoryData.map((item, idx) => (
                  <div key={idx} className="flex items-center space-x-2 text-[11px]">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-tinta truncate">{item.name}:</span>
                    <span className="font-semibold text-tinta">{formatCurrency(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Despesas por Categoria */}
            <div className="bg-superficie p-5 rounded-2xl border border-borda">
              <h4 className="text-sm font-bold text-tinta mb-1 flex items-center space-x-2">
                <TrendingDown className="w-4 h-4 text-rose-700" />
                <span>Títulos a pagar por categoria</span>
              </h4>
              <p className="text-xs text-tinta-2 mb-4">
                Soma dos títulos lançados (todos os períodos, exceto cancelados).
              </p>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseByCategoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {expenseByCategoryData.map((entry, index) => (
                        <Cell key={`cell-exp-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '11px' }}
                      formatter={(val: any) => [formatCurrency(Number(val)), 'Total']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {expenseByCategoryData.length === 0 && (
                <p className="text-xs text-tinta-2">Sem títulos a pagar lançados.</p>
              )}
              <div className="grid grid-cols-2 gap-2 mt-2">
                {expenseByCategoryData.map((item, idx) => (
                  <div key={idx} className="flex items-center space-x-2 text-[11px]">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-tinta truncate">{item.name}:</span>
                    <span className="font-semibold text-tinta">{formatCurrency(item.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Action Matrix for SST Financial Workflows */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-superficie border border-borda hover:border-marca-escura transition cursor-pointer" onClick={() => setActiveTab('receivables')}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-tinta">Contas a Receber</span>
                <ChevronRight className="w-4 h-4 text-marca-escura" />
              </div>
              <p className="text-xs text-tinta-2">
                {receivables.filter(r => r.status === 'PENDING').length} títulos pendentes e {receivables.filter(r => r.status === 'OVERDUE').length} em atraso.
              </p>
              <div className="mt-3 text-sm font-bold text-marca-escura">
                {formatCurrency(receivables.reduce((acc, curr) => curr.status !== 'PAID' ? acc + curr.final_amount : acc, 0))} a liquidar
              </div>
            </div>

            <div className="p-4 rounded-xl bg-superficie border border-borda hover:border-rose-500/50 transition cursor-pointer" onClick={() => setActiveTab('payables')}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-tinta">Contas a Pagar</span>
                <ChevronRight className="w-4 h-4 text-rose-700" />
              </div>
              <p className="text-xs text-tinta-2">
                Honorários médicos, laudos credenciados e custos fixos operacionais.
              </p>
              <div className="mt-3 text-sm font-bold text-rose-700">
                {formatCurrency(payables.reduce((acc, curr) => curr.status !== 'PAID' ? acc + curr.final_amount : acc, 0))} a pagar
              </div>
            </div>

            <div className="p-4 rounded-xl bg-superficie border border-borda hover:border-teal-500/50 transition cursor-pointer" onClick={() => setActiveTab('dre')}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-tinta">Resumo de caixa do mês</span>
                <ChevronRight className="w-4 h-4 text-teal-700" />
              </div>
              <p className="text-xs text-tinta-2">
                Recebido e pago no mês, por categoria dos títulos baixados.
              </p>
              <div className="mt-3 text-sm font-bold text-teal-700">
                {formatCurrency(resumoCaixaMes.resultado)} no mês (recebido − pago)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2 & 3: CONTAS A RECEBER / CONTAS A PAGAR */}
      {/* ========================================================================= */}
      {(activeTab === 'receivables' || activeTab === 'payables') && (
        <div className="space-y-4">
          {/* Action Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-superficie p-4 rounded-xl border border-borda">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-tinta">
                Exibindo {filteredTransactions.length} lançamentos de {activeTab === 'receivables' ? 'Contas a Receber' : 'Contas a Pagar'}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleOpenNewModal(activeTab === 'receivables' ? 'RECEIVABLE' : 'PAYABLE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-tinta flex items-center space-x-1.5 transition ${
                  activeTab === 'receivables' ? 'bg-marca hover:bg-marca-escura' : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{activeTab === 'receivables' ? 'Novo Título a Receber' : 'Novo Título a Pagar'}</span>
              </button>
            </div>
          </div>

          {/* Transactions List */}
          <div className="bg-superficie rounded-2xl border border-borda overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-borda bg-fundo text-[11px] font-bold text-tinta-2 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Status / Baixa</th>
                    <th className="py-3.5 px-4">Conferência manual</th>
                    <th className="py-3.5 px-4">Título / Descrição</th>
                    <th className="py-3.5 px-4">{activeTab === 'receivables' ? 'Cliente' : 'Fornecedor / Credenciado'}</th>
                    <th className="py-3.5 px-4">Categoria SST</th>
                    <th className="py-3.5 px-4">Vencimento</th>
                    <th className="py-3.5 px-4 text-right">Valor Final</th>
                    <th className="py-3.5 px-4 text-center">Ações Rápidas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borda text-xs">
                  {filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-10 text-tinta-2">
                        Nenhum lançamento encontrado para os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => {
                      const isPaid = tx.status === 'PAID';
                      const isOverdue = tx.status === 'OVERDUE';
                      const isPending = tx.status === 'PENDING';
                      const reconStatus = tx.reconciliation_status || 'PENDING_RECONCILIATION';

                      return (
                        <tr 
                          key={tx.id} 
                          className="hover:bg-superficie-2 transition group"
                        >
                          {/* Status Badge & Quick Toggle */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex flex-col space-y-1">
                              {isPaid && (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-marca-suave text-marca-escura border border-marca-borda w-fit">
                                  <CheckCircle2 className="w-3 h-3 text-marca-escura" />
                                  <span>{tx.type === 'RECEIVABLE' ? 'Recebido' : 'Pago'}</span>
                                </span>
                              )}
                              {isOverdue && (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/15 text-rose-800 border border-rose-500/30 w-fit">
                                  <AlertTriangle className="w-3 h-3 text-rose-700" />
                                  <span>Vencido</span>
                                </span>
                              )}
                              {isPending && (
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-teal-500/15 text-teal-800 border border-teal-500/30 w-fit">
                                  <Clock className="w-3 h-3 text-teal-700" />
                                  <span>A Vencer</span>
                                </span>
                              )}

                              {/* Quick Mark toggle */}
                              <button
                                onClick={() => {
                                  if (!isPaid) {
                                    markTransactionAsPaidOrReceived(tx.id, { auto_reconcile: false });
                                    showNotification(`✅ Título "${tx.title}" marcado como ${tx.type === 'RECEIVABLE' ? 'RECEBIDO' : 'PAGO'}. A conferência manual continua pendente.`);
                                  } else {
                                    updateTransaction(tx.id, {
                                      status: 'PENDING',
                                      payment_date: undefined,
                                      reconciliation_status: 'PENDING_RECONCILIATION',
                                      reconciled_at: undefined,
                                      reconciled_by: undefined,
                                      reconciliation_ref: undefined
                                    });
                                    showNotification(`↩️ Título "${tx.title}" reaberto como PENDENTE.`);
                                  }
                                }}
                                className={`text-[11px] font-medium underline transition text-left ${
                                  isPaid ? 'text-tinta-2 hover:text-amber-700' : 'text-marca-escura hover:text-marca-escura'
                                }`}
                              >
                                {isPaid ? 'Reabrir pendência' : `Marcar como ${tx.type === 'RECEIVABLE' ? 'recebido' : 'pago'}`}
                              </button>
                            </div>
                          </td>

                          {/* Conciliação Bancária Status */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            {reconStatus === 'RECONCILED' && (
                              <button
                                onClick={() => setSelectedTxForReconciliation(tx)}
                                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-teal-500/10 text-teal-800 border border-teal-500/30 hover:bg-teal-500/20 transition"
                                title="Conferência manual registrada. Clique para ver detalhes"
                              >
                                <CheckCheck className="w-3 h-3 text-teal-700" />
                                <span>Conferido manualmente</span>
                              </button>
                            )}
                            {reconStatus === 'PENDING_RECONCILIATION' && (
                              <button
                                onClick={() => setSelectedTxForReconciliation(tx)}
                                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-500/10 text-amber-800 border border-amber-500/30 hover:bg-amber-500/20 transition"
                                title="Pendente de conferência manual. Clique para registrar"
                              >
                                <Clock className="w-3 h-3 text-amber-700" />
                                <span>Pendente</span>
                              </button>
                            )}
                            {reconStatus === 'DISCREPANCY' && (
                              <button
                                onClick={() => setSelectedTxForReconciliation(tx)}
                                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-500/10 text-rose-800 border border-rose-500/30 hover:bg-rose-500/20 transition"
                                title="Divergência registrada na conferência manual"
                              >
                                <AlertTriangle className="w-3 h-3 text-rose-700" />
                                <span>Divergência</span>
                              </button>
                            )}
                            {reconStatus === 'UNRECONCILED' && (
                              <button
                                onClick={() => setSelectedTxForReconciliation(tx)}
                                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-superficie-2 text-tinta-2 border border-borda hover:bg-superficie-3 transition"
                              >
                                <span>Não conferido</span>
                              </button>
                            )}
                            {tx.reconciliation_ref && (
                              <div className="text-[11px] text-tinta-2 font-mono mt-0.5">
                                Ref. informada: {tx.reconciliation_ref}
                              </div>
                            )}
                          </td>

                          {/* Title & Document */}
                          <td className="py-3 px-4">
                            <div className="font-semibold text-tinta max-w-[260px] truncate" title={tx.title}>
                              {tx.title}
                            </div>
                            <div className="text-[11px] text-tinta-2 flex items-center space-x-2 mt-0.5">
                              {tx.document_number && (
                                <span className="font-mono bg-superficie-2 px-1.5 py-0.2 rounded border border-borda">
                                  {tx.document_number}
                                </span>
                              )}
                              {tx.payment_method && (
                                <span>{tx.payment_method}</span>
                              )}
                            </div>
                          </td>

                          {/* Client or Supplier */}
                          <td className="py-3 px-4 text-tinta max-w-[180px] truncate">
                            {activeTab === 'receivables' ? (
                              <div className="flex items-center space-x-1.5" title={tx.client_name}>
                                <Building className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                                <span>{tx.client_name || 'Cliente Geral'}</span>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-1.5" title={tx.supplier_name}>
                                <User className="w-3.5 h-3.5 text-rose-700 shrink-0" />
                                <span>{tx.supplier_name || 'Fornecedor PrevSafe'}</span>
                              </div>
                            )}
                          </td>

                          {/* Category */}
                          <td className="py-3 px-4 text-tinta">
                            <span className="text-[11px] px-2 py-0.5 rounded-md bg-superficie-2 border border-borda text-tinta">
                              {tx.category_name}
                            </span>
                          </td>

                          {/* Due Date */}
                          <td className="py-3 px-4 whitespace-nowrap text-tinta">
                            <div className="flex items-center space-x-1 font-mono text-[11px]">
                              <Calendar className="w-3 h-3 text-tinta-2" />
                              <span>{formatDate(tx.due_date)}</span>
                            </div>
                            {tx.payment_date && (
                              <div className="text-[11px] text-marca-escura font-mono mt-0.5">
                                Pago em: {formatDate(tx.payment_date)}
                              </div>
                            )}
                          </td>

                          {/* Final Amount */}
                          <td className="py-3 px-4 whitespace-nowrap text-right">
                            <div className={`font-bold font-mono text-sm ${
                              tx.type === 'RECEIVABLE' ? 'text-marca-escura' : 'text-rose-700'
                            }`}>
                              {tx.type === 'RECEIVABLE' ? '+' : '-'} {formatCurrency(tx.final_amount)}
                            </div>
                            {tx.discount ? (
                              <div className="text-[11px] text-tinta-2">Desc: -{formatCurrency(tx.discount)}</div>
                            ) : null}
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 whitespace-nowrap text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              {/* Baixar Detalhada */}
                              {!isPaid && (
                                <button
                                  onClick={() => handleOpenSettlement(tx)}
                                  className="p-1.5 rounded-lg bg-marca-suave hover:bg-marca-borda text-marca-escura transition"
                                  title="Liquidação Detalhada (Juros/Desconto)"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Conciliação Modal */}
                              <button
                                onClick={() => setSelectedTxForReconciliation(tx)}
                                className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 transition"
                                title="Registrar conferência manual"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                              </button>

                              {/* Lembrete de Cobrança / Notificação */}
                              {tx.type === 'RECEIVABLE' && !isPaid && (
                                <button
                                  onClick={() => setSelectedTxForReminder(tx)}
                                  className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition"
                                  title="Enviar Lembrete de Vencimento (WhatsApp / Email)"
                                >
                                  <BellRing className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Recibo / Fatura */}
                              {tx.type === 'RECEIVABLE' && (
                                <button
                                  onClick={() => setSelectedTxForReceipt(tx)}
                                  className="p-1.5 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-tinta hover:text-tinta transition"
                                  title="Visualizar Recibo / Fatura Timbrada"
                                >
                                  <FileText className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Corrigir baixa: so ADMIN/FINANCEIRO, com senha/codigo */}
                              {isPaid && podeCorrigirBaixa && (
                                <button
                                  onClick={() => handleOpenCorrection(tx)}
                                  className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 transition"
                                  title={tx.type === 'RECEIVABLE' ? 'Corrigir recebimento (data/valor/forma) com senha' : 'Corrigir pagamento (data/valor/forma) com senha'}
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {/* Excluir */}
                              <button
                                onClick={() => {
                                  if (confirm(`Deseja realmente excluir o lançamento "${tx.title}"?`)) {
                                    deleteTransaction(tx.id);
                                    showNotification('Lançamento removido do financeiro.');
                                  }
                                }}
                                className="p-1.5 rounded-lg bg-superficie-2 hover:bg-rose-100 text-rose-700 transition"
                                title="Excluir Lançamento"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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

      {/* ========================================================================= */}
      {/* TAB: CONCILIAÇÃO BANCÁRIA */}
      {/* ========================================================================= */}
      {activeTab === 'reconciliation' && (
        <ReconciliationTab
          transactions={transactions}
          onOpenReconcileModal={(tx) => setSelectedTxForReconciliation(tx)}
          onQuickReconcile={(id) => {
            reconcileTransaction(id);
            showNotification('✅ Conferência manual registrada. O status de pagamento do título não foi alterado.');
          }}
          onBatchReconcile={(ids) => {
            const count = batchReconcileTransactions(ids);
            showNotification(`✅ Conferência manual registrada para ${count} título(s). Nenhum título foi baixado por isso.`);
          }}
          onUnreconcile={(id, reason) => {
            unreconcileTransaction(id, reason);
            showNotification('↩️ Conferência manual estornada.');
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB: ALERTAS DE VENCIMENTO PRÓXIMO */}
      {/* ========================================================================= */}
      {activeTab === 'alerts' && (
        <DueSoonAlertsTab
          transactions={transactions}
          onTriggerAlertScan={(days) => {
            const res = generateDueSoonFinancialAlerts();
            return { dueSoonCount: res.dueSoonCount, overdueCount: res.overdueCount };
          }}
          onOpenReminderModal={(tx) => setSelectedTxForReminder(tx)}
          onOpenSettlementModal={(tx) => handleOpenSettlement(tx)}
          onMarkAsPaidOrReceived={(id) => {
            markTransactionAsPaidOrReceived(id, { auto_reconcile: false });
            showNotification('💰 Título liquidado. A conferência manual continua pendente.');
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* TAB 4: RESUMO DE CAIXA DO MES (substitui o DRE por percentuais) */}
      {/* ========================================================================= */}
      {activeTab === 'dre' && (
        <div className="space-y-6">
          <div className="bg-superficie p-6 rounded-2xl border border-borda">
            <div className="mb-6 pb-4 border-b border-borda">
              <h3 className="text-lg font-bold text-tinta flex items-center space-x-2">
                <PieChartIcon className="w-5 h-5 text-teal-700" />
                <span>Resumo de caixa por categoria — {resumoCaixaMes.rotuloMes}</span>
              </h3>
              <p className="text-xs text-tinta-2 mt-1">
                Só títulos baixados com data de pagamento neste mês, agrupados pela categoria do título.
                Não é DRE nem demonstrativo contábil: não apura imposto, margem nem lucro.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs sm:text-sm">
              <div className="space-y-2">
                <div className="p-3.5 rounded-xl bg-superficie-2 border border-borda flex items-center justify-between font-bold text-tinta">
                  <span>Recebido no mês</span>
                  <span className="font-mono text-marca-escura text-base">{formatCurrency(resumoCaixaMes.totalEntradas)}</span>
                </div>
                {resumoCaixaMes.entradas.length === 0 ? (
                  <p className="text-xs text-tinta-2 px-1">Nenhum recebimento baixado neste mês.</p>
                ) : resumoCaixaMes.entradas.map(item => (
                  <div key={item.nome} className="flex justify-between px-3 py-1.5 text-xs text-tinta-2">
                    <span>• {item.nome}:</span>
                    <span className="text-tinta font-mono">{formatCurrency(item.valor)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="p-3.5 rounded-xl bg-superficie-2 border border-borda flex items-center justify-between font-bold text-tinta">
                  <span>Pago no mês</span>
                  <span className="font-mono text-rose-700 text-base">{formatCurrency(resumoCaixaMes.totalSaidas)}</span>
                </div>
                {resumoCaixaMes.saidas.length === 0 ? (
                  <p className="text-xs text-tinta-2 px-1">Nenhum pagamento baixado neste mês.</p>
                ) : resumoCaixaMes.saidas.map(item => (
                  <div key={item.nome} className="flex justify-between px-3 py-1.5 text-xs text-tinta-2">
                    <span>• {item.nome}:</span>
                    <span className="text-tinta font-mono">{formatCurrency(item.valor)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 bg-superficie p-4 rounded-xl border border-borda flex items-center justify-between font-bold text-tinta">
              <div>
                <div className="text-sm font-bold text-marca-escura">Resultado de caixa do mês (recebido − pago)</div>
                <span className="text-[11px] text-tinta-2 font-normal">Diferença entre baixas do mês; sem saldo de abertura, não é saldo em conta nem lucro.</span>
              </div>
              <span className="font-mono text-xl text-marca-escura">{formatCurrency(resumoCaixaMes.resultado)}</span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: FATURAMENTO DE CONTRATOS & ORDENS DE SERVIÇO */}
      {/* ========================================================================= */}
      {activeTab === 'billing' && (
        <div className="space-y-6">
          {/* Contracts Section */}
          <div className="bg-superficie p-5 rounded-2xl border border-borda">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-tinta flex items-center space-x-2">
                  <FileSignature className="w-4 h-4 text-teal-700" />
                  <span>Contratos ativos</span>
                </h3>
                <p className="text-xs text-tinta-2">
                  Lança em Contas a Receber as parcelas do plano de pagamento que ainda faltam. Nenhum boleto é gerado.
                </p>
              </div>

              <button
                onClick={handleBatchContractBilling}
                className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition active:scale-95 touch-manipulation"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Lançar parcelas que faltam</span>
              </button>
            </div>

            {contratosAtivos.length === 0 && (
              <p className="text-xs text-tinta-2">Nenhum contrato ativo.</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {contratosAtivos.map(contract => {
                const clientObj = clients.find(c => c.id === contract.client_id);
                const clientName = clientObj?.trade_name || clientObj?.legal_name || 'Cliente PrevSafe';
                return (
                  <div key={contract.id} className="p-4 rounded-xl bg-superficie border border-borda hover:border-teal-500/40 transition flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono text-tinta-2 mb-1">
                        <span>{contract.contract_number}</span>
                        <Estado tom={estadoDoContrato(contract).tom}>{estadoDoContrato(contract).rotulo}</Estado>
                      </div>
                      <h4 className="text-sm font-bold text-tinta truncate" title={contract.title}>
                        {contract.title}
                      </h4>
                      <p className="text-xs text-tinta-2 mt-1 flex items-center space-x-1">
                        <Building className="w-3.5 h-3.5 text-tinta-2 shrink-0" />
                        <span className="truncate">{clientName}</span>
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-borda flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-tinta-2 uppercase font-semibold">Valor do Contrato</span>
                        <div className="font-bold text-sm text-marca-escura font-mono">
                          {formatCurrency(contract.total_value)}
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          const r = generateReceivableFromContract(contract.id);
                          showNotification(r.criadas.length > 0
                            ? `${r.criadas.length} parcela(s) do contrato ${contract.contract_number} lançada(s) em Contas a Receber.`
                            : (r.motivo || 'Nada a lançar.'));
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-medium border border-borda transition"
                      >
                        Lançar parcelas
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Service Orders Ready to Bill */}
          <div className="bg-superficie p-5 rounded-2xl border border-borda">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-tinta flex items-center space-x-2">
                  <Briefcase className="w-4 h-4 text-marca-escura" />
                  <span>Ordens de serviço concluídas</span>
                </h3>
                <p className="text-xs text-tinta-2">
                  A OS não tem valor cadastrado, então o faturamento direto está desarmado: nenhum título é criado a partir daqui.
                </p>
              </div>
            </div>

            {ordensConcluidas.length === 0 && (
              <p className="text-xs text-tinta-2">Nenhuma ordem de serviço concluída.</p>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ordensConcluidas.map(os => {
                const clientObj = clients.find(c => c.id === os.client_id);
                const clientName = clientObj?.trade_name || clientObj?.legal_name || 'Cliente PrevSafe';
                const jaTemTitulo = transactions.some(tx => tx.service_order_id === os.id && tx.status !== 'CANCELLED');
                return (
                  <div key={os.id} className="p-4 rounded-xl bg-superficie border border-borda hover:border-marca-escura transition flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono text-tinta-2 mb-1">
                        <span>{os.os_number}</span>
                        <Estado tom={estadoDaOrdemDeServico(os).tom}>
                          {estadoDaOrdemDeServico(os).rotulo}
                        </Estado>
                      </div>
                      <h4 className="text-sm font-bold text-tinta truncate" title={os.title}>
                        {os.title}
                      </h4>
                      <p className="text-xs text-tinta-2 mt-1 flex items-center space-x-1">
                        <Building className="w-3.5 h-3.5 text-tinta-2 shrink-0" />
                        <span className="truncate">{clientName}</span>
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-borda flex items-center justify-between">
                      <div>
                        <span className="text-[11px] text-tinta-2 uppercase font-semibold">Valor do serviço</span>
                        <div className="font-bold text-sm text-tinta-2">
                          valor não informado
                        </div>
                        {jaTemTitulo && (
                          <div className="text-[11px] text-tinta-2 mt-0.5">Já existe título vinculado a esta OS.</div>
                        )}
                      </div>

                      {/* Fase 0: desarmado. A OS nao tem campo de valor; criar
                          titulo aqui exigiria inventar preco (era R$ 2.500 no
                          contexto, exibindo R$ 3.500). O clique so explica. */}
                      <button
                        onClick={() => showNotification(jaTemTitulo
                          ? `A OS ${os.os_number} já tem título em Contas a Receber; nenhum novo título foi criado.`
                          : `A OS ${os.os_number} não tem valor cadastrado, então nenhum título foi criado. Lance a receita em "Nova receita" com o valor conferido.`)}
                        className="px-2.5 py-1.5 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold border border-borda transition"
                      >
                        Faturar OS
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: NOVO LANÇAMENTO (RECEITA OU DESPESA) */}
      {/* ========================================================================= */}
      {isNewTxModalOpen && (
        <div className="fixed inset-0 z-50 bg-fundo backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-superficie border border-borda w-full max-w-lg rounded-2xl shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className={`p-4 border-b border-borda flex items-center justify-between ${
              txTypeToCreate === 'RECEIVABLE' ? 'bg-marca-suave' : 'bg-rose-50'
            }`}>
              <div className="flex items-center space-x-2.5">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  txTypeToCreate === 'RECEIVABLE' ? 'bg-marca-escura text-white' : 'bg-rose-700 text-white'
                }`}>
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-tinta">
                    {txTypeToCreate === 'RECEIVABLE' ? 'Novo Título a Receber (Receita SST)' : 'Novo Título a Pagar (Despesa / Custo)'}
                  </h3>
                  <p className="text-[11px] text-tinta-2">Preencha os dados do documento e condições financeiras</p>
                </div>
              </div>
              <button onClick={() => setIsNewTxModalOpen(false)} className="text-tinta-2 hover:text-tinta p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewTransaction} className="p-5 space-y-4 text-xs">
              {/* Title */}
              <div>
                <label className="block text-tinta font-medium mb-1">Título do Lançamento *</label>
                <input
                  type="text"
                  required
                  placeholder={txTypeToCreate === 'RECEIVABLE' ? 'Ex: Mensalidade SST S-2240 e Gestão de Riscos' : 'Ex: Honorários Médicos Dr. Roberto - PCMSO'}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta placeholder-tinta-3 focus:outline-none focus:border-marca-escura"
                />
              </div>

              {/* Client or Supplier */}
              {txTypeToCreate === 'RECEIVABLE' ? (
                <div>
                  <label className="block text-tinta font-medium mb-1">Cliente Vinculado</label>
                  <select
                    value={newClientId}
                    onChange={(e) => setNewClientId(e.target.value)}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta focus:outline-none focus:border-marca-escura"
                  >
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.trade_name || c.legal_name} ({c.document_number})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-tinta font-medium mb-1">Fornecedor / Profissional Credenciado *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Laboratório MedLab, Dr. Roberto Silva CRM/SP..."
                    value={newSupplierName}
                    onChange={(e) => setNewSupplierName(e.target.value)}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta placeholder-tinta-3 focus:outline-none focus:border-marca-escura"
                  />
                </div>
              )}

              {/* Category & Amount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta font-medium mb-1">Categoria SST</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as FinancialCategoryKey)}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta focus:outline-none focus:border-marca-escura"
                  >
                    {txTypeToCreate === 'RECEIVABLE' ? (
                      <>
                        <option value="MENSALIDADE_SST">Mensalidade de Gestão SST</option>
                        <option value="ELABORACAO_PGR_PCMSO">Elaboração PGR / PCMSO</option>
                        <option value="LAUDOS_LTCAT_INSALUBRIDADE">Laudos Técnicos (LTCAT / Insalubridade)</option>
                        <option value="EXAMES_CLINICOS_ASO">Exames Médicos & ASO</option>
                        <option value="TREINAMENTOS_NR">Treinamentos de NRs</option>
                        <option value="EVENTOS_ESOCIAL_SST">Transmissão eSocial SST</option>
                        <option value="OUTRAS_RECEITAS">Outras Receitas</option>
                      </>
                    ) : (
                      <>
                        <option value="HONORARIOS_MEDICOS">Honorários Médicos (PCMSO)</option>
                        <option value="HONORARIOS_ENGENHARIA_TECNICO">Honorários Engenharia & Técnicos</option>
                        <option value="CLINICAS_LABORATORIOS_PARCEIROS">Clínicas & Laboratórios Credenciados</option>
                        <option value="CALIBRACAO_EQUIPAMENTOS">Calibração de Equipamentos SST</option>
                        <option value="SOFTWARES_LICENCAS">Softwares, Nuvem & Licenças</option>
                        <option value="ALUGUEL_INSTALACOES">Aluguel & Infraestrutura Física</option>
                        <option value="IMPOSTOS_TRIBUTOS">Impostos & Tributos</option>
                        <option value="DESPESAS_ADMINISTRATIVAS">Despesas Administrativas</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-tinta font-medium mb-1">Valor (R$) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0,00"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta focus:outline-none focus:border-marca-escura font-mono font-semibold"
                  />
                </div>
              </div>

              {/* Due Date & Payment Method */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta font-medium mb-1">Data de Vencimento *</label>
                  <input
                    type="date"
                    required
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta focus:outline-none focus:border-marca-escura font-mono"
                  />
                </div>

                <div>
                  <label className="block text-tinta font-medium mb-1">Forma de Pagamento</label>
                  <select
                    value={newPaymentMethod}
                    onChange={(e) => setNewPaymentMethod(e.target.value as FinancialPaymentMethod)}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta focus:outline-none focus:border-marca-escura"
                  >
                    <option value="BOLETO">Boleto Bancário</option>
                    <option value="PIX">PIX (Chave / QR Code)</option>
                    <option value="TRANSFERENCIA">Transferência / TED</option>
                    <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                    <option value="DINHEIRO">Dinheiro / Espécie</option>
                  </select>
                </div>
              </div>

              {/* Document Number & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta font-medium mb-1">Número do Documento (NF/Recibo)</label>
                  <input
                    type="text"
                    placeholder="Ex: NF-e 2026/0512"
                    value={newDocNumber}
                    onChange={(e) => setNewDocNumber(e.target.value)}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta placeholder-tinta-3 focus:outline-none focus:border-marca-escura font-mono"
                  />
                </div>

                <div>
                  <label className="block text-tinta font-medium mb-1">Observações Internas</label>
                  <input
                    type="text"
                    placeholder="Observações adicionais..."
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta placeholder-tinta-3 focus:outline-none focus:border-marca-escura"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-borda flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsNewTxModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-superficie-2 hover:bg-superficie-3 text-tinta font-medium transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-xl text-tinta font-semibold shadow-lg transition ${
                    txTypeToCreate === 'RECEIVABLE' ? 'bg-marca hover:bg-marca-escura' : 'bg-rose-600 hover:bg-rose-500'
                  }`}
                >
                  Salvar Lançamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: BAIXA / LIQUIDAÇÃO DE TÍTULO */}
      {/* ========================================================================= */}
      {selectedTxForSettlement && (
        <div className="fixed inset-0 z-50 bg-fundo backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-superficie border border-borda w-full max-w-md rounded-2xl shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-borda bg-marca-suave flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-marca-escura text-white flex items-center justify-center">
                  <Check className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-tinta">Confirmar Baixa / Liquidação</h3>
                  <p className="text-[11px] text-tinta-2">Registrar pagamento efetivo no fluxo de caixa</p>
                </div>
              </div>
              <button onClick={() => setSelectedTxForSettlement(null)} className="text-tinta-2 hover:text-tinta p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-fundo rounded-xl border border-borda">
                <div className="text-[11px] text-tinta-2 uppercase font-semibold">Título</div>
                <div className="font-bold text-sm text-tinta mt-0.5">{selectedTxForSettlement.title}</div>
                <div className="mt-2 flex items-center justify-between text-xs font-mono">
                  <span className="text-tinta-2">Valor Original:</span>
                  <span className="text-tinta font-bold">{formatCurrency(selectedTxForSettlement.amount)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta font-medium mb-1">Data do Pagamento *</label>
                  <input
                    type="date"
                    required
                    value={settlementDate}
                    onChange={(e) => setSettlementDate(e.target.value)}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta focus:outline-none focus:border-marca-escura font-mono"
                  />
                </div>

                <div>
                  <label className="block text-tinta font-medium mb-1">Meio de Pagamento</label>
                  <select
                    value={settlementMethod}
                    onChange={(e) => setSettlementMethod(e.target.value as FinancialPaymentMethod)}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta focus:outline-none focus:border-marca-escura"
                  >
                    <option value="PIX">PIX</option>
                    <option value="BOLETO">Boleto Compensado</option>
                    <option value="TRANSFERENCIA">Transferência / TED</option>
                    <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                    <option value="DINHEIRO">Dinheiro</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta font-medium mb-1">Desconto Concedido (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={settlementDiscount}
                    onChange={(e) => setSettlementDiscount(Number(e.target.value))}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta font-mono"
                  />
                </div>

                <div>
                  <label className="block text-tinta font-medium mb-1">Juros / Multa (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={settlementInterest}
                    onChange={(e) => setSettlementInterest(Number(e.target.value))}
                    className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-tinta font-medium mb-1">Notas da baixa</label>
                <input
                  type="text"
                  placeholder="Ex.: autenticação do comprovante, se houver"
                  value={settlementNotes}
                  onChange={(e) => setSettlementNotes(e.target.value)}
                  className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta placeholder-tinta-3 focus:outline-none focus:border-marca-escura"
                />
              </div>

              {/* Total Summary */}
              <div className="p-3 rounded-xl bg-marca-suave border border-marca-borda flex items-center justify-between">
                <span className="text-xs font-semibold text-marca-escura">Valor Final a Baixar:</span>
                <span className="font-mono text-base font-bold text-marca-escura">
                  {formatCurrency(selectedTxForSettlement.amount - settlementDiscount + settlementInterest)}
                </span>
              </div>

              <div className="pt-3 border-t border-borda flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setSelectedTxForSettlement(null)}
                  className="px-4 py-2 rounded-xl bg-superficie-2 hover:bg-superficie-3 text-tinta font-medium transition"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSettlement}
                  className="px-4 py-2 rounded-xl bg-marca-escura hover:opacity-90 text-white font-semibold shadow-sm transition"
                >
                  Confirmar Baixa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* MODAL: CORRECAO CONTROLADA DE BAIXA (ADMIN/FINANCEIRO + step-up) */}
      {correctionTx && (
        <div className="fixed inset-0 z-50 bg-fundo backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-superficie border border-borda w-full max-w-md rounded-2xl shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-borda bg-amber-50 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-tinta">Corrigir {correctionTx.type === 'RECEIVABLE' ? 'recebimento' : 'pagamento'}</h3>
                  <p className="text-[11px] text-tinta-2">Só ADMIN ou FINANCEIRO. Antes/depois e motivo ficam na auditoria.</p>
                </div>
              </div>
              <button onClick={() => setCorrectionTx(null)} className="text-tinta-2 hover:text-tinta p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="p-3 bg-fundo rounded-xl border border-borda">
                <div className="text-[11px] text-tinta-2 uppercase font-semibold">Título</div>
                <div className="font-bold text-sm text-tinta mt-0.5">{correctionTx.title}</div>
                <div className="mt-1 text-tinta-2">
                  Vencimento: {formatDate(correctionTx.due_date)} · Registrado hoje: {formatDate(correctionTx.payment_date)} · {formatCurrency(correctionTx.final_amount)}
                </div>
                {correctionTx.settlement_corrections && correctionTx.settlement_corrections.length > 0 && (
                  <div className="mt-1 text-tinta-2">{correctionTx.settlement_corrections.length} correção(ões) anterior(es) registrada(s) neste título.</div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta font-medium mb-1">Data correta {correctionTx.type === 'RECEIVABLE' ? 'do recebimento' : 'do pagamento'} *</label>
                  <input type="date" required max={dataDeHoje()} value={correctionDate} onChange={(e) => setCorrectionDate(e.target.value)} className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta focus:outline-none focus:border-marca-escura font-mono" />
                </div>
                <div>
                  <label className="block text-tinta font-medium mb-1">Forma</label>
                  <select value={correctionMethod} onChange={(e) => setCorrectionMethod(e.target.value as FinancialPaymentMethod)} className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta focus:outline-none focus:border-marca-escura">
                    <option value="PIX">PIX</option>
                    <option value="BOLETO">Boleto Compensado</option>
                    <option value="TRANSFERENCIA">Transferência / TED</option>
                    <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                    <option value="DINHEIRO">Dinheiro</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-tinta font-medium mb-1">Valor (R$) *</label>
                  <input type="number" step="0.01" min="0" value={correctionAmount} onChange={(e) => setCorrectionAmount(e.target.value === '' ? '' : Number(e.target.value))} className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta font-mono" />
                </div>
                <div>
                  <label className="block text-tinta font-medium mb-1">Desconto (R$)</label>
                  <input type="number" step="0.01" min="0" value={correctionDiscount} onChange={(e) => setCorrectionDiscount(Number(e.target.value))} className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta font-mono" />
                </div>
                <div>
                  <label className="block text-tinta font-medium mb-1">Juros/Multa (R$)</label>
                  <input type="number" step="0.01" min="0" value={correctionInterest} onChange={(e) => setCorrectionInterest(Number(e.target.value))} className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta font-mono" />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-marca-suave border border-marca-borda flex items-center justify-between">
                <span className="text-xs font-semibold text-marca-escura">Valor final corrigido:</span>
                <span className="font-mono text-base font-bold text-marca-escura">{formatCurrency((Number(correctionAmount) || 0) - correctionDiscount + correctionInterest)}</span>
              </div>
              <div>
                <label className="block text-tinta font-medium mb-1">Motivo da correção *</label>
                <input type="text" placeholder="Ex.: recebimento lançado na data do vencimento; data real do crédito" value={correctionReason} onChange={(e) => setCorrectionReason(e.target.value)} className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta placeholder-tinta-3 focus:outline-none focus:border-marca-escura" />
              </div>
              <div>
                <label className="block text-tinta font-medium mb-1">{correctionUsesCode ? 'Código do autenticador (2FA) *' : 'Sua senha *'}</label>
                <input type={correctionUsesCode ? 'text' : 'password'} inputMode={correctionUsesCode ? 'numeric' : undefined} autoComplete={correctionUsesCode ? 'one-time-code' : 'current-password'} placeholder={correctionUsesCode ? '6 dígitos' : 'Senha da sua conta'} value={correctionCredential} onChange={(e) => setCorrectionCredential(e.target.value)} className="w-full bg-fundo border border-borda rounded-xl px-3 py-2 text-tinta placeholder-tinta-3 focus:outline-none focus:border-marca-escura" />
                <p className="mt-1 text-[11px] text-tinta-2">Sem a confirmação correta, nada é alterado.</p>
              </div>
              {correctionError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">{correctionError}</div>
              )}
              <div className="pt-3 border-t border-borda flex items-center justify-end space-x-2">
                <button type="button" onClick={() => setCorrectionTx(null)} className="px-4 py-2 rounded-xl bg-superficie-2 hover:bg-superficie-3 text-tinta font-medium transition">Cancelar</button>
                <button type="button" disabled={correctionSaving} onClick={handleConfirmCorrection} className="px-4 py-2 rounded-xl bg-amber-600 hover:opacity-90 disabled:opacity-50 text-white font-semibold shadow-sm transition">
                  {correctionSaving ? 'Confirmando...' : 'Confirmar correção'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: RECIBO & FATURA TIMBRADA PREVSAFE */}
      {/* ========================================================================= */}
      {selectedTxForReceipt && (
        <div className="fixed inset-0 z-50 bg-fundo backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-superficie border border-borda w-full max-w-2xl rounded-2xl shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-borda bg-fundo flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-marca-escura" />
                <span className="text-sm font-bold text-tinta">{selectedTxForReceipt.status === 'PAID' ? 'Recibo (título baixado)' : 'Cobrança (título ainda não baixado)'}</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="p-1.5 rounded-lg bg-superficie-2 hover:bg-superficie-3 text-tinta hover:text-tinta"
                  title="Imprimir"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button onClick={() => setSelectedTxForReceipt(null)} className="text-tinta-2 hover:text-tinta p-1 rounded-lg">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Timbrated Content */}
            <div className="p-6 space-y-5 bg-fundo font-sans text-xs">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-borda pb-4">
                <div>
                  <div className="text-base font-bold text-tinta tracking-tight">{organization.legal_name || organization.name}</div>
                  <div className="text-tinta-2 text-[11px] mt-0.5">CNPJ: {organization.document_number}</div>
                  <div className="text-tinta-2 text-[11px]">{[organization.email, organization.phone].filter(Boolean).join(' • ')}</div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-xs font-bold text-marca-escura">{selectedTxForReceipt.document_number || 'sem número'}</div>
                  <div className="text-[11px] text-tinta-2">Emissão: {formatDate(selectedTxForReceipt.created_at)}</div>
                  <div className="text-[11px] text-tinta-2">Vencimento: {formatDate(selectedTxForReceipt.due_date)}</div>
                </div>
              </div>

              {/* Client Info */}
              <div className="p-3.5 rounded-xl bg-superficie border border-borda space-y-1">
                <div className="text-[11px] text-tinta-2 uppercase font-semibold">Tomador dos Serviços (Cliente)</div>
                <div className="font-bold text-sm text-tinta">{selectedTxForReceipt.client_name}</div>
                <div className="text-tinta-2 text-[11px]">Categoria: {selectedTxForReceipt.category_name}</div>
              </div>

              {/* Service Description */}
              <div className="space-y-2">
                <div className="text-[11px] text-tinta-2 uppercase font-semibold">Detalhamento dos Serviços SST</div>
                <div className="p-3 rounded-xl bg-superficie border border-borda flex items-center justify-between">
                  <div>
                    <div className="font-bold text-tinta">{selectedTxForReceipt.title}</div>
                    <div className="text-[11px] text-tinta-2 mt-0.5">{selectedTxForReceipt.description || selectedTxForReceipt.category_name}</div>
                  </div>
                  <div className="font-bold font-mono text-sm text-marca-escura">
                    {formatCurrency(selectedTxForReceipt.final_amount)}
                  </div>
                </div>
              </div>

              {/* Codigo Pix/boleto: so existe se estiver gravado no titulo.
                  Sem codigo, sem QR decorativo e copiar desabilitado. */}
              <div className="p-4 rounded-xl bg-superficie border border-borda space-y-2">
                <div className="text-xs font-bold text-tinta flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-marca-escura" />
                  <span>Código Pix / boleto informado no título</span>
                </div>
                {selectedTxForReceipt.barcode_or_pix ? (
                  <>
                    <p className="text-[11px] text-tinta-2 font-mono break-all">
                      {selectedTxForReceipt.barcode_or_pix}
                    </p>
                    <button
                      onClick={() => copyPixToClipboard(selectedTxForReceipt.barcode_or_pix || '')}
                      className="px-3 py-1 rounded-lg bg-marca-suave hover:bg-marca-borda text-marca-escura text-[11px] font-semibold flex items-center space-x-1.5 transition"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedPix ? 'Código copiado!' : 'Copiar código'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-[11px] text-tinta-2">
                      Sem código Pix ou boleto informado nesta cobrança. Nenhum QR Code é gerado aqui.
                    </p>
                    <button
                      disabled
                      className="px-3 py-1 rounded-lg bg-superficie-2 text-tinta-2 text-[11px] font-semibold flex items-center space-x-1.5 cursor-not-allowed"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copiar código</span>
                    </button>
                  </>
                )}
              </div>

              {/* Footer */}
              <div className="pt-3 border-t border-borda text-[11px] text-tinta-2 text-center">
                Documento interno gerado pela plataforma PrevSafe SST a partir do título lançado. Não é nota fiscal nem comprovante fiscal.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reconciliation Modal */}
      {selectedTxForReconciliation && (
        <FinancialReconciliationModal
          transaction={selectedTxForReconciliation}
          currentOperatorName={currentProfile?.full_name ? `${currentProfile.full_name} (${currentProfile.role})` : 'PrevSafe Gestão'}
          onClose={() => setSelectedTxForReconciliation(null)}
          onReconcile={(id, options) => {
            reconcileTransaction(id, options);
            showNotification(options.reconciliation_ref ? `✅ Conferência manual registrada (ref. informada: ${options.reconciliation_ref}).` : '✅ Conferência manual registrada, sem referência informada.');
            setSelectedTxForReconciliation(null);
          }}
          onUnreconcile={(id, reason) => {
            unreconcileTransaction(id, reason);
            showNotification('↩️ Conferência manual estornada.');
            setSelectedTxForReconciliation(null);
          }}
        />
      )}

      {/* Due Reminder Modal */}
      {selectedTxForReminder && (
        <FinancialReminderModal
          transaction={selectedTxForReminder}
          onClose={() => setSelectedTxForReminder(null)}
          onSend={(id, channel) => {
            sendFinancialReminder(id, channel);
            showNotification(`📲 Lembrete aberto no ${channel === 'WHATSAPP' ? 'WhatsApp' : 'seu programa de e-mail'} — confira e envie.`);
            setSelectedTxForReminder(null);
          }}
        />
      )}
    </div>
  );
};
