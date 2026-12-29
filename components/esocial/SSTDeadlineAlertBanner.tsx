'use client';
import { dataDeHoje, diasAte } from '@/lib/datas';
import { prazoDoEvento, eventoAguardandoTransmissao } from '@/lib/esocialPrazos';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { 
  Bell, 
  AlertTriangle, 
  Clock, 
  CheckCircle2, 
  ArrowRight, 
  Stethoscope, 
  FileText, 
  Zap, 
  ChevronDown, 
  ChevronUp, 
  X 
} from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface SSTDeadlineAlertBannerProps {
  onNavigate?: (view: string) => void;
}

export const SSTDeadlineAlertBanner: React.FC<SSTDeadlineAlertBannerProps> = ({ onNavigate }) => {
  const {
    employees = [],
    serviceOrders = [],
    clients = [],
    esocialEvents = [],
    esocialConfig,
    checkSSTDeadlinesAndNotify
  } = usePrevSafe();

  const [isExpanded, setIsExpanded] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  // Compute live SST deadline stats
  const examWarningDays = esocialConfig?.sla_exam_warning_days || 30;
  const docWarningDays = esocialConfig?.sla_document_warning_days || 15;

  const urgentExams = (employees || []).filter(emp => {
    if (!emp) return false;
    const examDate = emp.next_aso_date || emp.periodic_exam_due_date;
    if (!examDate) return false;
    const diffDays = diasAte(examDate);
    return diffDays !== null && diffDays <= examWarningDays;
  });

  const urgentDocs = (serviceOrders || []).filter(os => {
    if (!os || os.status === 'COMPLETED' || os.status === 'CANCELLED' || !os.due_date) return false;
    const diffDays = diasAte(os.due_date);
    return diffDays !== null && diffDays <= docWarningDays;
  });

  // Prazos LEGAIS de envio (MOS S-1.3): S-2210 no primeiro dia util seguinte
  // ao acidente (obito: imediato), S-2220/S-2240 ate o dia 15 do mes
  // seguinte. Antes este monitor so olhava vencimento de ASO e de OS - um
  // evento em rascunho passava do prazo sem alerta (auditoria 28/12/2026).
  // Dia util = seg-sex; feriado nao e considerado (ver lib/esocialPrazos.ts).
  const hoje = dataDeHoje();
  const eventosNoPrazoLegal = (esocialEvents || [])
    .filter(evt => evt && eventoAguardandoTransmissao(evt.status))
    .map(evt => ({ evt, prazo: prazoDoEvento(evt, hoje) }))
    .filter((x): x is { evt: typeof x.evt; prazo: NonNullable<typeof x.prazo> } =>
      !!x.prazo && x.prazo.situacao !== 'NO_PRAZO')
    .sort((a, b) => a.prazo.diasRestantes - b.prazo.diasRestantes);

  const totalUrgent = urgentExams.length + urgentDocs.length + eventosNoPrazoLegal.length;

  if (totalUrgent === 0 || isDismissed) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-3xl p-5 shadow-sm relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3.5">
          <div className="p-3 bg-amber-500/10 rounded-2xl text-amber-800 border border-amber-500/20 flex-shrink-0 animate-pulse">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                Monitor de Prazos SST eSocial (SLA Ativo)
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-800 border border-amber-500/30">
                {totalUrgent} alertas de vencimento
              </span>
            </div>
            <p className="text-xs text-tinta mt-0.5">
              {eventosNoPrazoLegal.length > 0 && (
                <><strong>{eventosNoPrazoLegal.length} evento(s) do eSocial</strong> com prazo legal de envio vencido ou vencendo. </>
              )}
              Exames periódicos (S-2220) em <strong>{examWarningDays} dias</strong> e laudos técnicos (PGR/PCMSO) em <strong>{docWarningDays} dias</strong>.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-3.5 py-2 bg-superficie-2 hover:bg-superficie-2 text-tinta rounded-2xl text-xs font-semibold border border-borda transition flex items-center space-x-1.5"
          >
            <span>{isExpanded ? 'Recolher Alertas' : 'Ver Detalhes'}</span>
            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {onNavigate && (
            <button
              onClick={() => onNavigate('esocial_events')}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-2xl text-xs font-bold transition shadow-sm flex items-center space-x-1.5"
            >
              <span>Gerar S-2220 / Eventos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => setIsDismissed(true)}
            className="p-2 text-tinta-2 hover:text-tinta rounded-xl hover:bg-superficie-2 transition"
            title="Dispensar alerta"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expanded Breakdown */}
      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-borda grid grid-cols-1 md:grid-cols-2 gap-4 text-xs animate-in fade-in">
          {/* Urgent Exams (S-2220) */}
          <div className="bg-fundo p-4 rounded-2xl border border-borda space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-700 flex items-center space-x-1.5">
                <Stethoscope className="w-4 h-4 text-amber-700" />
                <span>Exames ASO a Vencer / Vencidos ({urgentExams.length})</span>
              </span>
              <span className="text-[11px] font-mono text-tinta-2">Evento S-2220</span>
            </div>

            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {urgentExams.map(emp => {
                const client = clients.find(c => c.id === emp.client_id);
                const examDate = emp.next_aso_date || emp.periodic_exam_due_date;
                const diasRestantes = examDate ? diasAte(examDate) : null;
                const isOverdue = diasRestantes !== null && diasRestantes < 0;
                return (
                  <div key={emp.id} className="p-2 bg-superficie rounded-xl border border-borda flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-tinta">{emp.name}</div>
                      <div className="text-[11px] text-tinta-2">{client?.trade_name || 'Cliente'} • {emp.job_title || emp.role_title}</div>
                    </div>
                    <div className="text-right">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full font-mono ${
                        isOverdue ? 'bg-rose-500/20 text-rose-800 border border-rose-500/30' : 'bg-amber-500/20 text-amber-800 border border-amber-500/30'
                      }`}>
                        {isOverdue ? 'VENCIDO' : 'VENCE EM BREVE'}
                      </span>
                      <div className="text-[11px] text-tinta-2 mt-0.5">
                        {examDate ? formatDate(examDate) : '-'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Prazos legais de envio dos eventos SST */}
          {eventosNoPrazoLegal.length > 0 && (
            <div className="bg-fundo p-4 rounded-2xl border border-rose-200 space-y-2.5 md:col-span-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-800 flex items-center space-x-1.5">
                  <Zap className="w-4 h-4 text-rose-700" />
                  <span>Eventos eSocial com prazo legal vencido/vencendo ({eventosNoPrazoLegal.length})</span>
                </span>
                <span className="text-[11px] font-mono text-tinta-2">S-2210 · S-2220 · S-2240</span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {eventosNoPrazoLegal.map(({ evt, prazo }) => (
                  <div key={evt.id} className="p-2 bg-superficie rounded-xl border border-borda flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-tinta">
                        {evt.event_type} · {evt.worker_name || 'Trabalhador não identificado'}
                      </div>
                      <div className="text-[11px] text-tinta-2">{prazo.descricao}</div>
                    </div>
                    <div className="text-right">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full font-mono ${
                        prazo.situacao === 'VENCIDO' || prazo.situacao === 'IMEDIATO'
                          ? 'bg-rose-500/20 text-rose-800 border border-rose-500/30'
                          : 'bg-amber-500/20 text-amber-800 border border-amber-500/30'
                      }`}>
                        {prazo.situacao === 'VENCIDO'
                          ? `VENCIDO HÁ ${Math.abs(prazo.diasRestantes)}d`
                          : prazo.situacao === 'IMEDIATO'
                            ? 'IMEDIATO'
                            : `VENCE EM ${prazo.diasRestantes}d`}
                      </span>
                      <div className="text-[11px] text-tinta-2 mt-0.5">{formatDate(prazo.dataLimite)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Urgent Technical Documents (PGR/PCMSO) */}
          <div className="bg-fundo p-4 rounded-2xl border border-borda space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-teal-700 flex items-center space-x-1.5">
                <FileText className="w-4 h-4 text-teal-700" />
                <span>Laudos e Documentos Técnicos no SLA ({urgentDocs.length})</span>
              </span>
              <span className="text-[11px] font-mono text-tinta-2">PGR / PCMSO</span>
            </div>

            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {urgentDocs.map(os => {
                const client = clients.find(c => c.id === os.client_id);
                const diasRestantes = diasAte(os.due_date);
                const isOverdue = diasRestantes !== null && diasRestantes < 0;
                return (
                  <div key={os.id} className="p-2 bg-superficie rounded-xl border border-borda flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-tinta font-mono">{os.os_number} - {os.title}</div>
                      <div className="text-[11px] text-tinta-2">{client?.trade_name || 'Cliente'} • {os.technical_responsible_name}</div>
                    </div>
                    <div className="text-right">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full font-mono ${
                        isOverdue ? 'bg-rose-500/20 text-rose-800 border border-rose-500/30' : 'bg-teal-500/20 text-teal-800 border border-teal-500/30'
                      }`}>
                        {isOverdue ? 'SLA ESTOURADO' : 'PRÓXIMO DO SLA'}
                      </span>
                      <div className="text-[11px] text-tinta-2 mt-0.5">{formatDate(os.due_date)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
