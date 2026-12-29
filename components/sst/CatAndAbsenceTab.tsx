'use client';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Estado } from '@/components/ui/CabecalhoDePagina';
import { estadoDaCAT, estadoDoAfastamento } from '@/components/ui/estados';
import { SSTCATRecord, SSTWorkAbsence } from '@/types';
import { dataDeHoje, dataEmDias } from '@/lib/datas';
import { prazoS2210 } from '@/lib/esocialPrazos';
import { exportCatEspelhoPdf } from '@/lib/pdfExportService';
import { AssinarPdfA1Modal } from './AssinarPdfA1Modal';
import { 
  AlertOctagon, 
  Plus, 
  Trash2, 
  Search, 
  CheckCircle2, 
  Send, 
  BedDouble,
  Info
} from 'lucide-react';

interface CatAndAbsenceTabProps {
  selectedClientId: string;
}

const todayISO = () => dataDeHoje();

// Usa dataEmDias em vez de somar no Date e chamar toISOString(): aquela
// versao convertia para UTC depois da soma, entao das 21h em diante toda
// data saia um dia a frente. Num afastamento isso desloca o end_date que
// alimenta o S-2230.
const addDaysISO = (days: number) => dataEmDias(days);

export const CatAndAbsenceTab: React.FC<CatAndAbsenceTabProps> = ({ selectedClientId }) => {
  const {
    organization,
    clients,
    catRecords,
    workAbsences,
    employees,
    units,
    addCatRecord,
    transmitCatRecord,
    addWorkAbsence,
    transmitWorkAbsence,
    generateS2210FromCat,
    generateS2230FromAbsence
  } = usePrevSafe();

  const [activeSubTab, setActiveSubTab] = useState<'CAT' | 'ABSENCE'>('CAT');
  const [catParaAssinar, setCatParaAssinar] = useState<SSTCATRecord | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // CAT Modal
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  // Nenhum campo nasce preenchido com fato: tipo da CAT, tipo do acidente,
  // local, tratamento, obito e afastamento sao declaracao com efeito
  // previdenciario (Lei 8.213/91, art. 22). Antes vinham INICIAL/TIPICO/
  // estabelecimento do empregador/ambulatorial/sem obito/0 dias escondidos
  // - nem apareciam no formulario - e o primeiro trabalhador da lista.
  const [catForm, setCatForm] = useState<{
    employee_id: string;
    cat_type: '' | 'INICIAL' | 'REABERTURA' | 'COMUNICACAO_OBITO';
    accident_type: '' | 'TIPICO' | 'TRAJETO' | 'DOENCA_OCUPACIONAL';
    accident_date: string;
    accident_time: string;
    hours_worked_before_accident: string;
    death_occurred: '' | 'SIM' | 'NAO';
    death_date?: string;
    police_report: '' | 'SIM' | 'NAO';
    location_type: '' | 'ESTABELECIMENTO_EMPREGADOR' | 'EMPRESA_TERCEIRA' | 'VIA_PUBLICA' | 'EMBARCACAO' | 'OUTROS';
    location_description: string;
    body_part_code: string;
    body_part_name: string;
    causative_agent_code: string;
    causative_agent_name: string;
    medical_name: string;
    medical_crm: string;
    medical_uf: string;
    cid_10: string;
    days_away: string;
    treatment_type: '' | 'AMBULATORIAL' | 'INTERNACAO';
    copy_worker_date: string;
    copy_union_date: string;
  }>({
    employee_id: '',
    cat_type: '',
    accident_type: '',
    accident_date: '',
    accident_time: '',
    hours_worked_before_accident: '',
    death_occurred: '',
    police_report: '',
    location_type: '',
    location_description: '',
    body_part_code: '',
    body_part_name: '',
    causative_agent_code: '',
    causative_agent_name: '',
    medical_name: '',
    medical_crm: '',
    medical_uf: '',
    cid_10: '',
    days_away: '',
    treatment_type: '',
    copy_worker_date: '',
    copy_union_date: ''
  });

  // Absence Modal
  const [isAbsenceModalOpen, setIsAbsenceModalOpen] = useState(false);
  const [absenceForm, setAbsenceForm] = useState<{
    employee_id: string;
    reason_code_table_18: string;
    reason_description: string;
    start_date: string;
    end_date: string;
    estimated_days: number;
    is_traffic_accident: boolean;
    physician_name: string;
    physician_crm: string;
    physician_uf: string;
    cid_10: string;
  }>({
    employee_id: employees[0]?.id || '',
    reason_code_table_18: '01',
    reason_description: '01 - Acidente de trabalho / doença do trabalho',
    start_date: todayISO(),
    end_date: addDaysISO(1),
    estimated_days: 1,
    is_traffic_accident: false,
    physician_name: '',
    physician_crm: '',
    physician_uf: '',
    cid_10: ''
  });

  // `erro`: o evento nao foi montado e o texto diz o que falta. A faixa era
  // sempre verde e dizia "transmitido ... com recibo gerado" - o sistema nao
  // transmite, e o evento podia nem ter sido criado.
  const [notificationMsg, setNotificationMsg] = useState<{ texto: string; erro: boolean } | null>(null);
  const avisar = (texto: string, erro = false) => {
    setNotificationMsg({ texto, erro });
    setTimeout(() => setNotificationMsg(null), erro ? 15000 : 6000);
  };
  const comPendencias = (evento: string, pendencias: string[]) =>
    `${evento} não foi gerado. Falta: ${pendencias.join(' | ')}`;

  const clientEmployees = employees.filter(e => !selectedClientId || e.client_id === selectedClientId);

  const filteredCats = catRecords.filter(c => {
    if (selectedClientId && c.client_id !== selectedClientId) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return c.worker_name.toLowerCase().includes(q) || 
             c.cid_10.toLowerCase().includes(q) ||
             c.cat_number.toLowerCase().includes(q);
    }
    return true;
  });

  const filteredAbsences = workAbsences.filter(a => {
    if (selectedClientId && a.client_id !== selectedClientId) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return a.worker_name.toLowerCase().includes(q) || 
             (a.cid_10 && a.cid_10.toLowerCase().includes(q)) ||
             a.reason_description.toLowerCase().includes(q);
    }
    return true;
  });

  const handleSaveCat = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(x => x.id === catForm.employee_id);
    if (!emp || !catForm.cid_10) return;
    const faltando = [
      !catForm.cat_type && 'tipo da CAT',
      !catForm.accident_type && 'tipo do acidente',
      !catForm.location_type && 'local do acidente',
      !catForm.treatment_type && 'tipo de tratamento',
      !catForm.death_occurred && 'se houve óbito',
      !catForm.police_report && 'se houve boletim de ocorrência',
      catForm.days_away === '' && 'dias de afastamento (0 se não houve)'
    ].filter(Boolean);
    if (faltando.length > 0) {
      avisar(`CAT não registrada. Informe: ${faltando.join(', ')}. Nada disso é presumido.`, true);
      return;
    }

    const newCat = addCatRecord({
      client_id: emp.client_id,
      employee_id: emp.id,
      // Sem numero fabricado: o numero da CAT e o do recibo oficial. Vazio
      // ate o envio ser registrado - "CAT-2026-000001" local se confunde
      // com numero oficial.
      cat_number: '',
      worker_name: emp.name,
      worker_cpf: emp.cpf,
      worker_registration: emp.registration_number,
      // Vinham CBO 7212-05 (soldador) e funcao 'Operador' quando o cadastro
      // do trabalhador nao tinha: numa CAT, que tem efeito previdenciario, a
      // funcao declarada e o que caracteriza o acidente de trabalho.
      worker_cbo: emp.cbo || '',
      worker_role: emp.job_title || '',
      cat_type: catForm.cat_type as 'INICIAL' | 'REABERTURA' | 'COMUNICACAO_OBITO',
      accident_date: catForm.accident_date,
      accident_time: catForm.accident_time,
      accident_type: catForm.accident_type as 'TIPICO' | 'TRAJETO' | 'DOENCA_OCUPACIONAL',
      hours_worked_before_accident: catForm.hours_worked_before_accident,
      death_occurred: catForm.death_occurred === 'SIM',
      death_date: catForm.death_occurred === 'SIM' ? catForm.death_date : undefined,
      police_report: catForm.police_report === 'SIM',
      location_type: catForm.location_type as 'ESTABELECIMENTO_EMPREGADOR' | 'EMPRESA_TERCEIRA' | 'VIA_PUBLICA' | 'EMBARCACAO' | 'OUTROS',
      location_description: catForm.location_description,
      body_part_code: catForm.body_part_code,
      body_part_name: catForm.body_part_name,
      causative_agent_code: catForm.causative_agent_code,
      causative_agent_name: catForm.causative_agent_name,
      medical_name: catForm.medical_name,
      medical_crm: catForm.medical_crm,
      medical_uf: catForm.medical_uf,
      cid_10: catForm.cid_10,
      days_away: Number(catForm.days_away) || 0,
      treatment_type: catForm.treatment_type as 'AMBULATORIAL' | 'INTERNACAO',
      copies_delivered: {
        worker: catForm.copy_worker_date || undefined,
        union: catForm.copy_union_date || undefined
      },
      // DRAFT: so fica pronta para envio depois de o S-2210 passar na conferencia.
      status: 'DRAFT'
    });

    // A CAT recem-gravada vai junto: o estado ainda nao a tem.
    const { evento, pendencias } = generateS2210FromCat(newCat.id, newCat);
    if (evento) {
      avisar(`CAT registrada (sem número oficial até o envio). S-2210 montado com os campos conferidos; não validado contra o XSD, não assinado e não transmitido.`);
    } else {
      avisar(`CAT registrada (sem número oficial até o envio). ${comPendencias('O S-2210', pendencias)}`, true);
    }
    setIsCatModalOpen(false);
  };

  const handleSaveAbsence = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find(x => x.id === absenceForm.employee_id);
    if (!emp || !absenceForm.cid_10) return;

    const newAbs = addWorkAbsence({
      client_id: emp.client_id,
      employee_id: emp.id,
      worker_name: emp.name,
      worker_cpf: emp.cpf,
      worker_registration: emp.registration_number,
      worker_cbo: emp.cbo || '',
      reason_code_table_18: absenceForm.reason_code_table_18,
      reason_description: absenceForm.reason_description,
      start_date: absenceForm.start_date,
      end_date: absenceForm.end_date,
      estimated_days: absenceForm.estimated_days,
      is_traffic_accident: absenceForm.is_traffic_accident,
      physician_name: absenceForm.physician_name,
      physician_crm: absenceForm.physician_crm,
      physician_uf: absenceForm.physician_uf,
      cid_10: absenceForm.cid_10,
      status: 'ACTIVE_AWAY'
    });

    const { evento, pendencias } = generateS2230FromAbsence(newAbs.id, newAbs);
    if (evento) {
      avisar('Afastamento registrado. S-2230 montado com os campos conferidos; não validado contra o XSD, não assinado e não transmitido.');
    } else {
      avisar(`Afastamento registrado. ${comPendencias('O S-2230', pendencias)}`, true);
    }
    setIsAbsenceModalOpen(false);
  };

  // O PrevSafe nao transmite: monta o evento, confere os campos e o deixa
  // pronto para quem envia pelo canal oficial.
  const handleTransmitCat = (catId: string) => {
    const r = transmitCatRecord(catId);
    if (r.success) avisar('S-2210 pronto para envio: campos conferidos, não validado contra o XSD, não assinado e não transmitido.');
    else avisar(`O S-2210 não ficou pronto. Falta: ${r.error}`, true);
  };

  const handleTransmitAbsence = (absId: string) => {
    const r = transmitWorkAbsence(absId);
    if (r.success) avisar('S-2230 pronto para envio: campos conferidos, não validado contra o XSD, não assinado e não transmitido.');
    else avisar(`O S-2230 não ficou pronto. Falta: ${r.error}`, true);
  };

  return (
    <div className="space-y-6" id="cat-absence-tab-container">
      {notificationMsg && (
        <div className={`p-4 rounded-xl flex items-center justify-between gap-3 text-xs animate-in fade-in ${notificationMsg.erro ? 'bg-amber-500/10 border border-amber-500/30 text-amber-800' : 'bg-teal-500/10 border border-teal-500/30 text-teal-800'}`}>
          <div className="flex items-center gap-2">
            {notificationMsg.erro
              ? <AlertOctagon className="w-5 h-5 text-amber-700 shrink-0" />
              : <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0" />}
            <span className="font-semibold">{notificationMsg.texto}</span>
          </div>
          <span className={`text-[11px] font-bold px-2 py-1 rounded shrink-0 ${notificationMsg.erro ? 'bg-marca-escura text-white' : 'bg-marca-escura text-white'}`}>
            {notificationMsg.erro ? 'Com pendências' : 'Não transmitido'}
          </span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-superficie p-4 rounded-xl border border-borda">
        <div className="flex items-center space-x-2">
          <button
            type="button"
            id="subtab-cat-btn"
            onClick={() => setActiveSubTab('CAT')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
              activeSubTab === 'CAT'
                ? 'bg-marca-escura text-white shadow-sm'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <AlertOctagon className="w-4 h-4" />
            Comunicação de Acidente (CAT / S-2210) ({filteredCats.length})
          </button>
          <button
            type="button"
            id="subtab-absence-btn"
            onClick={() => setActiveSubTab('ABSENCE')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2 ${
              activeSubTab === 'ABSENCE'
                ? 'bg-marca-escura text-white shadow-sm'
                : 'text-tinta-2 hover:text-tinta hover:bg-superficie-2'
            }`}
          >
            <BedDouble className="w-4 h-4" />
            Afastamentos Temporários (S-2230) ({filteredAbsences.length})
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-tinta-2 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              id="cat-search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar colaborador ou CID..."
              className="bg-fundo border border-borda rounded-lg pl-9 pr-3 py-1.5 text-xs text-tinta placeholder-tinta-3 focus:outline-none focus:border-teal-500"
            />
          </div>

          {activeSubTab === 'CAT' ? (
            <button
              type="button"
              id="add-cat-btn"
              onClick={() => setIsCatModalOpen(true)}
              className="px-3.5 py-1.5 bg-rose-100 hover:bg-rose-200 text-rose-900 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm border border-rose-200"
            >
              <Plus className="w-4 h-4" />
              Emitir Nova CAT (S-2210)
            </button>
          ) : (
            <button
              type="button"
              id="add-absence-btn"
              onClick={() => setIsAbsenceModalOpen(true)}
              className="px-3.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shadow-sm border border-amber-200"
            >
              <Plus className="w-4 h-4" />
              Lançar Afastamento (S-2230)
            </button>
          )}
        </div>
      </div>

      <div className="bg-superficie border border-borda rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
        <div className="text-xs text-tinta space-y-1">
          <p className="font-semibold text-tinta">
            Regras de Prazos Legais eSocial & Previdência Social:
          </p>
          <p className="text-tinta-2">
            • <strong>CAT (S-2210):</strong> Prazo de transmissão de até 1 dia útil após o acidente (ou imediatamente em caso de óbito).<br/>
            • <strong>Afastamentos (S-2230):</strong> Transmissão até o dia 15 do mês subsequente ou até 3 dias úteis para afastamentos por acidente de trabalho.
          </p>
        </div>
      </div>

      {activeSubTab === 'CAT' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="cat-records-grid">
          {filteredCats.map((cat) => {
            return (
              <div 
                key={cat.id} 
                id={`cat-card-${cat.id}`}
                className="bg-superficie border border-borda rounded-xl p-5 space-y-4 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-rose-500/10 border border-rose-500/30 text-rose-700 text-[11px] font-mono font-bold rounded">
                        {cat.receipt_number || cat.cat_number || 'Sem número oficial'} • {cat.cat_type}
                      </span>
                      <span className="px-2 py-0.5 bg-superficie-2 text-tinta text-[11px] rounded">
                        Acidente {cat.accident_type}
                      </span>
                    </div>
                    <h4 className="font-bold text-tinta text-sm mt-1">{cat.worker_name}</h4>
                    <p className="text-xs text-tinta-2 font-mono">CPF: {cat.worker_cpf} • Matrícula: {cat.worker_registration}</p>
                  </div>

                  <div className="text-right">
                    <EstadoDaCAT cat={cat} />
                    {cat.receipt_number && (
                      <p className="text-[11px] text-tinta-2 font-mono mt-1">Rec: {cat.receipt_number}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs bg-fundo p-3 rounded-lg border border-borda text-tinta">
                  <div>
                    <span className="text-tinta-2 block text-[11px]">Data & Hora do Acidente:</span>
                    <span>{cat.accident_date} às {cat.accident_time}</span>
                  </div>
                  <div>
                    <span className="text-tinta-2 block text-[11px]">Parte do Corpo Atingida:</span>
                    <span className="truncate block">{cat.body_part_name}</span>
                  </div>
                  <div>
                    <span className="text-tinta-2 block text-[11px]">Agente Causador:</span>
                    <span className="truncate block">{cat.causative_agent_name}</span>
                  </div>
                  <div>
                    <span className="text-tinta-2 block text-[11px]">Diagnóstico Médico / CID-10:</span>
                    <span className="font-mono text-rose-700 font-bold">{cat.cid_10}</span>
                  </div>
                </div>

                {/* Prazo legal e copias: art. 22 da Lei 8.213/91. O prazo e
                    calculado da data do acidente (1o dia util seguinte;
                    obito, imediato) e as copias nao registradas aparecem
                    como pendencia - nunca como entregues. */}
                {(() => {
                  const prazo = prazoS2210(cat.accident_date, todayISO(), !!cat.death_occurred);
                  const copias: Array<[string, string | undefined]> = [
                    ['INSS (envio)', cat.copies_delivered?.inss || (cat.status === 'TRANSMITTED' ? cat.receipt_number : undefined)],
                    ['Trabalhador/dependentes', cat.copies_delivered?.worker],
                    ['Sindicato', cat.copies_delivered?.union],
                    ['Empresa', cat.copies_delivered?.company]
                  ];
                  const pendentes = copias.filter(([, d]) => !d).map(([r]) => r);
                  return (
                    <div className="text-xs bg-fundo p-3 rounded-lg border border-borda space-y-1">
                      {prazo && cat.status !== 'TRANSMITTED' && (
                        <p className={prazo.situacao === 'VENCIDO' || prazo.situacao === 'IMEDIATO' ? 'text-rose-700 font-bold' : 'text-tinta'}>
                          Prazo da CAT: {prazo.descricao} (limite {prazo.dataLimite})
                          {prazo.situacao === 'VENCIDO' ? ` — vencido há ${Math.abs(prazo.diasRestantes)} dia(s)` : ''}
                        </p>
                      )}
                      <p className="text-tinta-2">
                        Cópias: {copias.map(([r, d]) => `${r}: ${d || 'não registrada'}`).join(' • ')}
                      </p>
                      {pendentes.length > 0 && (
                        <p className="text-amber-700 font-semibold">
                          Pendente registrar entrega: {pendentes.join(', ')} (art. 22, § 1º, Lei 8.213/91).
                        </p>
                      )}
                    </div>
                  );
                })()}

                <div className="flex items-center justify-between pt-2 border-t border-borda text-xs">
                  <span className="text-tinta-2">
                    Afastamento: <strong className="text-tinta">{cat.days_away} dias</strong> • Dr. {cat.medical_name}
                  </span>

                  <span className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => exportCatEspelhoPdf(cat, organization, clients.find(c => c.id === cat.client_id))}
                      className="px-3 py-1.5 bg-superficie hover:bg-fundo text-tinta font-bold rounded-lg transition-all text-xs border border-borda"
                      title="Espelho do registro da CAT/S-2210 com prazo e cópias — não é o formulário oficial"
                    >
                      Espelho da CAT (PDF)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatParaAssinar(cat)}
                      className="px-3 py-1.5 bg-superficie hover:bg-fundo text-tinta font-bold rounded-lg transition-all text-xs border border-borda"
                      title="Baixar o espelho assinado com seu e-CPF A1 (ICP-Brasil), sem sair do navegador"
                    >
                      Assinar espelho (e-CPF A1)
                    </button>
                  {cat.status !== 'TRANSMITTED' ? (
                    <button
                      type="button"
                      onClick={() => handleTransmitCat(cat.id)}
                      className="px-3 py-1.5 bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold rounded-lg transition-all flex items-center gap-1 text-xs border border-rose-200"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Preparar S-2210 para envio
                    </button>
                  ) : (
                    <span className="text-marca-escura flex items-center gap-1 font-semibold text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Transmitido com Recibo
                    </span>
                  )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activeSubTab === 'ABSENCE' && (
        <div className="bg-superficie border border-borda rounded-xl overflow-hidden shadow-sm" id="absences-table-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-tinta">
              <thead className="bg-fundo text-tinta-2 uppercase text-[11px] tracking-wider border-b border-borda">
                <tr>
                  <th className="py-3 px-4">Trabalhador</th>
                  <th className="py-3 px-4">Motivo eSocial (Tab. 18)</th>
                  <th className="py-3 px-4">Período Afastamento</th>
                  <th className="py-3 px-4">CID-10</th>
                  <th className="py-3 px-4">Médico Atestante</th>
                  <th className="py-3 px-4 text-center">Status eSocial</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borda">
                {filteredAbsences.map((abs) => {
                  return (
                    <tr key={abs.id} id={`absence-row-${abs.id}`} className="hover:bg-superficie-2 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-tinta">{abs.worker_name}</div>
                        <div className="text-[11px] text-tinta-2 font-mono">Matrícula: {abs.worker_registration}</div>
                      </td>
                      <td className="py-3 px-4 text-tinta">
                        <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/30 text-amber-800 text-[11px] font-mono rounded">
                          Cód {abs.reason_code_table_18}
                        </span>
                        <div className="text-[11px] text-tinta-2 mt-0.5">
                          {abs.reason_description}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-tinta">
                        {abs.start_date} até {abs.end_date || 'Indeterminado'} ({abs.estimated_days} dias)
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-rose-700">
                        {abs.cid_10 || 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-tinta">
                        {abs.physician_name} (CRM {abs.physician_crm}/{abs.physician_uf})
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Estado tom={estadoDoAfastamento(abs).tom}>{estadoDoAfastamento(abs).rotulo}</Estado>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleTransmitAbsence(abs.id)}
                          className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded text-[11px] transition-colors border border-amber-200"
                        >
                          Preparar S-2230 para envio
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {isCatModalOpen && (
        <div className="fixed inset-0 bg-fundo backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-superficie border border-borda rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-sm animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-borda pb-3">
              <h3 className="text-base font-bold text-tinta flex items-center gap-2">
                <AlertOctagon className="w-5 h-5 text-rose-700" />
                Registrar Comunicação de Acidente de Trabalho (CAT / S-2210)
              </h3>
              <button 
                type="button" 
                onClick={() => setIsCatModalOpen(false)}
                className="text-tinta-2 hover:text-tinta text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveCat} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Colaborador Acidentado</label>
                  <select
                    required
                    value={catForm.employee_id}
                    onChange={(e) => setCatForm({ ...catForm, employee_id: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  >
                    <option value="">Selecione o colaborador</option>
                    {clientEmployees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.name} (CPF: {emp.cpf})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Tipo de Acidente (eSocial)</label>
                  <select
                    required
                    value={catForm.accident_type}
                    onChange={(e) => setCatForm({ ...catForm, accident_type: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                  >
                    <option value="">Selecione o tipo</option>
                    <option value="TIPICO">1 - Típico (No local de trabalho)</option>
                    <option value="TRAJETO">2 - De Trajeto (Ida/Volta)</option>
                    <option value="DOENCA_OCUPACIONAL">3 - Doença Ocupacional</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Data do Acidente</label>
                  <input
                    type="date"
                    required
                    value={catForm.accident_date}
                    onChange={(e) => setCatForm({ ...catForm, accident_date: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Hora do Acidente</label>
                  <input
                    type="time"
                    required
                    value={catForm.accident_time}
                    onChange={(e) => setCatForm({ ...catForm, accident_time: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Horas Trabalhadas Antes</label>
                  <input
                    type="text"
                    value={catForm.hours_worked_before_accident}
                    onChange={(e) => setCatForm({ ...catForm, hours_worked_before_accident: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Local Exato do Acidente</label>
                <input
                  type="text"
                  required
                  value={catForm.location_description}
                  onChange={(e) => setCatForm({ ...catForm, location_description: e.target.value })}
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 bg-fundo p-3 rounded-lg border border-borda">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Parte do Corpo (Tabela 13 eSocial)</label>
                  <input
                    type="text"
                    required
                    value={catForm.body_part_name}
                    onChange={(e) => setCatForm({ ...catForm, body_part_name: e.target.value })}
                    className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Agente Causador (Tabela 14 eSocial)</label>
                  <input
                    type="text"
                    required
                    value={catForm.causative_agent_name}
                    onChange={(e) => setCatForm({ ...catForm, causative_agent_name: e.target.value })}
                    className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-fundo p-3 rounded-lg border border-borda">
                <div className="col-span-2">
                  <label className="block text-tinta-2 font-semibold mb-1">Código CID-10 & Diagnóstico</label>
                  <input
                    type="text"
                    required
                    value={catForm.cid_10}
                    onChange={(e) => setCatForm({ ...catForm, cid_10: e.target.value })}
                    className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Dias de Afastamento</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="0 se não houve"
                    value={catForm.days_away}
                    onChange={(e) => setCatForm({ ...catForm, days_away: e.target.value })}
                    className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-tinta-2 font-semibold mb-1">Médico Atestante</label>
                  <input
                    type="text"
                    required
                    value={catForm.medical_name}
                    onChange={(e) => setCatForm({ ...catForm, medical_name: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-tinta-2 font-semibold mb-1">CRM / UF</label>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      required
                      value={catForm.medical_crm}
                      onChange={(e) => setCatForm({ ...catForm, medical_crm: e.target.value })}
                      className="w-2/3 bg-fundo border border-borda rounded-lg px-2 py-2 text-tinta font-mono"
                    />
                    <input
                      type="text"
                      required
                      maxLength={2}
                      value={catForm.medical_uf}
                      onChange={(e) => setCatForm({ ...catForm, medical_uf: e.target.value.toUpperCase() })}
                      className="w-1/3 bg-fundo border border-borda rounded-lg px-1 py-2 text-tinta font-mono text-center"
                    />
                  </div>
                </div>
              </div>

              {/* Campos que antes iam escondidos com padrao: tipo da CAT,
                  local, tratamento, obito e boletim sao declaracao, nao
                  preenchimento automatico. */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Tipo da CAT</label>
                  <select required value={catForm.cat_type}
                    onChange={(e) => setCatForm({ ...catForm, cat_type: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta">
                    <option value="">Selecione</option>
                    <option value="INICIAL">Inicial</option>
                    <option value="REABERTURA">Reabertura</option>
                    <option value="COMUNICACAO_OBITO">Comunicação de óbito</option>
                  </select>
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Local do acidente</label>
                  <select required value={catForm.location_type}
                    onChange={(e) => setCatForm({ ...catForm, location_type: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta">
                    <option value="">Selecione</option>
                    <option value="ESTABELECIMENTO_EMPREGADOR">Estabelecimento do empregador</option>
                    <option value="EMPRESA_TERCEIRA">Empresa terceira</option>
                    <option value="VIA_PUBLICA">Via pública</option>
                    <option value="EMBARCACAO">Embarcação</option>
                    <option value="OUTROS">Outros</option>
                  </select>
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Tratamento</label>
                  <select required value={catForm.treatment_type}
                    onChange={(e) => setCatForm({ ...catForm, treatment_type: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta">
                    <option value="">Selecione</option>
                    <option value="AMBULATORIAL">Ambulatorial</option>
                    <option value="INTERNACAO">Internação</option>
                  </select>
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Houve óbito?</label>
                  <select required value={catForm.death_occurred}
                    onChange={(e) => setCatForm({ ...catForm, death_occurred: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta">
                    <option value="">Selecione</option>
                    <option value="NAO">Não</option>
                    <option value="SIM">Sim — comunicação imediata</option>
                  </select>
                </div>
                {catForm.death_occurred === 'SIM' && (
                  <div>
                    <label className="block text-tinta-2 font-semibold mb-1">Data do óbito</label>
                    <input type="date" required value={catForm.death_date || ''}
                      onChange={(e) => setCatForm({ ...catForm, death_date: e.target.value })}
                      className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta" />
                  </div>
                )}
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Boletim de ocorrência?</label>
                  <select required value={catForm.police_report}
                    onChange={(e) => setCatForm({ ...catForm, police_report: e.target.value as any })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta">
                    <option value="">Selecione</option>
                    <option value="NAO">Não</option>
                    <option value="SIM">Sim</option>
                  </select>
                </div>
              </div>

              {/* Copias do art. 22, § 1º: data so se ja entregues. Em branco
                  fica pendencia no cartao, nunca "entregue". */}
              <div className="grid grid-cols-2 gap-3 bg-fundo p-3 rounded-lg border border-borda">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Cópia ao trabalhador/dependentes entregue em</label>
                  <input type="date" value={catForm.copy_worker_date}
                    onChange={(e) => setCatForm({ ...catForm, copy_worker_date: e.target.value })}
                    className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta" />
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Cópia ao sindicato entregue em</label>
                  <input type="date" value={catForm.copy_union_date}
                    onChange={(e) => setCatForm({ ...catForm, copy_union_date: e.target.value })}
                    className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta" />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => setIsCatModalOpen(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold rounded-lg shadow-sm border border-rose-200"
                >
                  Emitir CAT & Gerar S-2210
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAbsenceModalOpen && (
        <div className="fixed inset-0 bg-fundo backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-superficie border border-borda rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-sm animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-borda pb-3">
              <h3 className="text-base font-bold text-tinta flex items-center gap-2">
                <BedDouble className="w-5 h-5 text-amber-700" />
                Registrar Afastamento Temporário (S-2230)
              </h3>
              <button 
                type="button" 
                onClick={() => setIsAbsenceModalOpen(false)}
                className="text-tinta-2 hover:text-tinta text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAbsence} className="space-y-4 text-xs">
              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Trabalhador Afastado</label>
                <select
                  value={absenceForm.employee_id}
                  onChange={(e) => setAbsenceForm({ ...absenceForm, employee_id: e.target.value })}
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                >
                  {clientEmployees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name} (CPF: {emp.cpf})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-tinta-2 font-semibold mb-1">Motivo do Afastamento (Tabela 18 eSocial)</label>
                <select
                  value={absenceForm.reason_code_table_18}
                  onChange={(e) => {
                    const code = e.target.value;
                    const desc = code === '01' ? '01 - Acidente de trabalho / doença do trabalho' :
                                 code === '03' ? '03 - Acidente / doença não relacionada ao trabalho' :
                                 code === '17' ? '17 - Licença maternidade' : '21 - Licença sem remuneração';
                    setAbsenceForm({ ...absenceForm, reason_code_table_18: code, reason_description: desc });
                  }}
                  className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta focus:outline-none focus:border-teal-500"
                >
                  <option value="01">01 - Acidente / Doença do Trabalho</option>
                  <option value="03">03 - Acidente / Doença não relacionada ao trabalho</option>
                  <option value="17">17 - Licença Maternidade</option>
                  <option value="21">21 - Licença sem remuneração</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Data Início</label>
                  <input
                    type="date"
                    required
                    value={absenceForm.start_date}
                    onChange={(e) => setAbsenceForm({ ...absenceForm, start_date: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Previsão Término</label>
                  <input
                    type="date"
                    value={absenceForm.end_date}
                    onChange={(e) => setAbsenceForm({ ...absenceForm, end_date: e.target.value })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Dias Estimados</label>
                  <input
                    type="number"
                    value={absenceForm.estimated_days}
                    onChange={(e) => setAbsenceForm({ ...absenceForm, estimated_days: Number(e.target.value) })}
                    className="w-full bg-fundo border border-borda rounded-lg px-3 py-2 text-tinta"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-fundo p-3 rounded-lg border border-borda">
                <div>
                  <label className="block text-tinta-2 font-semibold mb-1">Código CID-10</label>
                  <input
                    type="text"
                    required
                    value={absenceForm.cid_10}
                    onChange={(e) => setAbsenceForm({ ...absenceForm, cid_10: e.target.value })}
                    className="w-full bg-superficie border border-borda rounded-lg px-3 py-2 text-tinta font-mono font-bold"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-tinta-2 font-semibold mb-1">Médico Emitente (CRM/UF)</label>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      value={absenceForm.physician_name}
                      onChange={(e) => setAbsenceForm({ ...absenceForm, physician_name: e.target.value })}
                      placeholder="Nome do Médico"
                      className="w-1/2 bg-superficie border border-borda rounded-lg px-2 py-2 text-tinta"
                    />
                    <input
                      type="text"
                      value={absenceForm.physician_crm}
                      onChange={(e) => setAbsenceForm({ ...absenceForm, physician_crm: e.target.value })}
                      placeholder="CRM"
                      className="w-1/4 bg-superficie border border-borda rounded-lg px-2 py-2 text-tinta font-mono"
                    />
                    <input
                      type="text"
                      maxLength={2}
                      value={absenceForm.physician_uf}
                      onChange={(e) => setAbsenceForm({ ...absenceForm, physician_uf: e.target.value.toUpperCase() })}
                      placeholder="UF"
                      className="w-1/4 bg-superficie border border-borda rounded-lg px-1 py-2 text-tinta font-mono text-center"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-borda">
                <button
                  type="button"
                  onClick={() => setIsAbsenceModalOpen(false)}
                  className="px-4 py-2 bg-superficie-2 hover:bg-superficie-3 text-tinta font-semibold rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-lg shadow-sm border border-amber-200"
                >
                  Salvar Afastamento & Gerar S-2230
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <AssinarPdfA1Modal
        isOpen={!!catParaAssinar}
        onClose={() => setCatParaAssinar(null)}
        tituloDocumento="Espelho do registro da CAT / S-2210"
        gerarPdf={() => {
          if (!catParaAssinar) throw new Error('Nenhuma CAT selecionada.');
          const gerado = exportCatEspelhoPdf(
            catParaAssinar, organization,
            clients.find(c => c.id === catParaAssinar.client_id),
            { retornarBytes: true }
          );
          if (!gerado) throw new Error('Não foi possível gerar o espelho da CAT.');
          return gerado;
        }}
        onAssinado={() => setCatParaAssinar(null)}
      />
    </div>
  );
};

/** Etiqueta da CAT, pelo vocabulario unico de estado. */
function EstadoDaCAT({ cat }: { cat: { status?: string } }) {
  const e = estadoDaCAT(cat);
  return <Estado tom={e.tom}>{e.rotulo}</Estado>;
}
