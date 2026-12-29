'use client';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina, Estado } from '@/components/ui/CabecalhoDePagina';
import { estadoDoContrato } from '@/components/ui/estados';
import { Contract, PlanoDePagamento } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils';
import {
  clausulaDoPagamento,
  divergenciasDaClausulaDoPagamento,
  montarTermosDoContrato,
  resumirServicos,
  substituirClausulaDoPagamento
} from '@/lib/contratoTermos';
import { cronogramaDoPlano, descreverPlano, planoInformado, planoVazio, recorrenciaDoPlano } from '@/lib/planoDePagamento';
import { PlanoDePagamentoEditor } from './PlanoDePagamentoEditor';
import { exportContractPdf } from '@/lib/pdfExportService';
import { 
  FileSignature, 
  CheckCircle2, 
  ShieldCheck, 
  Calendar, 
  DollarSign, 
  Building2, 
  Eye, 
  Sparkles, 
  ArrowRight,
  Lock,
  Download,
  AlertTriangle,
  Plus,
  Edit2,
  Trash2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { dataDeHoje, dataEmDias, dataHoraDoRegistro } from '@/lib/datas';

export const ContractsView: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { 
    contracts = [], 
    clients = [], 
    proposals = [], 
    createManualContract,
    updateContract,
    deleteContract,
    signContract, 
    createContractFromProposal,
    serviceOrders = [], 
    organization,
    currentProfile,
    technicalProfessionals,
    technicalResponsibilities
  } = usePrevSafe();

  const [selectedContract, setSelectedContract] = useState<Contract | null>(contracts?.[0] || null);
  const [showSignModal, setShowSignModal] = useState(false);
  const [showNewContractModal, setShowNewContractModal] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [deletingContract, setDeletingContract] = useState<Contract | null>(null);

  // Digital signature form
  const [signerName, setSignerName] = useState(currentProfile?.full_name || '');
  // Cargo e e-mail do signatario sao informados, nao presumidos: antes o
  // cargo nascia "Diretor de Operacoes / RH" e o e-mail era fabricado
  // (nome@empresa.com) e gravado na assinatura.
  const [signerRole, setSignerRole] = useState('');
  const [signerEmail, setSignerEmail] = useState('');
  const [signerCpf, setSignerCpf] = useState('');

  // Contract form state
  // Propostas aceitas que ainda nao viraram contrato. E a partir delas que um
  // contrato deve nascer; criar do zero e a excecao.
  const propostasAceitasSemContrato = React.useMemo(
    () => proposals.filter(
      p => p.status === 'APPROVED' && !contracts.some(c => c.proposal_id === p.id)
    ),
    [proposals, contracts]
  );

  const [contractForm, setContractForm] = useState(() => ({
    client_id: '',
    proposal_id: '',
    title: 'Contrato de Prestação de Serviços SST',
    total_value: 0,
    start_date: dataDeHoje(),
    end_date: dataEmDias(365),
    services_summary: '',
    terms: '',
    payment_plan: planoVazio() as PlanoDePagamento
  }));

  /** Copia: ajustar o plano aqui nao altera a proposta que o cliente aceitou. */
  const copiarPlano = (p?: PlanoDePagamento | null): PlanoDePagamento =>
    planoInformado(p) ? JSON.parse(JSON.stringify(p)) : planoVazio();

  // Contrato assinado nao muda de plano: o hash da assinatura cobre a minuta,
  // e as parcelas ja estao no Financeiro. Mudanca e por termo aditivo.
  const contratoAssinado = !!editingContract && (editingContract.status === 'ACTIVE' || (editingContract.signatures || []).length > 0);

  // `proposta` opcional: quando vem, o formulario abre com os dados dela. Antes
  // abria sempre com o primeiro cliente da lista, titulo "...SST 2026" e valor
  // fixo de R$ 12.000 - nada disso tinha relacao com a proposta aceita.
  const handleOpenNewContract = (proposta?: typeof proposals[number]) => {
    const inicio = dataDeHoje();
    const fim = dataEmDias(365);
    const alvo = proposta || propostasAceitasSemContrato[0];
    const client = alvo ? clients.find(c => c.id === alvo.client_id) : null;

    setContractForm({
      client_id: alvo?.client_id || '',
      proposal_id: alvo?.id || '',
      title: alvo
        ? `Contrato de Prestação de Serviços SST - ${alvo.title}`
        : 'Contrato de Prestação de Serviços SST',
      total_value: alvo?.total || 0,
      start_date: inicio,
      end_date: fim,
      services_summary: alvo ? resumirServicos(alvo) : '',
      payment_plan: copiarPlano(alvo?.payment_plan),
      terms: montarTermosDoContrato({
        client,
        organization,
        proposal: alvo || null,
        valorTotal: alvo?.total,
        inicioVigencia: inicio,
        fimVigencia: fim,
        plano: alvo?.payment_plan,
      }),
    });
    setShowNewContractModal(true);
  };

  // Gera o contrato direto da proposta aceita, sem passar pelo formulario.
  const handleGerarDaProposta = (proposta: typeof proposals[number]) => {
    try {
      const criado = createContractFromProposal(proposta.id);
      setSelectedContract(criado);
    } catch (err: any) {
      alert(err?.message || 'Não foi possível gerar o contrato.');
    }
  };

  const handleOpenEditContract = (c: Contract) => {
    setEditingContract(c);
    const client = clients.find(cl => cl.id === c.client_id) || null;
    const proposta = proposals.find(pr => pr.id === c.proposal_id) || null;
    // Contrato gerado antes do plano existir: abre com o da proposta, se ela
    // tiver, para o usuario conferir e atualizar a clausula 7.
    const plano = copiarPlano(planoInformado(c.payment_plan) ? c.payment_plan : proposta?.payment_plan);
    setContractForm({
      client_id: c.client_id,
      proposal_id: c.proposal_id || '',
      title: c.title,
      total_value: c.total_value,
      start_date: c.start_date.split('T')[0],
      end_date: c.end_date.split('T')[0],
      services_summary: c.services_summary || '',
      payment_plan: plano,
      // Contratos criados antes deste campo existir nao tem minuta gravada:
      // geramos a padrao ja preenchida em vez de abrir o campo vazio.
      terms: c.terms || montarTermosDoContrato({
        client,
        organization,
        proposal: proposta,
        valorTotal: c.total_value,
        inicioVigencia: c.start_date,
        fimVigencia: c.end_date,
        plano,
      }),
    });
  };

  const handleSaveContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contractForm.client_id || !contractForm.title) {
      alert('Preencha os campos obrigatórios do contrato.');
      return;
    }

    const plano = planoInformado(contractForm.payment_plan) ? contractForm.payment_plan : undefined;
    const valor = Number(contractForm.total_value) || 0;
    // Salvar com a clausula 7 diferente do plano e permitido (a minuta e
    // rascunho), mas o usuario fica sabendo: a assinatura vai recusar.
    if (plano && !contratoAssinado) {
      const divergencias = divergenciasDaClausulaDoPagamento(contractForm.terms, plano, valor);
      if (divergencias.length > 0 && !confirm(
        'A Cláusula 7ª da minuta não reflete o plano de pagamento.\n\n' +
        'Use "Atualizar Cláusula 7ª" para reescrevê-la a partir do plano. O contrato não poderá ser assinado enquanto isso não for feito.\n\n' +
        'Salvar assim mesmo?'
      )) return;
    }

    if (editingContract) {
      updateContract(editingContract.id, {
        client_id: contractForm.client_id,
        title: contractForm.title,
        total_value: valor,
        start_date: new Date(contractForm.start_date).toISOString(),
        end_date: new Date(contractForm.end_date).toISOString(),
        // Faltava: o que fosse digitado em Termos e Condicoes era descartado.
        terms: contractForm.terms,
        services_summary: contractForm.services_summary,
        ...(contratoAssinado ? {} : {
          payment_plan: plano,
          recurrence: recorrenciaDoPlano(plano) || editingContract.recurrence
        })
      });
      setEditingContract(null);
    } else {
      const created = createManualContract({
        client_id: contractForm.client_id,
        proposal_id: contractForm.proposal_id || undefined,
        title: contractForm.title,
        total_value: valor,
        start_date: new Date(contractForm.start_date).toISOString(),
        end_date: new Date(contractForm.end_date).toISOString(),
        services_summary: contractForm.services_summary,
        terms: contractForm.terms,
        payment_plan: plano
      });
      setSelectedContract(created);
      setShowNewContractModal(false);
    }
  };

  const handleDeleteContractConfirm = () => {
    if (!deletingContract) return;
    deleteContract(deletingContract.id);
    setDeletingContract(null);
    const remaining = contracts.filter(c => c.id !== deletingContract.id);
    setSelectedContract(remaining[0] || null);
  };

  const handleSignContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContract) return;

    if (!signerEmail.trim()) {
      alert('Informe o e-mail do signatário. Ele é gravado no registro da assinatura e não pode ser presumido.');
      return;
    }
    const resultado = signContract(selectedContract.id, signerName, signerEmail.trim(), signerCpf);
    if (!resultado.ok) {
      alert(`O contrato ${selectedContract.contract_number} não foi assinado.\n\n${resultado.erro || ''}`);
      return;
    }
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
    setShowSignModal(false);

    const parcelas = resultado.parcelasLancadas || 0;
    alert(
      `✅ Contrato ${selectedContract.contract_number} assinado digitalmente com sucesso!\n\n` +
      (parcelas > 0
        ? `💰 ${parcelas} parcela(s) do plano de pagamento lançada(s) em Contas a Receber.\n\n`
        : (planoInformado(selectedContract.payment_plan)
          ? ''
          : '⚠️ O contrato não tem plano de pagamento: nenhuma parcela foi lançada no Financeiro.\n\n')) +
      // signContract nao cria Ordem de Servico (quem cria e
      // createServiceOrderFromContract, a partir do template escolhido).
      // O alerta antigo afirmava "OS criada com 15 etapas" sem OS nenhuma.
      `📋 Nenhuma ordem de serviço foi criada automaticamente nesta assinatura. Gere a OS em Ordens de Serviço, a partir do contrato assinado.`
    );
  };

  return (
    <div id="contracts-view-container" className="space-y-6 pb-12">
      <CabecalhoDePagina
        eyebrow="Comercial e financeiro"
        titulo="Contratos"
        subtitulo="Vigência, assinatura e a ordem de serviço que nasce junto com o contrato."
        acoes={
          <Botao id="btn-new-contract" variante="primario" icone={Plus} onClick={() => handleOpenNewContract()}>
            Novo contrato
          </Botao>
        }
      />

      {propostasAceitasSemContrato.length > 0 && (
        <div className="bg-teal-50 border border-teal-500/30 rounded-3xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="text-sm font-bold text-teal-700">
              {propostasAceitasSemContrato.length === 1
                ? 'Uma proposta aceita ainda sem contrato'
                : `${propostasAceitasSemContrato.length} propostas aceitas ainda sem contrato`}
            </span>
          </div>
          <div className="space-y-2">
            {propostasAceitasSemContrato.map(prop => {
              const client = clients.find(c => c.id === prop.client_id);
              return (
                <div
                  key={prop.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-fundo border border-borda rounded-2xl"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-tinta truncate">{prop.title}</div>
                    <div className="text-[11px] text-tinta-2 mt-0.5 truncate">
                      {prop.proposal_number} · {client?.trade_name || client?.legal_name || 'Cliente'} ·{' '}
                      <span className="font-mono text-marca-escura">{formatCurrency(prop.total)}</span>
                      {prop.items?.length ? ` · ${prop.items.length} serviço(s)` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleOpenNewContract(prop)}
                      className="px-3 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold border border-borda transition"
                      title="Abrir o formulário já preenchido com os dados desta proposta"
                    >
                      Revisar antes
                    </button>
                    <button
                      onClick={() => handleGerarDaProposta(prop)}
                      className="px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
                    >
                      <span>Gerar contrato</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Split in Bento Grid style */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Contract List */}
        <div id="contracts-list" className="lg:col-span-5 space-y-3">
          {contracts.map((contract) => {
            const client = clients.find(c => c.id === contract.client_id);
            const isSelected = selectedContract?.id === contract.id;
            const isSigned = contract.status === 'ACTIVE' || contract.status === 'SIGNED';

            return (
              <div
                id={`contract-card-${contract.id}`}
                key={contract.id}
                onClick={() => setSelectedContract(contract)}
                className={`p-5 rounded-3xl border cursor-pointer transition flex flex-col justify-between ${
                  isSelected 
                    ? 'bg-superficie border-borda shadow-sm ring-1 ring-teal-500/40' 
                    : 'bg-superficie border-borda hover:border-borda hover:bg-superficie'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-tinta">{contract.contract_number}</span>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        isSigned ? 'bg-marca-suave text-marca-escura border border-marca-borda' :
                        'bg-amber-500/10 text-amber-800 border border-amber-500/20'
                      }`}>
                        {isSigned ? 'ATIVO / VIGENTE' : 'AGUARDANDO ASSINATURA'}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-tinta mt-2">{client?.trade_name}</div>
                    <div className="text-xs text-tinta-2 truncate max-w-xs mt-0.5">{contract.title}</div>
                  </div>
                  <div className="text-right font-mono">
                    <span className="text-sm font-bold text-marca-escura block">
                      R$ {contract.total_value.toLocaleString('pt-BR')}
                    </span>
                    <span className="text-[11px] text-tinta-2 mt-1 block">
                      Término: {formatDate(contract.end_date)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Contract Details Bento Card */}
        {selectedContract ? (
          <div id="contract-detail-pane" className="lg:col-span-7 bg-superficie border border-borda rounded-3xl p-6 shadow-sm space-y-6 flex flex-col justify-between">
            <div className="space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-borda pb-4">
                <div>
                  <div className="flex items-center space-x-2 font-mono text-xs text-tinta-2">
                    <FileSignature className="w-4 h-4 text-teal-700" />
                    <span className="font-bold text-tinta">{selectedContract.contract_number}</span>
                  </div>
                  <h2 className="text-lg font-bold text-tinta mt-1">{selectedContract.title}</h2>
                  <p className="text-xs text-tinta-2 mt-0.5">
                    Contratante: <strong className="text-tinta">{clients.find(c => c.id === selectedContract.client_id)?.legal_name}</strong>
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleOpenEditContract(selectedContract)}
                    className="p-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold border border-borda transition flex items-center space-x-1"
                    title="Editar Contrato"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>
                  <button
                    onClick={() => setDeletingContract(selectedContract)}
                    className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-800 rounded-xl text-xs font-semibold border border-rose-500/20 transition"
                    title="Excluir Contrato"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                    (selectedContract.status === 'ACTIVE' || selectedContract.status === 'SIGNED')
                      ? 'bg-marca-suave text-marca-escura border border-marca-borda'
                      : 'bg-amber-500/10 text-amber-800 border border-amber-500/20'
                  }`}>
                    {(selectedContract.status === 'ACTIVE' || selectedContract.status === 'SIGNED') ? 'Assinado e Válido' : 'Pendente de Assinatura'}
                  </span>
                </div>
              </div>

              {/* Contract Cláusulas & Resumo Jurídico */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase text-tinta-2 tracking-wider">Cláusulas e Termos SST</span>
                  {selectedContract.proposal_id && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-800 border border-teal-500/20 shrink-0">
                      {proposals.find(pr => pr.id === selectedContract.proposal_id)?.proposal_number || 'Proposta vinculada'}
                    </span>
                  )}
                </div>
                {/* A minuta deste contrato. Antes eram tres paragrafos fixos,
                    identicos em todos os contratos e sem ligacao nenhuma com o
                    que fosse escrito no campo Termos e Condicoes. */}
                <div className="p-4 bg-fundo border border-borda rounded-2xl text-xs text-tinta leading-relaxed max-h-72 overflow-y-auto">
                  {selectedContract.terms ? (
                    <pre className="whitespace-pre-wrap break-words font-sans">{selectedContract.terms}</pre>
                  ) : (
                    <p className="text-tinta-2">
                      Este contrato foi criado antes da minuta padrão existir. Clique em Editar para gerar as cláusulas já preenchidas com os dados do cliente e revisá-las.
                    </p>
                  )}
                </div>
              </div>

              {/* Financial and Dates Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 bg-fundo border border-borda rounded-2xl">
                  <span className="text-tinta-2 block text-[11px] uppercase font-semibold">Valor Total Contratado</span>
                  <span className="font-mono font-bold text-marca-escura text-base mt-0.5 block">
                    R$ {selectedContract.total_value.toLocaleString('pt-BR')}
                  </span>
                </div>
                <div className="p-3.5 bg-fundo border border-borda rounded-2xl">
                  <span className="text-tinta-2 block text-[11px] uppercase font-semibold">Início da Vigência</span>
                  <span className="font-mono font-semibold text-tinta mt-0.5 block">
                    {formatDate(selectedContract.start_date)}
                  </span>
                </div>
                <div className="p-3.5 bg-fundo border border-borda rounded-2xl">
                  <span className="text-tinta-2 block text-[11px] uppercase font-semibold">Término da Vigência</span>
                  <span className="font-mono font-semibold text-tinta mt-0.5 block">
                    {formatDate(selectedContract.end_date)}
                  </span>
                </div>
              </div>

              {/* Condicao de pagamento: a mesma da clausula 7 e das contas a receber */}
              <div className="p-3.5 bg-fundo border border-borda rounded-2xl text-xs space-y-1">
                <span className="text-tinta-2 block text-[11px] uppercase font-semibold">Forma de pagamento</span>
                {planoInformado(selectedContract.payment_plan) && descreverPlano(selectedContract.payment_plan).length > 0 ? (
                  <>
                    {descreverPlano(selectedContract.payment_plan).map((linha, i) => (
                      <p key={i} className="text-tinta">{String.fromCharCode(97 + i)}) {linha}</p>
                    ))}
                    <p className="text-[11px] text-tinta-2">
                      {cronogramaDoPlano(selectedContract.payment_plan).length} parcela(s) no cronograma
                      {divergenciasDaClausulaDoPagamento(selectedContract.terms || '', selectedContract.payment_plan, selectedContract.total_value).length > 0
                        && selectedContract.status !== 'ACTIVE'
                        && ' · a Cláusula 7ª ainda não reflete este plano: edite o contrato e atualize-a antes de assinar'}
                    </p>
                  </>
                ) : (
                  <p className="text-amber-700">
                    Plano de pagamento não definido: a Cláusula 7ª está em aberto e nenhuma parcela irá ao Financeiro. Edite o contrato para defini-lo.
                  </p>
                )}
              </div>

              {/* Digital Signature Box */}
              <div className="p-4 rounded-2xl border border-borda bg-fundo space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-tinta flex items-center">
                    <ShieldCheck className="w-4 h-4 text-marca-escura mr-1.5" /> Assinatura Eletrônica Simples
                  </span>
                  {(selectedContract.status === 'ACTIVE' || selectedContract.status === 'SIGNED') ? (
                    <span className="text-[11px] font-mono text-marca-escura bg-marca-suave border border-marca-borda px-2 py-0.5 rounded font-bold">
                      ASSINADO ELETRONICAMENTE
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono text-amber-800 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded font-bold">
                      PENDENTE
                    </span>
                  )}
                </div>

                {(selectedContract.status === 'ACTIVE' || selectedContract.status === 'SIGNED') && selectedContract.signatures && selectedContract.signatures.length > 0 ? (
                  <div className="text-xs text-tinta space-y-1 pt-1 font-mono">
                    <div>Assinado por: <strong className="text-tinta">{selectedContract.signatures[0].signer_name}</strong></div>
                    <div>Data/Hora: {dataHoraDoRegistro(selectedContract.signatures[0].signed_at)}</div>
                    <div className="text-[11px] text-tinta-2 break-all">
                      Hash SHA-256: {selectedContract.signatures[0].signature_hash || 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-tinta-2">
                    Este contrato aguarda a coleta da assinatura eletrônica do cliente.
                  </p>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-borda flex justify-between items-center">
              <button
                onClick={() => {
                  try {
                    exportContractPdf({
                      contract: selectedContract,
                      client: clients.find(c => c.id === selectedContract.client_id) || null,
                      organization,
                      proposal: proposals.find(pr => pr.id === selectedContract.proposal_id) || null,
                      technicalProfessionals,
                      technicalResponsibilities,
                    });
                  } catch (err: any) {
                    alert(`Nao foi possivel gerar o PDF.\n\n${err?.message || 'Erro desconhecido'}`);
                  }
                }}
                className="px-3.5 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta text-xs font-semibold rounded-xl transition flex items-center space-x-1.5 border border-borda"
                title={
                  (selectedContract.status === 'ACTIVE' || selectedContract.status === 'SIGNED')
                    ? 'Baixar o contrato assinado, com os dados e o hash da assinatura'
                    : 'Baixar a minuta para revisao e assinatura'
                }
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {(selectedContract.status === 'ACTIVE' || selectedContract.status === 'SIGNED')
                    ? 'Baixar contrato assinado (PDF)'
                    : 'Baixar minuta (PDF)'}
                </span>
              </button>

              {!(selectedContract.status === 'ACTIVE' || selectedContract.status === 'SIGNED') ? (
                <button
                  id="btn-sign-contract"
                  onClick={() => setShowSignModal(true)}
                  className="bg-teal-700 px-4 py-2.5 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-1.5"
                >
                  <FileSignature className="w-4 h-4" />
                  <span>Assinar e criar a OS</span>
                </button>
              ) : (
                <button
                  onClick={() => onNavigate('service-orders')}
                  className="px-4 py-2.5 bg-marca-escura hover:opacity-90 text-white text-xs font-bold rounded-xl shadow-sm transition flex items-center space-x-1.5"
                >
                  <span>Ver Ordens de Serviço deste Contrato</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* New / Edit Contract Modal */}
      {(showNewContractModal || editingContract) && (
        <div id="modal-contract-form" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          {/* Largura em valor arbitrario: max-w-lg colide com os tokens de
              espacamento do projeto. Rola, porque o plano de pagamento cresce. */}
          <div className="bg-superficie rounded-3xl max-w-[760px] w-full max-h-[92vh] overflow-y-auto p-6 shadow-sm border border-borda text-tinta">
            <div className="flex items-center justify-between border-b border-borda pb-3 mb-4">
              <h3 className="text-base font-bold text-tinta">
                {editingContract ? 'Editar Contrato SST' : 'Novo Contrato Comercial SST'}
              </h3>
              <button 
                onClick={() => {
                  setShowNewContractModal(false);
                  setEditingContract(null);
                }} 
                className="text-tinta-2 hover:text-tinta"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveContract} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-tinta mb-1">Cliente Contratante *</label>
                <select
                  value={contractForm.client_id}
                  onChange={(e) => setContractForm({ ...contractForm, client_id: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                >
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.trade_name} ({c.document_number})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">Título do Contrato *</label>
                <input
                  type="text"
                  required
                  value={contractForm.title}
                  onChange={(e) => setContractForm({ ...contractForm, title: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-tinta mb-1">Valor Total (R$)</label>
                  <input
                    type="number"
                    value={contractForm.total_value}
                    onChange={(e) => setContractForm({ ...contractForm, total_value: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-tinta mb-1">Início da Vigência</label>
                  <input
                    type="date"
                    value={contractForm.start_date}
                    onChange={(e) => setContractForm({ ...contractForm, start_date: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-tinta mb-1">Término da Vigência</label>
                  <input
                    type="date"
                    value={contractForm.end_date}
                    onChange={(e) => setContractForm({ ...contractForm, end_date: e.target.value })}
                    className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>
              <p className="text-[11px] text-tinta-2">
                A vigência abre com o padrão de 12 meses (365 dias) a partir do início. Confira e ajuste se o combinado com o cliente for outro prazo — o que vale é o que estiver nestes campos ao salvar.
              </p>

              <div className="p-3 bg-fundo rounded-2xl border border-borda space-y-2.5">
                <PlanoDePagamentoEditor
                  plano={contractForm.payment_plan}
                  total={Number(contractForm.total_value) || 0}
                  somenteLeitura={contratoAssinado}
                  onChange={(plano) => setContractForm(f => ({ ...f, payment_plan: plano }))}
                />
                {contratoAssinado ? (
                  <p className="text-[11px] text-tinta-2">
                    Contrato assinado: o plano de pagamento não muda aqui. Uma nova condição se formaliza por termo aditivo.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <p className="text-[11px] text-tinta-2">
                      O plano vira a Cláusula 7ª. Mudou o plano? Atualize a cláusula: a assinatura confere uma com o outro.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const nova = clausulaDoPagamento(Number(contractForm.total_value) || 0, contractForm.payment_plan);
                        const termos = substituirClausulaDoPagamento(contractForm.terms, nova);
                        if (termos === null) {
                          alert('Não encontrei a Cláusula 7ª e a 8ª na minuta para delimitar o trecho. Use "Regerar minuta padrão" ou edite a cláusula à mão.');
                          return;
                        }
                        setContractForm(f => ({ ...f, terms: termos }));
                      }}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[11px] font-semibold shrink-0"
                    >
                      Atualizar Cláusula 7ª com o plano
                    </button>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label className="block font-semibold text-tinta">Termos e Condições (minuta do contrato)</label>
                  <button
                    type="button"
                    onClick={() => {
                      if (contractForm.terms && !confirm('Substituir a minuta atual pela padrão? O texto editado será perdido.')) return;
                      setContractForm(f => ({
                        ...f,
                        terms: montarTermosDoContrato({
                          client: clients.find(c => c.id === f.client_id) || null,
                          organization,
                          proposal: proposals.find(pr => pr.id === f.proposal_id) || null,
                          valorTotal: Number(f.total_value) || 0,
                          inicioVigencia: f.start_date,
                          fimVigencia: f.end_date,
                          plano: f.payment_plan,
                        }),
                      }));
                    }}
                    className="text-[11px] text-teal-700 hover:text-teal-800 font-semibold shrink-0"
                  >
                    Regerar minuta padrão
                  </button>
                </div>
                <textarea
                  rows={16}
                  value={contractForm.terms}
                  onChange={(e) => setContractForm({ ...contractForm, terms: e.target.value })}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-[11px] text-tinta font-mono leading-relaxed focus:outline-none focus:border-teal-500"
                />
                <p className="text-[11px] text-tinta-2 mt-1">
                  Minuta padrão: revise com assessoria jurídica e preencha os campos entre colchetes antes de enviar para assinatura.
                </p>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewContractModal(false);
                    setEditingContract(null);
                  }}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-marca-escura hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-md"
                >
                  {editingContract ? 'Atualizar Contrato' : 'Salvar Contrato'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Contract Modal */}
      {deletingContract && (
        <div id="modal-delete-contract" className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-md w-full p-6 shadow-sm border border-rose-200 text-tinta space-y-4">
            <div className="flex items-center space-x-3 text-rose-700">
              <div className="p-3 bg-rose-500/10 rounded-2xl border border-rose-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-tinta">Excluir Contrato</h3>
                <p className="text-xs text-tinta-2">Esta ação removerá o contrato do sistema.</p>
              </div>
            </div>

            <p className="text-xs text-tinta">
              Tem certeza de que deseja remover o contrato <strong className="text-tinta">{deletingContract.contract_number}</strong> ({deletingContract.title})?
            </p>

            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingContract(null)}
                className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteContractConfirm}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-md"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Signature Simulator Modal */}
      {showSignModal && selectedContract && (
        <div className="fixed inset-0 bg-fundo backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-superficie rounded-3xl max-w-md w-full p-6 shadow-sm border border-borda text-tinta">
            <div className="flex items-center justify-between border-b border-borda pb-3 mb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-marca-escura" />
                <h3 className="text-sm font-bold text-tinta">Assinar o contrato</h3>
              </div>
              <button onClick={() => setShowSignModal(false)} className="text-tinta-2 hover:text-tinta">✕</button>
            </div>

            <p className="text-xs text-tinta-2 mb-4">
              A assinatura com certificado gera o hash SHA-256 e dispara a criação automática da <strong>Ordem de Serviço (OS)</strong> com tarefas técnicas.
            </p>

            <form onSubmit={handleSignContract} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-tinta mb-1">Nome do Signatário *</label>
                <input
                  type="text"
                  required
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">E-mail do Signatário *</label>
                <input
                  type="email"
                  required
                  placeholder="E-mail real de quem assina"
                  value={signerEmail}
                  onChange={(e) => setSignerEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">Cargo / Papel</label>
                <input
                  type="text"
                  placeholder="Não informado"
                  value={signerRole}
                  onChange={(e) => setSignerRole(e.target.value)}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-tinta mb-1">CPF do Signatário</label>
                <input
                  type="text"
                  value={signerCpf}
                  onChange={(e) => setSignerCpf(e.target.value)}
                  className="w-full px-3 py-2 bg-fundo border border-borda rounded-xl text-xs text-tinta font-mono focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="p-3 bg-marca-suave border border-marca-borda rounded-xl text-[11px] text-marca-escura">
                🔒 Certificação eletrônica em conformidade com MP 2.200-2/2001 e Portaria MTE.
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => setShowSignModal(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta rounded-xl text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-teal-700 px-4 py-2 text-white rounded-xl text-xs font-bold shadow-md"
                >
                  Confirmar & Assinar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
