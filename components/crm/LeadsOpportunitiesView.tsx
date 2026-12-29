'use client';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina, Estado } from '@/components/ui/CabecalhoDePagina';
import { estadoDoLead } from '@/components/ui/estados';
import { Lead, Opportunity } from '@/types';
import { formatDate } from '@/lib/utils';
import { 
  Target, 
  Plus, 
  UserPlus, 
  ArrowRight, 
  CheckCircle2, 
  DollarSign, 
  Phone, 
  Mail, 
  Building2, 
  Flame,
  Calendar,
  Sparkles,
  Edit2,
  Trash2,
  AlertTriangle,
  ArrowRightCircle
} from 'lucide-react';

export const LeadsOpportunitiesView: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { 
    leads = [], 
    opportunities = [], 
    addLead, 
    updateLead,
    deleteLead,
    convertLeadToClient, 
    addOpportunity,
    updateOpportunity,
    deleteOpportunity,
    updateOpportunityStage,
    clients = [] 
  } = usePrevSafe();

  const [activeTab, setActiveTab] = useState<'LEADS' | 'OPPORTUNITIES'>('LEADS');
  
  // Lead Modals & State
  const [showNewLeadModal, setShowNewLeadModal] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deletingLead, setDeletingLead] = useState<Lead | null>(null);

  const [leadForm, setLeadForm] = useState({
    company: '',
    name: '',
    email: '',
    phone: '',
    // Origem nasce vazia e e escolhida no formulario; status nasce NEW.
    // Antes todo lead nascia QUALIFIED por INDICACAO, sem ninguem afirmar.
    source: '' as Lead['source'] | '',
    status: 'NEW' as Lead['status'],
    cnae: '',
    estimated_employees: 0,
    notes: ''
  });

  // Opportunity Modals & State
  const [showNewOppModal, setShowNewOppModal] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [deletingOpp, setDeletingOpp] = useState<Opportunity | null>(null);

  const [oppForm, setOppForm] = useState(() => ({
    client_id: '',
    title: '',
    // Valor, probabilidade e previsao nascem vazios (0/'' = nao informado).
    estimated_value: 0,
    probability: 0,
    stage: 'QUALIFICATION' as Opportunity['stage'],
    expected_close_date: ''
  }));

  // Lead handlers
  const handleOpenNewLead = () => {
    setLeadForm({
      company: '',
      name: '',
      email: '',
      phone: '',
      source: '',
      status: 'NEW',
      cnae: '',
      estimated_employees: 0,
      notes: ''
    });
    setShowNewLeadModal(true);
  };

  const handleOpenEditLead = (lead: Lead) => {
    setEditingLead(lead);
    setLeadForm({
      company: lead.company,
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      source: lead.source,
      status: lead.status,
      cnae: lead.cnae || '',
      estimated_employees: lead.estimated_employees || 0,
      notes: lead.notes || ''
    });
  };

  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.company || !leadForm.name) {
      alert('Preencha a empresa e o contato do lead.');
      return;
    }
    if (!leadForm.source) {
      alert('Escolha a origem do lead. Sem origem informada, o dashboard de captação mostraria um canal que ninguém afirmou.');
      return;
    }

    const payload = { ...leadForm, source: leadForm.source as Lead['source'] };
    if (editingLead) {
      updateLead(editingLead.id, payload);
      setEditingLead(null);
    } else {
      addLead(payload);
      setShowNewLeadModal(false);
    }
  };

  const handleDeleteLeadConfirm = () => {
    if (!deletingLead) return;
    deleteLead(deletingLead.id);
    setDeletingLead(null);
  };

  const handleConvertLead = (lead: Lead) => {
    const result = convertLeadToClient(lead.id);
    alert(
      `Lead convertido no cliente "${result.client.trade_name}".\n\n` +
      'Nenhuma oportunidade foi criada automaticamente e nenhum dado foi inventado: ' +
      'complete o cadastro (documento, CNAE, cidade/UF e nº de colaboradores) em Clientes e unidades antes de gerar a proposta.'
    );
    onNavigate('crm-clients');
  };

  // Opportunity handlers
  const handleOpenNewOpp = () => {
    setOppForm({
      client_id: '',
      title: '',
      estimated_value: 0,
      probability: 0,
      stage: 'QUALIFICATION',
      expected_close_date: ''
    });
    setShowNewOppModal(true);
  };

  const handleOpenEditOpp = (opp: Opportunity) => {
    setEditingOpp(opp);
    setOppForm({
      client_id: opp.client_id || '',
      title: opp.title,
      estimated_value: opp.estimated_value,
      probability: opp.probability,
      stage: opp.stage,
      expected_close_date: (opp.expected_close_date || '').split('T')[0]
    });
  };

  const handleSaveOpp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppForm.title) {
      alert('Informe o título da oportunidade.');
      return;
    }

    const payload = { ...oppForm, client_id: oppForm.client_id || undefined };
    if (editingOpp) {
      updateOpportunity(editingOpp.id, payload);
      setEditingOpp(null);
    } else {
      addOpportunity(payload);
      setShowNewOppModal(false);
    }
  };

  const handleDeleteOppConfirm = () => {
    if (!deletingOpp) return;
    deleteOpportunity(deletingOpp.id);
    setDeletingOpp(null);
  };

  const stageList: { key: Opportunity['stage']; label: string }[] = [
    { key: 'QUALIFICATION', label: 'Qualificação' },
    { key: 'PROPOSAL', label: 'Proposta' },
    { key: 'NEGOTIATION', label: 'Negociação' },
    { key: 'CLOSED_WON', label: 'Fechado Ganho' },
    { key: 'CLOSED_LOST', label: 'Perdido' }
  ];

  return (
    <div id="leads-view-container" className="space-y-6 pb-12">
      <CabecalhoDePagina
        eyebrow="Comercial e financeiro"
        titulo="Leads e oportunidades"
        subtitulo="Da primeira conversa ao contrato. Lead qualificado vira oportunidade, e a proposta sai daqui."
        acoes={
          activeTab === 'LEADS' ? (
            <Botao id="btn-new-lead" variante="primario" icone={Plus} onClick={handleOpenNewLead}>
              Novo lead
            </Botao>
          ) : (
            <Botao id="btn-new-opportunity" variante="primario" icone={Plus} onClick={handleOpenNewOpp}>
              Nova oportunidade
            </Botao>
          )
        }
      />

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-borda">
        <button
          id="tab-leads"
          onClick={() => setActiveTab('LEADS')}
          className={`pb-3 px-4 text-xs font-bold transition border-b-2 flex items-center space-x-2 ${
            activeTab === 'LEADS'
              ? 'border-marca-escura text-marca-escura'
              : 'border-transparent text-tinta-2 hover:text-tinta'
          }`}
        >
          <Target className="w-4 h-4" />
          <span>Leads ({leads.length})</span>
        </button>
        <button
          id="tab-opportunities"
          onClick={() => setActiveTab('OPPORTUNITIES')}
          className={`pb-3 px-4 text-xs font-bold transition border-b-2 flex items-center space-x-2 ${
            activeTab === 'OPPORTUNITIES'
              ? 'border-marca-escura text-marca-escura'
              : 'border-transparent text-tinta-2 hover:text-tinta'
          }`}
        >
          <Flame className="w-4 h-4" />
          <span>Funil de Oportunidades ({opportunities.length})</span>
        </button>
      </div>

      {/* Content in Bento Cards */}
      {activeTab === 'LEADS' ? (
        <div id="leads-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {leads.map((lead) => (
            <div key={lead.id} id={`lead-card-${lead.id}`} className="bg-superficie p-6 rounded-3xl border border-borda shadow-sm flex flex-col justify-between space-y-4 hover:border-borda transition">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <Estado tom={estadoDoLead(lead).tom}>{estadoDoLead(lead).rotulo}</Estado>
                    <h3 className="text-base font-bold text-tinta mt-2.5">{lead.company}</h3>
                    <p className="text-xs text-tinta-2">{lead.name}</p>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleOpenEditLead(lead)}
                      className="p-1.5 hover:bg-superficie-2 text-tinta-2 hover:text-tinta rounded-lg transition"
                      title="Editar Lead"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeletingLead(lead)}
                      className="p-1.5 hover:bg-rose-50 text-tinta-2 hover:text-rose-800 rounded-lg transition"
                      title="Excluir Lead"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 pt-3.5 border-t border-borda space-y-2 text-xs text-tinta">
                  <div className="flex items-center space-x-2">
                    <Mail className="w-3.5 h-3.5 text-tinta-2" />
                    <span className="truncate">{lead.email}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-tinta-2" />
                    <span>{lead.phone}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-3.5 h-3.5 text-tinta-2" />
                    <span>Origem: <strong className="text-tinta">{lead.source}</strong> • CNAE {lead.cnae || 'N/A'}</span>
                  </div>
                </div>

                {lead.notes && (
                  <p className="mt-3 text-[11px] text-tinta-2 bg-fundo p-3 rounded-2xl border border-borda italic">
                    &ldquo;{lead.notes}&rdquo;
                  </p>
                )}
              </div>

              <div className="pt-3.5 border-t border-borda flex items-center justify-between">
                <span className="text-[11px] text-tinta-2 font-mono">
                  {formatDate(lead.created_at)}
                </span>
                <button
                  onClick={() => handleConvertLead(lead)}
                  className="bg-marca-escura px-3.5 py-2 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center space-x-1"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Converter em Cliente</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Opportunities Kanban/List in Bento Grid Columns */
        <div id="opportunities-kanban" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-5">
            {['QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'CLOSED_WON', 'CLOSED_LOST'].map((stgKey) => {
              const stageLabel = stgKey === 'QUALIFICATION' ? 'Qualificação'
                : stgKey === 'PROPOSAL' ? 'Proposta'
                : stgKey === 'NEGOTIATION' ? 'Negociação'
                : stgKey === 'CLOSED_LOST' ? 'Perdido'
                : 'Fechado Ganho';

              const stageOpps = opportunities.filter(o => o.stage === stgKey);

              return (
                <div key={stgKey} className="bg-superficie p-5 rounded-3xl border border-borda space-y-3 shadow-sm">
                  <div className="flex items-center justify-between pb-1 border-b border-borda">
                    <span className="text-xs font-bold text-tinta uppercase tracking-wider">{stageLabel}</span>
                    <span className="text-xs font-mono font-bold bg-fundo px-2 py-0.5 rounded-full border border-borda text-marca-escura">
                      {stageOpps.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {stageOpps.length === 0 ? (
                      <div className="text-xs text-tinta-2 text-center py-6">Nenhuma oportunidade nesta etapa</div>
                    ) : (
                      stageOpps.map((opp) => (
                        <div key={opp.id} id={`opp-card-${opp.id}`} className="bg-fundo p-4 rounded-2xl border border-borda hover:border-borda shadow-sm space-y-2 transition group">
                          <div className="flex items-start justify-between">
                            <span className="text-xs font-bold text-tinta leading-tight">{opp.title}</span>
                            <div className="flex items-center space-x-1">
                              <button
                                onClick={() => handleOpenEditOpp(opp)}
                                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-superficie-2 text-tinta-2 hover:text-tinta rounded"
                                title="Editar Oportunidade"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => setDeletingOpp(opp)}
                                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-rose-50 text-tinta-2 hover:text-rose-800 rounded"
                                title="Excluir Oportunidade"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-marca-escura">
                              {opp.estimated_value ? `R$ ${opp.estimated_value.toLocaleString('pt-BR')}` : 'Valor não informado'}
                            </span>
                            <span className="text-[11px] font-bold text-teal-800 font-mono bg-teal-500/10 px-1.5 py-0.5 rounded border border-teal-500/20">
                              {opp.probability ? `${opp.probability}% prob.` : 'Prob. não informada'}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-tinta-2 pt-1.5 border-t border-borda">
                            <span>Previsão: {opp.expected_close_date ? formatDate(opp.expected_close_date) : 'não informada'}</span>
                            
                            {/* Quick Advance Stage Button */}
                            {stgKey !== 'CLOSED_WON' && stgKey !== 'CLOSED_LOST' && (
                              <button
                                onClick={() => {
                                  const next = stgKey === 'QUALIFICATION' ? 'PROPOSAL' : stgKey === 'PROPOSAL' ? 'NEGOTIATION' : 'CLOSED_WON';
                                  updateOpportunityStage(opp.id, next as any);
                                }}
                                className="text-teal-700 hover:text-teal-700 font-bold flex items-center space-x-0.5"
                                title="Avançar Etapa"
                              >
                                <span>Avançar</span>
                                <ArrowRight className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* New / Edit Lead Modal */}
      {(showNewLeadModal || editingLead) && (
        <div id="modal-lead-form" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-lg w-full p-6 shadow-sm border border-borda text-tinta">
            <div className="flex items-center justify-between border-b border-borda pb-4 mb-4">
              <h3 className="text-base font-bold text-tinta">{editingLead ? 'Editar Lead Comercial' : 'Cadastrar Novo Lead Comercial'}</h3>
              <button 
                onClick={() => {
                  setShowNewLeadModal(false);
                  setEditingLead(null);
                }} 
                className="text-tinta-2 hover:text-tinta"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveLead} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-tinta mb-1">Empresa / Razão Social *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Transportadora Rápido Sul Ltda"
                  value={leadForm.company}
                  onChange={(e) => setLeadForm({ ...leadForm, company: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-tinta mb-1">Nome do Contato *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Roberto Gomes (RH)"
                    value={leadForm.name}
                    onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-tinta mb-1">E-mail</label>
                  <input
                    type="email"
                    placeholder="contato@empresa.com.br"
                    value={leadForm.email}
                    onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-tinta mb-1">Telefone / WhatsApp</label>
                  <input
                    type="text"
                    placeholder="(11) 98765-4321"
                    value={leadForm.phone}
                    onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-tinta mb-1">Origem do Lead *</label>
                  <select
                    value={leadForm.source}
                    onChange={(e) => setLeadForm({ ...leadForm, source: e.target.value as Lead['source'] | '' })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  >
                    <option value="">Selecione a origem</option>
                    <option value="INDICAÇÃO">Indicação de Parceiro</option>
                    <option value="GOOGLE">Google Ads / SEO</option>
                    <option value="SITE">Site / Formulário</option>
                    <option value="EVENTO">Eventos / Parcerias</option>
                    <option value="OUTBOUND">Prospecção Ativa</option>
                    <option value="OUTRO">Outro</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-tinta mb-1">CNAE Principal</label>
                  <input
                    type="text"
                    placeholder="Ex: 49.30-2-02"
                    value={leadForm.cnae}
                    onChange={(e) => setLeadForm({ ...leadForm, cnae: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-tinta mb-1">Nº Estimado de Vidas</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Não informado"
                    value={leadForm.estimated_employees || ''}
                    onChange={(e) => setLeadForm({ ...leadForm, estimated_employees: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">Observações de Demanda SST</label>
                <textarea
                  rows={2}
                  placeholder="Necessidade de PGR, renovação de PCMSO, laudo ergonômico..."
                  value={leadForm.notes}
                  onChange={(e) => setLeadForm({ ...leadForm, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewLeadModal(false);
                    setEditingLead(null);
                  }}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-marca-escura hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-md"
                >
                  {editingLead ? 'Atualizar Lead' : 'Salvar Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Lead Modal */}
      {deletingLead && (
        <div id="modal-delete-lead" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-md w-full p-6 shadow-sm border border-rose-200 text-tinta space-y-4">
            <div className="flex items-center space-x-3 text-rose-700">
              <div className="p-3 bg-rose-500/10 rounded-2xl border border-rose-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-tinta">Excluir Lead</h3>
                <p className="text-xs text-tinta-2">Esta ação removerá o lead do sistema.</p>
              </div>
            </div>

            <p className="text-xs text-tinta">
              Tem certeza de que deseja remover o lead <strong className="text-tinta">{deletingLead.company}</strong> ({deletingLead.name})?
            </p>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingLead(null)}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteLeadConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-md"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New / Edit Opportunity Modal */}
      {(showNewOppModal || editingOpp) && (
        <div id="modal-opp-form" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-md w-full p-6 shadow-sm border border-borda text-tinta space-y-4">
            <div className="flex items-center justify-between border-b border-borda pb-3">
              <h3 className="text-base font-bold text-tinta">{editingOpp ? 'Editar Oportunidade' : 'Nova Oportunidade Comercial'}</h3>
              <button 
                onClick={() => {
                  setShowNewOppModal(false);
                  setEditingOpp(null);
                }} 
                className="text-tinta-2 hover:text-tinta"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveOpp} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-tinta mb-1">Título da Oportunidade *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Gestão SST Anual + PGR/PCMSO 2026"
                  value={oppForm.title}
                  onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">Cliente Vinculado</label>
                <select
                  value={oppForm.client_id}
                  onChange={(e) => setOppForm({ ...oppForm, client_id: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                >
                  <option value="">Selecione o cliente (opcional)</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.trade_name} ({c.document_number})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-tinta mb-1">Valor Estimado (R$)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Não informado"
                    value={oppForm.estimated_value || ''}
                    onChange={(e) => setOppForm({ ...oppForm, estimated_value: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-tinta mb-1">Probabilidade (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Não informada"
                    value={oppForm.probability || ''}
                    onChange={(e) => setOppForm({ ...oppForm, probability: Number(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-tinta mb-1">Etapa do Funil</label>
                  <select
                    value={oppForm.stage}
                    onChange={(e) => setOppForm({ ...oppForm, stage: e.target.value as any })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  >
                    {stageList.map(s => (
                      <option key={s.key} value={s.key}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-tinta mb-1">Previsão de Fechamento</label>
                  <input
                    type="date"
                    value={oppForm.expected_close_date}
                    onChange={(e) => setOppForm({ ...oppForm, expected_close_date: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewOppModal(false);
                    setEditingOpp(null);
                  }}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-md"
                >
                  {editingOpp ? 'Atualizar Oportunidade' : 'Salvar Oportunidade'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Opp Modal */}
      {deletingOpp && (
        <div id="modal-delete-opp" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-md w-full p-6 shadow-sm border border-rose-200 text-tinta space-y-4">
            <div className="flex items-center space-x-3 text-rose-700">
              <div className="p-3 bg-rose-500/10 rounded-2xl border border-rose-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-tinta">Excluir Oportunidade</h3>
                <p className="text-xs text-tinta-2">Esta ação removerá a oportunidade do funil.</p>
              </div>
            </div>

            <p className="text-xs text-tinta">
              Tem certeza de que deseja remover a oportunidade <strong className="text-tinta">{deletingOpp.title}</strong>?
            </p>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingOpp(null)}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteOppConfirm}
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
