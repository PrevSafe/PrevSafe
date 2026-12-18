'use client';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina, Estado } from '@/components/ui/CabecalhoDePagina';
import { diasAteA, estadoDaPendencia, prazoEmTexto, prioridadeEmTexto } from '@/components/ui/estados';
import { RequestItem, ServiceTemplate } from '@/types';
import { formatDate } from '@/lib/utils';
import { 
  CheckSquare, 
  AlertTriangle, 
  Clock, 
  Send, 
  Share2, 
  CheckCircle2, 
  Plus, 
  Building2, 
  Filter, 
  Flame, 
  Search,
  BookOpen,
  Edit2,
  Trash2
} from 'lucide-react';

export const RequestsView: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { 
    requests = [], 
    clients = [], 
    serviceOrders = [], 
    createRequest,
    updateRequest,
    deleteRequest,
    resolveRequest 
  } = usePrevSafe();

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('OPEN');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals
  const [showNewRequestModal, setShowNewRequestModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState<RequestItem | null>(null);
  const [deletingRequest, setDeletingRequest] = useState<RequestItem | null>(null);

  // Form
  const [reqForm, setReqForm] = useState(() => ({
    client_id: clients?.[0]?.id || '',
    service_order_id: serviceOrders?.[0]?.id || '',
    title: 'Envio de Quadro de Empregados e Funções',
    description: 'Solicitamos a relação atualizada dos colaboradores ativos para elaboração do PCMSO.',
    due_date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    priority: 'HIGH' as RequestItem['priority']
  }));

  const filteredRequests = (requests || []).filter(r => {
    if (!r) return false;
    const matchesStatus = statusFilter === 'ALL' || 
      (statusFilter === 'OPEN' ? r.status === 'OPEN' || r.status === 'SENT' || r.status === 'VIEWED' : r.status === 'RESOLVED');
    const matchesSearch = (r.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.req_number || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const handleOpenNewRequest = () => {
    setEditingRequest(null);
    setReqForm({
      client_id: clients[0]?.id || '',
      service_order_id: serviceOrders[0]?.id || '',
      title: 'Envio de Quadro de Empregados e Funções',
      description: 'Solicitamos a relação atualizada dos colaboradores ativos para elaboração do PCMSO.',
      due_date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
      priority: 'HIGH'
    });
    setShowNewRequestModal(true);
  };

  const handleOpenEditRequest = (r: RequestItem) => {
    setEditingRequest(r);
    setReqForm({
      client_id: r.client_id,
      service_order_id: r.service_order_id || '',
      title: r.title,
      description: r.description,
      due_date: r.due_date.split('T')[0],
      priority: r.priority
    });
    setShowNewRequestModal(true);
  };

  const handleSaveRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqForm.client_id || !reqForm.title) {
      alert('Selecione um cliente e informe o título da solicitação.');
      return;
    }

    if (editingRequest) {
      updateRequest(editingRequest.id, {
        client_id: reqForm.client_id,
        service_order_id: reqForm.service_order_id || undefined,
        title: reqForm.title,
        description: reqForm.description,
        due_date: new Date(reqForm.due_date).toISOString(),
        priority: reqForm.priority
      });
      setShowNewRequestModal(false);
      setEditingRequest(null);
    } else {
      createRequest({
        client_id: reqForm.client_id,
        service_order_id: reqForm.service_order_id || undefined,
        title: reqForm.title,
        description: reqForm.description,
        due_date: new Date(reqForm.due_date).toISOString(),
        priority: reqForm.priority,
        type: 'DOCUMENT'
      });
      setShowNewRequestModal(false);
    }
  };

  const handleDeleteRequestConfirm = () => {
    if (!deletingRequest) return;
    deleteRequest(deletingRequest.id);
    setDeletingRequest(null);
  };

  /**
   * Etiqueta de PRAZO da pendencia.
   *
   * Antes ela dizia "D+2 (Vencido!)" ao lado da etiqueta de estado, que ja
   * dizia "Vencida": duas palavras e duas cores para o mesmo fato no mesmo
   * cartao. Agora o estado vem de components/ui/estados.ts e esta etiqueta
   * responde so "quando", em linguagem de calendario.
   */
  const getDDayStatus = (dueDateStr: string) => {
    const dias = diasAteA(dueDateStr);
    if (dias === null) return { label: 'Sem prazo', color: 'bg-superficie-2 text-tinta-2 border border-borda' };
    if (dias < 0) return { label: prazoEmTexto(dueDateStr), color: 'bg-rose-50 text-rose-700 border border-rose-200' };
    if (dias === 0) return { label: 'Vence hoje', color: 'bg-amber-50 text-amber-800 border border-amber-200' };
    if (dias <= 3) return { label: prazoEmTexto(dueDateStr), color: 'bg-amber-50 text-amber-800 border border-amber-200' };
    return { label: prazoEmTexto(dueDateStr), color: 'bg-superficie-2 text-tinta-2 border border-borda' };
  };

  return (
    <div id="requests-view-container" className="space-y-6 pb-12">
      <CabecalhoDePagina
        eyebrow="Operação"
        titulo="Pendências e SLA"
        subtitulo={
          <>
            Insumos, organogramas e listas que dependem do cliente. Enquanto ele não responde, o
            prazo da consultoria fica pausado.
            {requests.filter((r) => r.status !== 'RESOLVED').length === 0
              ? '  Nenhuma em aberto.'
              : `  ${requests.filter((r) => r.status !== 'RESOLVED').length} em aberto.`}
          </>
        }
        acoes={
          <Botao
            id="btn-new-request"
            variante="primario"
            icone={Plus}
            onClick={handleOpenNewRequest}
          >
            Nova pendência
          </Botao>
        }
      />

      {/* Filter and Stats Bento Bar */}
      <div id="requests-filter-bar" className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-superficie p-4 rounded-3xl border border-borda shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-tinta-2 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="input-search-requests"
            type="text"
            placeholder="Buscar pendência por descrição ou número..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-3 py-2 bg-fundo border border-borda rounded-2xl text-xs text-tinta placeholder-tinta-3 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setStatusFilter('OPEN')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition ${
              statusFilter === 'OPEN' ? 'bg-marca-escura text-white shadow-sm' : 'bg-fundo text-tinta hover:text-tinta border border-borda'
            }`}
          >
            Em Aberto ({requests.filter(r => r.status === 'OPEN' || r.status === 'SENT').length})
          </button>
          <button
            onClick={() => setStatusFilter('RESOLVED')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition ${
              statusFilter === 'RESOLVED' ? 'bg-marca-escura text-white shadow-md' : 'bg-fundo text-tinta hover:text-tinta border border-borda'
            }`}
          >
            Resolvidas ({requests.filter(r => r.status === 'RESOLVED').length})
          </button>
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3.5 py-2 rounded-2xl text-xs font-bold transition ${
              statusFilter === 'ALL' ? 'bg-superficie-2 text-tinta' : 'bg-fundo text-tinta-2 hover:text-tinta border border-borda'
            }`}
          >
            Todas ({requests.length})
          </button>
        </div>
      </div>

      {/* Requests Bento Grid */}
      <div id="requests-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredRequests.map((req) => {
          const client = clients.find(c => c.id === req.client_id);
          const os = serviceOrders.find(o => o.id === req.service_order_id);
          const dday = getDDayStatus(req.due_date);

          return (
            <div 
              key={req.id} 
              id={`req-card-${req.id}`}
              className={`p-6 rounded-3xl border flex flex-col justify-between space-y-4 transition group ${
                req.status !== 'RESOLVED' 
                  ? 'bg-superficie border-amber-200 shadow-sm' 
                  : 'bg-superficie border-borda opacity-75'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  {/* Estado e prazo no mesmo lugar, sem repetir.
                      Vencida ja diz que passou do prazo: a segunda etiqueta
                      so aparece quando acrescenta algo (quanto falta). */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Estado tom={estadoDaPendencia(req).tom} title={estadoDaPendencia(req).detalhe}>
                      {estadoDaPendencia(req).rotulo}
                    </Estado>
                    {estadoDaPendencia(req).rotulo !== 'Vencida' && estadoDaPendencia(req).rotulo !== 'Expirada' && (
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${dday.color}`}>
                        {dday.label}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-full border mr-1 ${
                      req.priority === 'HIGH' || req.priority === 'URGENT' 
                        ? 'text-rose-700 bg-rose-500/10 border-rose-500/20' 
                        : 'text-tinta-2 bg-superficie-2 border-borda'
                    }`}>
                      {prioridadeEmTexto(req.priority).rotulo.toUpperCase()}
                    </span>
                    <button
                      onClick={() => handleOpenEditRequest(req)}
                      className="p-1 hover:bg-superficie-2 text-tinta-2 hover:text-tinta rounded transition"
                      title="Editar Solicitação"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingRequest(req)}
                      className="p-1 hover:bg-rose-50 text-tinta-2 hover:text-rose-800 rounded transition"
                      title="Excluir Solicitação"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="text-sm font-bold text-tinta mt-3">{req.title}</h3>
                <p className="text-xs text-tinta-2 mt-1">{req.description}</p>

                <div className="mt-4 pt-3.5 border-t border-borda space-y-1.5 text-[11px] text-tinta-2">
                  <div>Cliente: <strong className="text-tinta">{client?.trade_name}</strong></div>
                  {os && <div>OS Vinculada: <strong className="text-teal-700 font-mono">{os.os_number}</strong> ({os.service_name})</div>}
                  <div className="font-mono text-tinta-2">Prazo: {formatDate(req.due_date)}</div>
                </div>
              </div>

              <div className="pt-3.5 border-t border-borda flex items-center justify-between">
                {req.status !== 'RESOLVED' ? (
                  <>
                    <button
                      onClick={() => alert(`Lembrete de cobrança enviado com link direto ao WhatsApp do cliente ${client?.trade_name}!`)}
                      className="px-3 py-1.5 bg-marca-suave hover:bg-marca-suave text-marca-escura border border-marca-borda rounded-xl text-xs font-semibold transition flex items-center space-x-1"
                    >
                      <Share2 className="w-3.5 h-3.5 text-marca-escura" />
                      <span>Cobrar WhatsApp</span>
                    </button>
                    <button
                      onClick={() => resolveRequest(req.id, 'Resolvido pelo operador')}
                      className="px-3.5 py-1.5 bg-marca-escura hover:opacity-90 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1 shadow-md"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Marcar Resolvida</span>
                    </button>
                  </>
                ) : (
                  <span className="text-xs font-bold text-marca-escura flex items-center">
                    <CheckCircle2 className="w-4 h-4 mr-1" /> Resolvida com Sucesso
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* New / Edit Request Modal */}
      {showNewRequestModal && (
        <div id="modal-request-form" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-md w-full p-6 shadow-sm border border-borda text-tinta">
            <div className="flex items-center justify-between border-b border-borda pb-3 mb-4">
              <h3 className="text-base font-bold text-tinta">
                {editingRequest ? 'Editar Solicitação de Pendência' : 'Nova Solicitação ao Cliente'}
              </h3>
              <button 
                onClick={() => {
                  setShowNewRequestModal(false);
                  setEditingRequest(null);
                }} 
                className="text-tinta-2 hover:text-tinta"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveRequest} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-tinta mb-1">Cliente Contratante *</label>
                <select
                  value={reqForm.client_id}
                  onChange={(e) => setReqForm({ ...reqForm, client_id: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-amber-500"
                >
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.trade_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">Ordem de Serviço (Opcional)</label>
                <select
                  value={reqForm.service_order_id}
                  onChange={(e) => setReqForm({ ...reqForm, service_order_id: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-amber-500"
                >
                  <option value="">Sem vínculo com OS</option>
                  {serviceOrders.map(o => (
                    <option key={o.id} value={o.id}>{o.os_number} - {o.service_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">Título da Solicitação *</label>
                <input
                  type="text"
                  required
                  value={reqForm.title}
                  onChange={(e) => setReqForm({ ...reqForm, title: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">Descrição / Instruções para o Cliente</label>
                <textarea
                  rows={3}
                  value={reqForm.description}
                  onChange={(e) => setReqForm({ ...reqForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-tinta mb-1">Prioridade</label>
                  <select
                    value={reqForm.priority}
                    onChange={(e) => setReqForm({ ...reqForm, priority: e.target.value as any })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-amber-500"
                  >
                    <option value="LOW">Baixa</option>
                    <option value="MEDIUM">Média</option>
                    <option value="HIGH">Alta</option>
                    <option value="URGENT">Urgente</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-tinta mb-1">Data Limite (Prazo)</label>
                  <input
                    type="date"
                    value={reqForm.due_date}
                    onChange={(e) => setReqForm({ ...reqForm, due_date: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewRequestModal(false);
                    setEditingRequest(null);
                  }}
                  className="px-4 py-2 bg-superficie-2 text-tinta rounded-xl font-semibold hover:bg-superficie-3"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold shadow-md"
                >
                  {editingRequest ? 'Atualizar Solicitação' : 'Salvar Solicitação'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Request Modal */}
      {deletingRequest && (
        <div id="modal-delete-request" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-md w-full p-6 shadow-sm border border-rose-200 text-tinta space-y-4">
            <div className="flex items-center space-x-3 text-rose-700">
              <div className="p-3 bg-rose-500/10 rounded-2xl border border-rose-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-tinta">Excluir Solicitação</h3>
                <p className="text-xs text-tinta-2">Esta ação removerá a pendência do painel.</p>
              </div>
            </div>

            <p className="text-xs text-tinta">
              Tem certeza de que deseja remover a solicitação <strong className="text-tinta">{deletingRequest.title}</strong>?
            </p>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingRequest(null)}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteRequestConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-md"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const ServiceTemplatesView: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { 
    serviceTemplates = [], 
    addServiceTemplate, 
    updateServiceTemplate, 
    deleteServiceTemplate 
  } = usePrevSafe();

  const [selectedTemplate, setSelectedTemplate] = useState<ServiceTemplate | null>(serviceTemplates?.[0] || null);
  const [showNewTemplateModal, setShowNewTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<ServiceTemplate | null>(null);
  const [deletingTemplate, setDeletingTemplate] = useState<ServiceTemplate | null>(null);

  const [templateForm, setTemplateForm] = useState({
    code: 'NR-XX',
    name: 'Novo Laudo Técnico Especializado',
    description: 'Serviço técnico em conformidade com as Normas Regulamentadoras.',
    default_duration_days: 15,
    default_price: 4500,
    stages_count: 5
  });

  const handleOpenNewTemplate = () => {
    setEditingTemplate(null);
    setTemplateForm({
      code: 'NR-10',
      name: 'PIE - Prontuário das Instalações Elétricas (NR-10)',
      description: 'Auditoria e memorial descritivo dos sistemas elétricos e esquemas unifilares.',
      default_duration_days: 20,
      default_price: 5800,
      stages_count: 5
    });
    setShowNewTemplateModal(true);
  };

  const handleOpenEditTemplate = (tmpl: ServiceTemplate) => {
    setEditingTemplate(tmpl);
    setTemplateForm({
      code: tmpl.code,
      name: tmpl.name,
      description: tmpl.description,
      default_duration_days: tmpl.default_duration_days,
      default_price: tmpl.default_price,
      stages_count: tmpl.stages?.length || 5
    });
    setShowNewTemplateModal(true);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateForm.code || !templateForm.name) {
      alert('Informe o código e nome do serviço.');
      return;
    }

    if (editingTemplate) {
      updateServiceTemplate(editingTemplate.id, {
        code: templateForm.code,
        name: templateForm.name,
        description: templateForm.description,
        default_duration_days: Number(templateForm.default_duration_days) || 15,
        default_price: Number(templateForm.default_price) || 0
      });
      setShowNewTemplateModal(false);
      setEditingTemplate(null);
    } else {
      const defaultStages = [
        { id: `stg-1-${Date.now()}`, service_template_id: 'new', order_index: 1, name: 'Planejamento e Coleta de Documentos', description: 'Recebimento de plantas e quadro funcional', default_days: 3, is_mandatory: true, requires_client: true, tasks: [] },
        { id: `stg-2-${Date.now()}`, service_template_id: 'new', order_index: 2, name: 'Vistoria Técnica Presencial', description: 'Inspeção de campo e registros fotográficos', default_days: 4, is_mandatory: true, requires_client: false, tasks: [] },
        { id: `stg-3-${Date.now()}`, service_template_id: 'new', order_index: 3, name: 'Consolidação e Redação Técnica', description: 'Elaboração da minuta do laudo', default_days: 5, is_mandatory: true, requires_client: false, tasks: [] },
        { id: `stg-4-${Date.now()}`, service_template_id: 'new', order_index: 4, name: 'Revisão e Homologação por Engenheiro', description: 'Assinatura técnica com ART/RRT', default_days: 3, is_mandatory: true, requires_client: false, tasks: [] }
      ];

      const created = addServiceTemplate({
        code: templateForm.code,
        name: templateForm.name,
        category: 'PROGRAMAS',
        description: templateForm.description,
        default_duration_days: Number(templateForm.default_duration_days) || 15,
        default_price: Number(templateForm.default_price) || 0,
        mandatory_documents: ['Documento de Identificação', 'Quadro de Funcionários'],
        active: true,
        stages: defaultStages
      });
      setSelectedTemplate(created);
      setShowNewTemplateModal(false);
    }
  };

  const handleDeleteTemplateConfirm = () => {
    if (!deletingTemplate) return;
    deleteServiceTemplate(deletingTemplate.id);
    setDeletingTemplate(null);
    const remaining = serviceTemplates.filter(t => t.id !== deletingTemplate.id);
    setSelectedTemplate(remaining[0] || null);
  };

  return (
    <div id="service-templates-view-container" className="space-y-6 pb-12">
      {/* Header Bento Card */}
      <div id="service-templates-header" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-superficie border border-borda rounded-3xl p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-teal-500/10 border border-teal-500/20 rounded-2xl flex items-center justify-center text-teal-800">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-tinta">Catálogo de Serviços & NRs</h1>
            <p className="text-xs text-tinta-2 mt-0.5">Modelos padronizados com as etapas de execução técnica para cada serviço de SST.</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            id="btn-new-template"
            onClick={handleOpenNewTemplate}
            className="bg-teal-700 px-4 py-2.5 text-white rounded-2xl text-xs font-bold shadow-sm transition flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Modelo de Serviço</span>
          </button>
        </div>
      </div>

      {/* Split Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Template List */}
        <div id="templates-list" className="lg:col-span-4 space-y-3">
          {serviceTemplates.map((tmpl) => {
            const isSelected = selectedTemplate?.id === tmpl.id;
            return (
              <div
                id={`template-card-${tmpl.id}`}
                key={tmpl.id}
                onClick={() => setSelectedTemplate(tmpl)}
                className={`p-5 rounded-3xl border cursor-pointer transition flex flex-col justify-between ${
                  isSelected 
                    ? 'bg-superficie border-borda shadow-sm ring-1 ring-teal-500/40' 
                    : 'bg-superficie border-borda hover:border-borda hover:bg-superficie'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold bg-fundo text-teal-700 px-2.5 py-0.5 rounded-full border border-borda">
                      {tmpl.code}
                    </span>
                    <h3 className="text-sm font-bold text-tinta mt-2.5">{tmpl.name}</h3>
                    <p className="text-xs text-tinta-2 line-clamp-2 mt-1">{tmpl.description}</p>
                  </div>
                </div>

                <div className="mt-3.5 pt-3 border-t border-borda flex items-center justify-between text-[11px] text-tinta-2 font-mono">
                  <span>SLA Padrão: {tmpl.default_duration_days} dias</span>
                  <span className="font-bold text-marca-escura">R$ {tmpl.default_price?.toLocaleString('pt-BR')}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Template Details & Stages Breakdown */}
        {selectedTemplate ? (
          <div id="template-detail-pane" className="lg:col-span-8 bg-superficie p-6 rounded-3xl border border-borda shadow-sm space-y-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between border-b border-borda pb-4">
                <div>
                  <span className="font-mono text-xs font-bold text-teal-800 bg-teal-500/10 border border-teal-500/20 px-2.5 py-0.5 rounded-full">
                    {selectedTemplate.code}
                  </span>
                  <h2 className="text-lg font-bold text-tinta mt-2">{selectedTemplate.name}</h2>
                  <p className="text-xs text-tinta-2 mt-0.5">{selectedTemplate.description}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleOpenEditTemplate(selectedTemplate)}
                    className="p-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold border border-borda transition flex items-center space-x-1"
                    title="Editar Modelo"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => setDeletingTemplate(selectedTemplate)}
                    className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-800 rounded-xl text-xs font-semibold border border-rose-500/20 transition"
                    title="Excluir Modelo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="text-right pl-3 border-l border-borda">
                    <span className="text-lg font-bold font-mono text-marca-escura block">
                      R$ {selectedTemplate.default_price?.toLocaleString('pt-BR')}
                    </span>
                    <span className="text-xs text-tinta-2 font-mono">Prazo: {selectedTemplate.default_duration_days} dias</span>
                  </div>
                </div>
              </div>

              {/* Stages Flow */}
              <div className="space-y-3 pt-4">
                <h3 className="text-xs font-semibold uppercase text-tinta-2 tracking-wider">
                  Fluxo das Etapas Padronizadas ({selectedTemplate.stages?.length || 0} Etapas)
                </h3>

                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {selectedTemplate.stages && selectedTemplate.stages.map((stg, idx) => (
                    <div key={stg.id || idx} className="p-3.5 bg-fundo border border-borda rounded-2xl flex items-center justify-between text-xs">
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-teal-700 bg-superficie px-2 py-0.5 rounded-lg border border-borda text-[11px]">
                            {stg.order_index}
                          </span>
                          <span className="font-bold text-tinta">{stg.name}</span>
                        </div>
                        <p className="text-[11px] text-tinta-2">{stg.description}</p>
                      </div>

                      <div className="text-right font-mono text-[11px] text-tinta-2">
                        <div>{stg.default_days} dia(s)</div>
                        <div className="text-[11px] text-tinta-2">{stg.tasks?.length || 0} tarefas</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* New / Edit Template Modal */}
      {showNewTemplateModal && (
        <div id="modal-template-form" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-md w-full p-6 shadow-sm border border-borda text-tinta">
            <div className="flex items-center justify-between border-b border-borda pb-3 mb-4">
              <h3 className="text-base font-bold text-tinta">
                {editingTemplate ? 'Editar Modelo de Serviço' : 'Novo Modelo de Serviço SST'}
              </h3>
              <button 
                onClick={() => {
                  setShowNewTemplateModal(false);
                  setEditingTemplate(null);
                }} 
                className="text-tinta-2 hover:text-tinta"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-tinta mb-1">Código / NR *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: NR-12"
                    value={templateForm.code}
                    onChange={(e) => setTemplateForm({ ...templateForm, code: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta uppercase font-mono focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold text-tinta mb-1">Nome do Serviço *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Laudo de Segurança em Máquinas"
                    value={templateForm.name}
                    onChange={(e) => setTemplateForm({ ...templateForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">Descrição / Escopo Técnico</label>
                <textarea
                  rows={3}
                  value={templateForm.description}
                  onChange={(e) => setTemplateForm({ ...templateForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-tinta mb-1">SLA Padrão (Dias)</label>
                  <input
                    type="number"
                    value={templateForm.default_duration_days}
                    onChange={(e) => setTemplateForm({ ...templateForm, default_duration_days: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-tinta mb-1">Preço Sugerido (R$)</label>
                  <input
                    type="number"
                    value={templateForm.default_price}
                    onChange={(e) => setTemplateForm({ ...templateForm, default_price: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewTemplateModal(false);
                    setEditingTemplate(null);
                  }}
                  className="px-4 py-2 bg-superficie-2 text-tinta rounded-xl font-semibold hover:bg-superficie-3"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold shadow-md"
                >
                  {editingTemplate ? 'Atualizar Modelo' : 'Salvar Modelo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Template Modal */}
      {deletingTemplate && (
        <div id="modal-delete-template" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-md w-full p-6 shadow-sm border border-rose-200 text-tinta space-y-4">
            <div className="flex items-center space-x-3 text-rose-700">
              <div className="p-3 bg-rose-500/10 rounded-2xl border border-rose-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-tinta">Excluir Modelo de Serviço</h3>
                <p className="text-xs text-tinta-2">Esta ação removerá o modelo de serviço do catálogo.</p>
              </div>
            </div>

            <p className="text-xs text-tinta">
              Tem certeza de que deseja remover o modelo <strong className="text-tinta">{deletingTemplate.name}</strong> ({deletingTemplate.code})?
            </p>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingTemplate(null)}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteTemplateConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-md"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
