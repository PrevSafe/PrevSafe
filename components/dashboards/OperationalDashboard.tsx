'use client';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { Botao, CabecalhoDePagina } from '@/components/ui/CabecalhoDePagina';
import { formatDate } from '@/lib/utils';
import { 
  CheckSquare, 
  Clock, 
  AlertOctagon, 
  PauseCircle, 
  User, 
  Play, 
  Calendar, 
  AlertTriangle, 
  ArrowRight, 
  ShieldAlert, 
  HardHat,
  ShieldCheck,
  Download
} from 'lucide-react';
import { ServiceSummaryPdfModal } from '@/components/services/ServiceSummaryPdfModal';

export const OperationalDashboard: React.FC<{ onNavigate: (view: string) => void }> = ({ onNavigate }) => {
  const { 
    serviceOrders = [], 
    requests = [], 
    profiles = [], 
    esocialEvents = [], 
    updateTaskStatus, 
    toggleSlaPause 
  } = usePrevSafe();
  const [showPdfModal, setShowPdfModal] = useState(false);

  const technicians = (profiles || []).filter(p => p?.role === 'TÉCNICO' || p?.role === 'GESTOR');

  // Collect all tasks across all active service orders
  const allTasks: { 
    task: any; 
    stage: any; 
    os: any; 
    isDelayed: boolean; 
  }[] = [];

  (serviceOrders || []).forEach(os => {
    if (os && Array.isArray(os.stages)) {
      os.stages.forEach(stage => {
        if (stage && Array.isArray(stage.tasks)) {
          stage.tasks.forEach(task => {
            if (task) {
              const isDelayed = task.status !== 'COMPLETED' && task.status !== 'CANCELLED' && task.due_date && new Date(task.due_date) < new Date();
              allTasks.push({ task, stage, os, isDelayed });
            }
          });
        }
      });
    }
  });

  const todayTasks = allTasks.filter(t => t.task?.status === 'IN_PROGRESS' || t.task?.status === 'TODO');
  const delayedTasks = allTasks.filter(t => t.isDelayed);
  const waitingClientStages = (serviceOrders || []).flatMap(os => (os?.stages || []).filter(s => s?.status === 'WAITING_CLIENT' || (os.sla_is_paused && s?.status === 'IN_PROGRESS')));
  const expiringSoonOS = (serviceOrders || []).filter(os => {
    if (!os || os.status === 'COMPLETED' || os.status === 'CANCELLED') return false;
    const diffDays = Math.ceil((new Date(os.due_date).getTime() - new Date().getTime()) / 86400000);
    return diffDays >= 0 && diffDays <= 7;
  });

  // Technician workload
  const techWorkload = (technicians || []).map(tech => {
    const assignedTasks = allTasks.filter(t => t.task?.assigned_to === tech.id || t.stage?.assigned_to === tech.id);
    const completed = assignedTasks.filter(t => t.task?.status === 'COMPLETED').length;
    const pending = assignedTasks.filter(t => t.task?.status !== 'COMPLETED').length;
    return {
      tech,
      total: assignedTasks.length,
      completed,
      pending,
      delayed: assignedTasks.filter(t => t.isDelayed).length
    };
  });

  return (
    <div className="space-y-6 pb-12">
      <CabecalhoDePagina
        eyebrow="Análises · visão operacional"
        titulo="Operação"
        subtitulo="Execução de campo, prazo interno e carga por técnico. O que travou e por quem."
        acoes={
          <>
            <Botao id="btn-op-export-os-summary-pdf" icone={Download} onClick={() => setShowPdfModal(true)} title="Resumo consolidado dos serviços em PDF">
              Exportar PDF
            </Botao>
            <Botao icone={ShieldCheck} onClick={() => onNavigate('esocial')}>
              eSocial ({esocialEvents.length})
            </Botao>
            <Botao variante="primario" icone={HardHat} onClick={() => onNavigate('technician-field')}>
              Modo campo
            </Botao>
          </>
        }
      />

      {/* Operational KPIs in Bento Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Tarefas Ativas</span>
            <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-800 border border-teal-500/20">
              <CheckSquare className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-tinta mt-3">{todayTasks.length}</div>
            <div className="text-[11px] text-teal-700 mt-1">Em execução pela equipe</div>
          </div>
        </div>

        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Tarefas Atrasadas</span>
            <div className="p-2.5 rounded-2xl bg-rose-500/10 text-rose-700 border border-rose-500/20">
              <AlertOctagon className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-rose-700 mt-3">{delayedTasks.length}</div>
            <div className="text-[11px] text-rose-700 mt-1">Requer intervenção imediata</div>
          </div>
        </div>

        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">Aguardando Cliente</span>
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-800 border border-amber-500/20">
              <PauseCircle className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-amber-700 mt-3">{waitingClientStages.length}</div>
            <div className="text-[11px] text-amber-700 mt-1">SLA Interno Pausado (RN006)</div>
          </div>
        </div>

        <div className="bg-superficie p-5 rounded-3xl border border-borda shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-tinta-2 uppercase tracking-wider">OS Vencendo (7d)</span>
            <div className="p-2.5 rounded-2xl bg-teal-500/10 text-teal-800 border border-teal-500/20">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-teal-700 mt-3">{expiringSoonOS.length}</div>
            <div className="text-[11px] text-teal-700 mt-1">Em fase final de elaboração</div>
          </div>
        </div>
      </div>

      {/* Main Operational Grids in Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column: Urgent Tasks & Next Milestones */}
        <div className="bg-superficie p-6 rounded-3xl border border-borda shadow-sm lg:col-span-2 space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-borda">
              <div>
                <h2 className="text-base font-bold text-tinta">Fila Prioritária de Tarefas & Vistorias</h2>
                <p className="text-xs text-tinta-2 mt-0.5">Execução técnica rápida com feedback de status</p>
              </div>
              <span className="text-xs bg-fundo text-tinta px-3 py-1 rounded-full border border-borda font-mono">
                {todayTasks.length} pendentes
              </span>
            </div>

            <div className="space-y-3 pt-3">
              {todayTasks.slice(0, 6).map((item, idx) => (
                <div 
                  key={idx} 
                  className="p-4 rounded-2xl border border-borda bg-fundo hover:border-borda transition flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-800 border border-teal-500/20">
                        {item.os.os_number}
                      </span>
                      <span className="text-xs font-bold text-tinta">{item.task.name}</span>
                      {item.task.is_mandatory && (
                        <span className="text-[11px] uppercase font-bold bg-rose-500/10 text-rose-700 px-1.5 py-0.2 rounded border border-rose-500/20">
                          Obrigatória
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-tinta-2 flex items-center space-x-3">
                      <span>Etapa: <strong className="text-tinta">{item.stage.name}</strong></span>
                      <span>•</span>
                      <span>Resp: {item.task.assigned_name || 'Técnico'}</span>
                      <span>•</span>
                      <span className="font-mono text-tinta-2">Prazo: {formatDate(item.task.due_date)}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => updateTaskStatus(item.os.id, item.stage.id, item.task.id, 'COMPLETED')}
                      className="px-3 py-1.5 bg-marca-escura hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-sm transition flex items-center space-x-1"
                      title="Concluir Tarefa com 1 clique"
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                      <span>Concluir</span>
                    </button>
                    <button
                      onClick={() => onNavigate('service-orders')}
                      className="p-1.5 text-tinta-2 hover:text-tinta transition"
                      title="Ver Detalhes da OS"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Workload per Technical Specialist */}
        <div className="bg-superficie p-6 rounded-3xl border border-borda shadow-sm space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-tinta">Carga de Trabalho por Técnico</h2>
            <p className="text-xs text-tinta-2 mt-0.5">Distribuição de OS e vistorias</p>
          </div>

          <div className="space-y-3">
            {techWorkload.map((tw, idx) => (
              <div key={idx} className="p-4 bg-fundo rounded-2xl border border-borda space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className="bg-marca-escura w-8 h-8 rounded-full text-white flex items-center justify-center font-bold text-xs shadow-md">
                      {tw.tech.full_name.charAt(0)}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-tinta">{tw.tech.full_name}</div>
                      <div className="text-[11px] text-tinta-2 font-mono">{tw.tech.role}</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-tinta bg-superficie px-2.5 py-0.5 rounded-full border border-borda">
                    {tw.pending} ativas
                  </span>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-tinta-2">
                    <span>Conclusão</span>
                    <span className="font-semibold text-tinta font-mono">
                      {tw.total > 0 ? Math.round((tw.completed / tw.total) * 100) : 100}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-fundo rounded-full overflow-hidden border border-borda">
                    <div 
                      className="h-full bg-marca rounded-full" 
                      style={{ width: `${tw.total > 0 ? (tw.completed / tw.total) * 100 : 100}%` }}
                    />
                  </div>
                </div>

                {tw.delayed > 0 && (
                  <div className="text-[11px] text-rose-700 font-medium flex items-center pt-1">
                    <AlertTriangle className="w-3 h-3 mr-1" /> {tw.delayed} tarefa(s) atrasada(s)
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* SLA Pause Rules reminder */}
          <div className="p-4 bg-amber-500/10 rounded-2xl border border-amber-500/20 text-xs text-amber-800 space-y-1">
            <div className="font-bold flex items-center text-amber-700">
              <ShieldAlert className="w-4 h-4 mr-1.5 text-amber-700" /> Regra de SLA (RN006)
            </div>
            <p className="text-[11px] text-amber-700 leading-relaxed">
              Ao colocar uma etapa em <strong>WAITING_CLIENT</strong>, o relógio de SLA interno é pausado para não penalizar o prazo da consultoria enquanto o cliente não envia dados.
            </p>
          </div>
        </div>
      </div>

      {/* Modal de Exportação de Resumo de Serviços em PDF */}
      <ServiceSummaryPdfModal
        isOpen={showPdfModal}
        onClose={() => setShowPdfModal(false)}
      />
    </div>
  );
};
