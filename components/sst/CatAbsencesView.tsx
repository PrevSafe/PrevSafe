'use client';

import React, { useState } from 'react';
import { usePrevSafe } from '@/context/PrevSafeContext';
import { CabecalhoDePagina, Estado } from '@/components/ui/CabecalhoDePagina';
import { estadoDaCAT, estadoDoAfastamento } from '@/components/ui/estados';
import { 
  AlertOctagon, 
  ShieldCheck, 
  Building2, 
  BedDouble, 
  Activity, 
  CheckCircle2, 
  Clock, 
  Send,
  FileText,
  AlertTriangle
} from 'lucide-react';
import { CatAndAbsenceTab } from './CatAndAbsenceTab';

interface CatAbsencesViewProps {
  onNavigate?: (view: string) => void;
}

export const CatAbsencesView: React.FC<CatAbsencesViewProps> = ({ onNavigate }) => {
  const { clients = [], catRecords = [], workAbsences = [], employees = [], esocialEvents = [] } = usePrevSafe();
  const [selectedClientId, setSelectedClientId] = useState<string>(clients?.[0]?.id || '');

  const selectedClient = (clients || []).find(c => c.id === selectedClientId) || clients?.[0];

  const clientCats = (catRecords || []).filter(c => {
    const emp = (employees || []).find(e => e.id === c.employee_id);
    return !selectedClientId || (emp && emp.client_id === selectedClientId);
  });

  const clientAbsences = (workAbsences || []).filter(a => {
    const emp = (employees || []).find(e => e.id === a.employee_id);
    return !selectedClientId || (emp && emp.client_id === selectedClientId);
  });

  const transmittedCats = clientCats.filter(c => c.status === 'TRANSMITTED').length;
  const pendingCats = clientCats.length - transmittedCats;

  return (
    <div className="space-y-6" id="cat-absences-workspace">
      <CabecalhoDePagina
        eyebrow="eSocial e sinistralidade · S-2210 e S-2230"
        titulo="CAT e afastamentos"
        subtitulo="Comunicação de acidente (inicial, reabertura e óbito) e afastamentos por saúde. A CAT tem prazo de um dia útil."
        acoes={
          <label className="flex items-center gap-2">
            <span className="sr-only">Empresa</span>
            <select
              id="cat-client-selector"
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
            <span className="text-[11px] font-medium text-tinta-2 block">Total de CATs Registradas</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-black text-tinta">{clientCats.length}</span>
              <span className="text-[11px] text-tinta-2">registros</span>
            </div>
          </div>

          <div className="bg-superficie-2 rounded-xl p-3 border border-borda">
            <span className="text-[11px] font-medium text-tinta-2 block">Transmitidas ao eSocial</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-black text-marca-escura">{transmittedCats}</span>
              <span className="text-[11px] text-marca-escura">com recibo</span>
            </div>
          </div>

          <div className="bg-superficie-2 rounded-xl p-3 border border-borda">
            <span className="text-[11px] font-medium text-tinta-2 block">Afastamentos Registrados</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-lg font-black text-rose-700">{clientAbsences.length}</span>
              <span className="text-[11px] text-tinta-2">atestados/licenças</span>
            </div>
          </div>

          <div className="bg-superficie-2 rounded-xl p-3 border border-borda">
            <span className="text-[11px] font-medium text-tinta-2 block">Status eSocial S-2210</span>
            <div className="flex items-baseline gap-2 mt-1">
              {pendingCats > 0 ? (
                <>
                  <span className="text-lg font-black text-amber-700">{pendingCats} pendentes</span>
                  <span className="text-[11px] text-amber-700">atenção ao prazo</span>
                </>
              ) : (
                <>
                  <span className="text-lg font-black text-marca-escura">100% Em Dia</span>
                  <span className="text-[11px] text-marca-escura">sem pendências</span>
                </>
              )}
            </div>
          </div>
      </div>

      {/* Main Tab Content */}
      <div className="transition-all duration-200">
        <CatAndAbsenceTab selectedClientId={selectedClientId} />
      </div>
    </div>
  );
};
