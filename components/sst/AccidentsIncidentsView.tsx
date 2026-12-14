'use client';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { CabecalhoDePagina } from '@/components/ui/CabecalhoDePagina';
import { 
  AlertTriangle, 
  ShieldCheck, 
  Building2, 
  FileText, 
  Activity, 
  TrendingDown, 
  Sparkles,
  Award
} from 'lucide-react';
import { AccidentIncidentReportView } from './AccidentIncidentReportView';

interface AccidentsIncidentsViewProps {
  onNavigate?: (view: string) => void;
}

export const AccidentsIncidentsView: React.FC<AccidentsIncidentsViewProps> = ({ onNavigate }) => {
  const { clients = [], accidentsIncidents = [], employees = [] } = usePrevSafe();
  const [selectedClientId, setSelectedClientId] = useState<string>(clients?.[0]?.id || '');

  const selectedClient = (clients || []).find(c => c.id === selectedClientId) || clients?.[0];

  const clientAccidents = (accidentsIncidents || []).filter(a => {
    return !selectedClientId || a.client_id === selectedClientId;
  });

  const severeOrFatal = clientAccidents.filter(a => a.severity === 'FATAL' || a.severity === 'GRAVE' || a.severity === 'CRITICA' || (a.severity as string) === 'SEVERO').length;
  const withCat = clientAccidents.filter(a => a.linked_cat_id || (a as any).has_cat_issued || (a as any).cat_number).length;
  const openActionPlans = clientAccidents.reduce((acc, curr) => {
    const plans = curr?.action_plan_5w2h || curr?.action_plan || [];
    return acc + (plans.filter(p => p.status === 'PENDENTE' || p.status === 'EM_ANDAMENTO' || (p.status as string) === 'PENDING' || (p.status as string) === 'IN_PROGRESS')?.length || 0);
  }, 0);

  return (
    <div className="space-y-6" id="accidents-incidents-workspace">
      <CabecalhoDePagina
        eyebrow="Engenharia SST · NR-01 (item 1.5.5) e NBR 14280"
        titulo="Acidentes e incidentes"
        subtitulo="Investigação de causa raiz com Ishikawa e 5 Porquês, plano 5W2H e cálculo de taxa de frequência e gravidade."
        acoes={
          <label className="flex items-center gap-2">
            <span className="sr-only">Empresa</span>
            <select
              id="accident-client-selector"
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className="h-10 bg-superficie border border-borda text-tinta text-[13px] font-semibold rounded-xl px-3 focus:outline-none focus:ring-2 focus:ring-marca-escura"
            >
              <option value="">Todas as empresas</option>
              {clients.map(client => (
                <option key={client.id} value={client.id}>
                  {client.legal_name || client.trade_name}
                </option>
              ))}
            </select>
          </label>
        }
      />

      {/* Quick KPI Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-superficie-2 rounded-xl p-3 border border-borda">
            <span className="text-[11px] font-medium text-tinta-2 block">Ocorrências Investigadas</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-black text-tinta">{clientAccidents.length}</span>
              <span className="text-[11px] text-tinta-2">relatórios</span>
            </div>
          </div>

          <div className="bg-superficie-2 rounded-xl p-3 border border-borda">
            <span className="text-[11px] font-medium text-tinta-2 block">Casos Graves / Fatais</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className={`text-lg font-black ${severeOrFatal > 0 ? 'text-rose-700' : 'text-marca-escura'}`}>
                {severeOrFatal}
              </span>
              <span className="text-[11px] text-tinta-2">investigação crítica</span>
            </div>
          </div>

          <div className="bg-superficie-2 rounded-xl p-3 border border-borda">
            <span className="text-[11px] font-medium text-tinta-2 block">Ações 5W2H em Aberto</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-black text-amber-700">{openActionPlans}</span>
              <span className="text-[11px] text-tinta-2">medidas preventivas</span>
            </div>
          </div>

          <div className="bg-superficie-2 rounded-xl p-3 border border-borda">
            <span className="text-[11px] font-medium text-tinta-2 block">Metodologia Aplicada</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-black text-teal-700">NBR 14280</span>
              <span className="text-[11px] text-teal-700">TF • TG • 6M</span>
            </div>
          </div>
      </div>

      {/* Main Tab Content */}
      <div className="transition-all duration-200">
        <AccidentIncidentReportView selectedClientId={selectedClientId} />
      </div>
    </div>
  );
};
